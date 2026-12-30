import * as THREE from "three";
import type { Rings, SceneData } from "./types";

const CELL = 5, PIX = 2; // mét trên một ô bản đồ quét và một điểm bản đồ độ cao
/** Vật liệu nhám thì không cần tính phản xạ môi trường; bản Lambert nhẹ hơn nhiều cho máy dùng card tích hợp. */
function lighter(m: THREE.Material): THREE.Material {
  if (!(m instanceof THREE.MeshStandardMaterial) || m.roughness < 0.8 || m.metalness > 0) return m;
  const { color, map, vertexColors, side, emissive, emissiveMap, emissiveIntensity, alphaTest, flatShading, polygonOffset, polygonOffsetFactor, polygonOffsetUnits, transparent, opacity } = m;
  return new THREE.MeshLambertMaterial({ color, map, vertexColors, side, emissive, emissiveMap, emissiveIntensity, alphaTest, flatShading, polygonOffset, polygonOffsetFactor, polygonOffsetUnits, transparent, opacity });
}
type Shader = Parameters<THREE.Material["onBeforeCompile"]>[0];

const HEAD = /* glsl */ `
uniform sampler2D uScan; uniform sampler2D uShade; uniform vec4 uWin; uniform float uReveal; uniform vec4 uFocus; uniform vec3 uTop; uniform vec3 uLow;
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float scanAt(vec2 p){
  vec2 q = (p - uWin.xy) / uWin.zw;
  float s = (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) ? 0. : texture2D(uScan, q).r;
  return max(s, 1. - smoothstep(uReveal - 260., uReveal, length(p - uWin.xy - uWin.zw * .5)));
}`;

/**
 * Bản đồ quét của UAV. Mọi vật liệu trong cảnh được `wrap` để đọc chung bản đồ này: chỗ chưa quét chỉ là lưới tối,
 * chỗ đang quét thì nhà mọc lên, chỗ quét xong hiện đủ màu.
 */
export class ScanField {
  readonly x0: number; readonly z0: number; readonly w: number; readonly d: number;
  readonly nx: number; readonly nz: number;
  private value: Float32Array; private bytes: Uint8Array<ArrayBuffer>; private live: number[] = []; private hit: Uint8Array;
  private map: THREE.DataTexture;
  private hx: number; private hz: number; private heights: Uint8ClampedArray; private solid: Uint8Array;
  readonly uniforms;
  covered = 0;

  constructor(data: SceneData) {
    const [w, s, e, n] = data.meta.window;
    this.x0 = w; this.z0 = -n; this.w = e - w; this.d = n - s;
    this.nx = Math.ceil(this.w / CELL); this.nz = Math.ceil(this.d / CELL);
    this.value = new Float32Array(this.nx * this.nz); this.bytes = new Uint8Array(this.nx * this.nz); this.hit = new Uint8Array(this.nx * this.nz);
    this.map = new THREE.DataTexture(this.bytes, this.nx, this.nz, THREE.RedFormat);
    this.map.unpackAlignment = 1; this.map.magFilter = this.map.minFilter = THREE.LinearFilter; this.map.needsUpdate = true;

    // Bản đồ độ cao: vẽ các dấu nhà lên canvas, đỏ = chiều cao (0,5 m một mức), lục = đường, lam = nước.
    this.hx = Math.ceil(this.w / PIX); this.hz = Math.ceil(this.d / PIX);
    const c = document.createElement("canvas"); c.width = this.hx; c.height = this.hz;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = "#000"; g.fillRect(0, 0, this.hx, this.hz);
    const trace = (r: number[]) => { for (let i = 0; i < r.length; i += 2) g[i ? "lineTo" : "moveTo"]((r[i] / 10 - w) / PIX, (n - r[i + 1] / 10) / PIX); g.closePath(); };
    const area = (polys: Rings[], color: string) => { g.fillStyle = color; for (const p of polys) { g.beginPath(); p.forEach(trace); g.fill("evenodd"); } };
    area(data.water, "#0000ff"); area(data.road, "#00ff00");
    for (const b of data.buildings) { g.fillStyle = `rgb(${Math.min(255, Math.round(b[0] / 5))},0,0)`; g.beginPath(); trace(b[5]); g.fill(); }
    this.heights = g.getImageData(0, 0, this.hx, this.hz).data;

    // Bóng tiếp xúc: làm nhòe dấu nhà rồi dùng để làm tối mặt đất sát chân tường và trong kiệt.
    const N = this.hx * this.hz;
    let a = new Float32Array(N), b = new Float32Array(N);
    this.solid = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const h = this.heights[i * 4]; a[i] = Math.min(h / 14, 1); this.solid[i] = h ? 1 : this.heights[i * 4 + 1] > 100 ? 2 : this.heights[i * 4 + 2] > 100 ? 3 : 0; }
    for (const step of [1, this.hx, 1, this.hx]) {
      for (let i = 0; i < N; i++) { let v = 0; for (let k = -2; k <= 2; k++) v += a[Math.min(N - 1, Math.max(0, i + k * step))]; b[i] = v / 5; }
      [a, b] = [b, a];
    }
    const shade = new THREE.DataTexture(Uint8Array.from(a, (v) => 255 * (1 - 0.62 * v)), this.hx, this.hz, THREE.RedFormat);
    shade.unpackAlignment = 1; shade.magFilter = shade.minFilter = THREE.LinearFilter; shade.needsUpdate = true;
    this.uniforms = { uScan: { value: this.map }, uShade: { value: shade }, uWin: { value: new THREE.Vector4(this.x0, this.z0, this.w, this.d) }, uReveal: { value: 0 }, uFocus: { value: new THREE.Vector4() }, uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() } };
  }

  /** Độ cao mái nhà tại một điểm, mét. */
  height(x: number, z: number) {
    const i = Math.floor((x - this.x0) / PIX), j = Math.floor((z - this.z0) / PIX);
    return i < 0 || j < 0 || i >= this.hx || j >= this.hz ? 0 : this.heights[(j * this.hx + i) * 4] / 2;
  }
  wet(x: number, z: number) {
    const i = Math.floor((x - this.x0) / PIX), j = Math.floor((z - this.z0) / PIX);
    return i >= 0 && j >= 0 && i < this.hx && j < this.hz && this.solid[j * this.hx + i] === 3;
  }
  /** Điểm này không nằm trong nhà, lòng đường hay mặt nước. */
  free(x: number, z: number) {
    const i = Math.floor((x - this.x0) / PIX), j = Math.floor((z - this.z0) / PIX);
    return i >= 0 && j >= 0 && i < this.hx && j < this.hz && this.solid[j * this.hx + i] === 0;
  }
  /** Chỗ đứng gần nhất: vỉa hè/đất trống, hoặc mái nhà không quá cao khi phố bị ngập. */
  spot(x: number, z: number, roof: boolean): THREE.Vector3 {
    for (let r = 4; r < 70; r += 2) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const i = Math.floor((px - this.x0) / PIX), j = Math.floor((pz - this.z0) / PIX);
      if (i < 1 || j < 1 || i >= this.hx - 1 || j >= this.hz - 1) continue;
      const at = j * this.hx + i, h = this.heights[at * 4], around = [at, at - 1, at + 1, at - this.hx, at + this.hx];
      if (roof ? h > 5 && h < 32 && around.every((q) => this.heights[q * 4] === h) : around.every((q) => this.solid[q] === 0)) return new THREE.Vector3(px, roof ? h / 2 : 0.15, pz);
    }
    return new THREE.Vector3(x, 0.15, z);
  }

  at(x: number, z: number) {
    const i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? 0 : this.value[j * this.nx + i];
  }
  get done() { return this.covered / this.value.length; }

  sweep(x: number, z: number, r: number) {
    const cx = (x - this.x0) / CELL, cz = (z - this.z0) / CELL, q = r / CELL;
    for (let j = Math.max(0, Math.floor(cz - q)); j <= Math.min(this.nz - 1, cz + q); j++)
      for (let i = Math.max(0, Math.floor(cx - q)); i <= Math.min(this.nx - 1, cx + q); i++) {
        const k = j * this.nx + i;
        if (!this.hit[k] && (i - cx) ** 2 + (j - cz) ** 2 < q * q) { this.hit[k] = 1; this.live.push(k); this.covered++; }
      }
  }
  update(dt: number) {
    if (!this.live.length) return;
    this.live = this.live.filter((k) => { const v = Math.min(1, this.value[k] + dt * 0.75); this.value[k] = v; this.bytes[k] = v * 255; return v < 1; });
    this.map.needsUpdate = true;
  }
  fill() { this.hit.fill(1); this.value.fill(1); this.bytes.fill(255); this.covered = this.value.length; this.live = []; this.map.needsUpdate = true; }
  reset() { this.hit.fill(0); this.value.fill(0); this.bytes.fill(0); this.covered = 0; this.live = []; this.map.needsUpdate = true; this.uniforms.uReveal.value = 0; }

  /** Ảnh nền cho bản đồ nhỏ: mỗi ô một điểm ảnh. */
  paint(img: ImageData) {
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) {
      const p = Math.min(this.hz - 1, Math.floor(((j + 0.5) * CELL) / PIX)) * this.hx + Math.min(this.hx - 1, Math.floor(((i + 0.5) * CELL) / PIX));
      const s = this.solid[p], v = this.uniforms.uReveal.value > 400 ? 1 : this.value[k], h = this.heights[p * 4] / 2;
      const c = s === 1 ? [92 + h * 3, 128 + h * 2.4, 150 + h * 2] : s === 2 ? [226, 230, 232] : s === 3 ? [52, 118, 160] : [58, 76, 84];
      for (let q = 0; q < 3; q++) img.data[k * 4 + q] = [9, 20, 30][q] + (c[q] - [9, 20, 30][q]) * v;
      img.data[k * 4 + 3] = 255;
    }
  }

  /** Gắn bản đồ quét vào một vật liệu. rise: nhà, cây mọc lên từ mặt đất. shade: nhận bóng tiếp xúc. hide: chưa quét thì ẩn hẳn.
   * wall: tường tối dần ở chân và trong kiệt hẹp, có vệt ố. glass: phần kính (chỗ bán trong suốt của hoa văn) phản chiếu trời. */
  wrap<T extends THREE.Material>(from: T, { rise = true, shade = false, hide = false, wall = false, glass = false } = {}): T {
    const m = lighter(from) as T; // cùng các thuộc tính mà cảnh dùng tới
    m.onBeforeCompile = (s: Shader) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying float vScan;${HEAD}`)
        .replace("#include <project_vertex>", /* glsl */ `
          vec4 at4 = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            at4 = instanceMatrix * at4;
          #endif
          at4 = modelMatrix * at4;
          vScan = scanAt(at4.xz);
          ${rise ? `at4.y *= mix(.015, 1., smoothstep(.12, .8, vScan));` : ""}
          vAt = at4.xyz;
          vec4 mvPosition = viewMatrix * at4;
          gl_Position = projectionMatrix * mvPosition;`)
        .replace("#include <worldpos_vertex>", "vec4 worldPosition = at4;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying float vScan;${HEAD}`)
        .replace("#include <clipping_planes_fragment>", `${hide ? "if (vScan < .45) discard;" : ""}
          #ifndef DEPTH_PACKING
          if (uFocus.w > 0. && vAt.y > 1.2) { // khoét những gì che khuất vật đang theo dõi (uFocus: vị trí, bán kính)
            vec3 ray = uFocus.xyz - cameraPosition, to = vAt - cameraPosition; float k = dot(to, ray) / dot(ray, ray);
            float open = 1. - smoothstep(uFocus.w * .72, uFocus.w, length(to - ray * k));
            if (k < .96 && open > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
          }
          #endif`)
        .replace("#include <opaque_fragment>", /* glsl */ `#include <opaque_fragment>
          ${shade ? "{ vec2 q = (vAt.xz - uWin.xy) / uWin.zw; if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) gl_FragColor.rgb *= texture2D(uShade, q).r; gl_FragColor.rgb *= .84 + .2 * grain(vAt.xz / 19.) + .12 * grain(vAt.xz / 4.3); }" : ""}
          ${wall || glass ? "vec3 out3 = inverseTransformDirection(normal, viewMatrix);" : ""}
          ${glass ? "{ vec3 eye = normalize(vAt - cameraPosition), r = reflect(eye, out3); float pane = 1. - smoothstep(.55, .95, sampledDiffuseColor.a), f = .16 + .84 * pow(1. - abs(dot(eye, out3)), 4.); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uLow, uTop, smoothstep(-.05, .6, r.y)) * (r.y < 0. ? .45 : 1.), pane * f); }" : ""}
          ${wall ? "if (abs(out3.y) < .5) { float near = texture2D(uShade, (vAt.xz + out3.xz * 3.5 - uWin.xy) / uWin.zw).r; gl_FragColor.rgb *= mix(near, 1., smoothstep(0., 13., vAt.y)) * (.9 + .16 * grain(vec2((vAt.x + vAt.z) * 1.3, vAt.y * .22))); }" : ""}
          if (vScan < .999) {
            vec2 g = abs(fract(vAt.xz / 25.) - .5); float fw = fwidth(vAt.x) + fwidth(vAt.z);
            float grid = smoothstep(.5 - .025 - fw * .03, .5, max(g.x, g.y)) * exp(-fw * .6);
            float ring = smoothstep(.75, 1., abs(fract(vAt.y / 3.4) - .5) * 2.) * step(.4, vAt.y);
            vec3 holo = vec3(.008, .024, .04) + vec3(.03, .22, .3) * grid + vec3(.05, .55, .7) * ring;
            float seen = smoothstep(.45, .95, vScan);
            gl_FragColor.rgb = mix(holo, gl_FragColor.rgb, seen) + vec3(.1, .85, 1.) * (smoothstep(.02, .3, vScan) * (1. - seen)) * .13;
          }`);
    };
    m.customProgramCacheKey = () => `scan${+rise}${+shade}${+hide}${+wall}${+glass}`;
    return m;
  }
  /** Bóng đổ phải mọc theo nhà. */
  readonly depth = this.wrap(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  dress(o: THREE.Object3D) { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.castShadow) m.customDepthMaterial ??= this.depth; }); }
}

/** Đám mây điểm LiDAR: điểm mới sáng lên ở nơi tia quét chạm vào rồi mờ dần. */
export class Lidar {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pos: THREE.BufferAttribute; private born: THREE.BufferAttribute; private next = 0;
  constructor(private field: ScanField, private max = 15000) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3); this.born = new THREE.BufferAttribute(new Float32Array(max).fill(-99), 1);
    this.pos.setUsage(THREE.DynamicDrawUsage); this.born.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.pos); g.setAttribute("born", this.born);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } },
      vertexShader: /* glsl */ `attribute float born; uniform float t; uniform float k; varying float a; varying float h;
        void main(){ float age = max(0., t - born); a = 1. - smoothstep(1.5, 6., age); h = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = a <= 0. ? vec4(0., 0., 9., 1.) : projectionMatrix * p; gl_PointSize = k * clamp(480. / -p.z, 1.5, 3.6) * (1. + 1.2 * exp(-age * 5.)); }`,
      fragmentShader: /* glsl */ `varying float a; varying float h;
        void main(){ if (length(gl_PointCoord - .5) > .5) discard; float q = clamp(h / 26., 0., 1.);
          vec3 c = q < .33 ? mix(vec3(.05,.55,1.), vec3(.1,1.,.75), q * 3.) : q < .66 ? mix(vec3(.1,1.,.75), vec3(1.,.9,.2), q * 3. - 1.) : mix(vec3(1.,.9,.2), vec3(1.,.25,.15), q * 3. - 2.);
          gl_FragColor = vec4(c, a * .85); }`,
    }));
    this.points.frustumCulled = false;
  }
  emit(x: number, z: number, r: number, angle: number, count: number, now: number) {
    const from = this.next;
    for (let i = 0; i < count; i++) {
      const u = (Math.random() * 2 - 1) * r, v = (Math.random() - 0.5) * 9, px = x + Math.cos(angle) * u - Math.sin(angle) * v, pz = z + Math.sin(angle) * u + Math.cos(angle) * v;
      const h = this.field.height(px, pz), side = this.field.height(px + 2.5, pz + 2.5), y = side < h && Math.random() < 0.5 ? side + (h - side) * Math.random() : h;
      this.pos.setXYZ(this.next, px, y + 0.4, pz); this.born.setX(this.next, now);
      this.next = (this.next + 1) % this.max;
    }
    for (const a of [this.pos, this.born]) {
      a.clearUpdateRanges();
      if (this.next > from) a.addUpdateRange(from * a.itemSize, (this.next - from) * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
