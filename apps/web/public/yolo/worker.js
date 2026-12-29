/* Chạy YOLO ngay trong trình duyệt bằng ONNX Runtime (WebAssembly). Ảnh không rời khỏi máy người dùng.
   Tiền xử lý, NMS và cách tính tỉ lệ đường bị chặn làm giống research_core/uav/detector.py. */
importScripts("../ort/ort.wasm.min.js");
ort.env.wasm.wasmPaths = new URL("../ort/", self.location.href).href;
ort.env.wasm.numThreads = 1;

const CLASSES = ["water", "building", "building_damaged", "building_destroyed", "vehicle", "road_clear", "road_blocked"];
const CONF = 0.25; // nhà, xe, nước; hai lớp mặt đường dùng ngưỡng do trang gửi sang
const SIZE = 640, IOU = 0.7, MAX = 300;
let session;

async function open() {
  const r = await fetch(new URL("model.onnx", self.location.href));
  if (!r.ok) throw new Error(`Không tải được mô hình (${r.status})`);
  return ort.InferenceSession.create(await r.arrayBuffer(), { executionProviders: ["wasm"] });
}

/** Thu ảnh sao cho cạnh dài bằng 640, đệm xám cho đủ bội số của 32. */
function prepare(bitmap) {
  const k = SIZE / Math.max(bitmap.width, bitmap.height), w = Math.round(bitmap.width * k), h = Math.round(bitmap.height * k);
  const W = Math.ceil(w / 32) * 32, H = Math.ceil(h / 32) * 32, left = Math.round((W - w) / 2 - 0.1), top = Math.round((H - h) / 2 - 0.1);
  const g = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
  g.fillStyle = "rgb(114,114,114)"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "medium"; g.drawImage(bitmap, left, top, w, h);
  const px = g.getImageData(0, 0, W, H).data, n = W * H, x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = px[i * 4 + c] / 255;
  return { x, W, H, w, h, left, top, k };
}

const overlap = (a, b) => {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - w * h);
};

function boxes(out, roadConf) {
  const [, rows, n] = out.dims, d = out.data, nc = CLASSES.length, found = [];
  for (let i = 0; i < n; i++) {
    let c = 0, s = 0; for (let j = 0; j < nc; j++) { const v = d[(4 + j) * n + i]; if (v > s) { s = v; c = j; } }
    if (s < (c >= 5 ? roadConf : CONF)) continue;
    const cx = d[i], cy = d[n + i], w = d[2 * n + i], h = d[3 * n + i], coef = new Float32Array(rows - 4 - nc);
    for (let j = 0; j < coef.length; j++) coef[j] = d[(4 + nc + j) * n + i];
    found.push({ c, s, box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], coef });
  }
  found.sort((a, b) => b.s - a.s); const keep = [];
  for (const f of found) if (keep.length < MAX && !keep.some((k) => k.c === f.c && overlap(k.box, f.box) > IOU)) keep.push(f);
  return keep;
}

/** Ở mỗi điểm ảnh: số thứ tự (từ 1) của phát hiện chắc chắn nhất phủ lên nó; lòng đường nằm dưới các lớp khác. */
function paint(found, proto, p) {
  const [, m, ph, pw] = proto.dims, d = proto.data, { W, H, w, h, left, top } = p, low = new Float32Array(ph * pw);
  const top1 = new Uint16Array(w * h), clear = new Float32Array(w * h), shut = new Float32Array(w * h);
  found.forEach((f, id) => {
    low.fill(0); for (let j = 0; j < m; j++) { const q = f.coef[j]; for (let i = 0, o = j * ph * pw; i < low.length; i++) low[i] += q * d[o + i]; }
    const [x1, y1, x2, y2] = f.box, road = f.c === 6 ? shut : f.c === 5 ? clear : null;
    for (let y = Math.max(top, Math.ceil(y1)); y < Math.min(top + h, y2); y++) for (let x = Math.max(left, Math.ceil(x1)); x < Math.min(left + w, x2); x++) {
      const u = Math.max(0, Math.min(pw - 1.001, ((x + 0.5) * pw) / W - 0.5)), v = Math.max(0, Math.min(ph - 1.001, ((y + 0.5) * ph) / H - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * pw + i;
      if ((low[o] * (1 - a) + low[o + 1] * a) * (1 - b) + (low[o + pw] * (1 - a) + low[o + pw + 1] * a) * b <= 0) continue;
      const at = (y - top) * w + x - left; if (road) road[at] = Math.max(road[at], f.s);
      const old = top1[at] && found[top1[at] - 1]; if (!old || (old.c >= 5 && f.c < 5) || (old.c >= 5) === (f.c >= 5) && f.s > old.s) top1[at] = id + 1;
    }
  });
  let seen = 0, blocked = 0; for (let i = 0; i < clear.length; i++) { const b = shut[i] > clear[i]; if (b || clear[i] > 0) seen++; if (b) blocked++; }
  return { mask: top1, road: { seen: seen / clear.length, blocked: seen ? blocked / seen : 0 } };
}

async function detect(blob, roadConf) {
  session ??= open(); const s = await session.catch((e) => { session = undefined; throw e; });
  const bitmap = await createImageBitmap(blob), p = prepare(bitmap), t = performance.now();
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", p.x, [1, 3, p.H, p.W]) });
  const found = boxes(out[s.outputNames[0]], roadConf), { mask, road } = paint(found, out[s.outputNames[1]], p);
  const fit = (v, off, max) => Math.min(max, Math.max(0, (v - off) / p.k));
  const res = {
    width: bitmap.width, height: bitmap.height, ms: performance.now() - t, road, mask, maskWidth: p.w, maskHeight: p.h,
    detections: found.map((f) => ({ cls: CLASSES[f.c], conf: f.s, bbox: [fit(f.box[0], p.left, bitmap.width), fit(f.box[1], p.top, bitmap.height), fit(f.box[2], p.left, bitmap.width), fit(f.box[3], p.top, bitmap.height)] })),
  };
  bitmap.close(); return res;
}

let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
    try { const r = await detect(data.blob, data.roadConf); self.postMessage({ id: data.id, ...r }, [r.mask.buffer]); }
    catch (e) { self.postMessage({ id: data.id, error: e instanceof Error ? e.message : String(e) }); }
  });
};
