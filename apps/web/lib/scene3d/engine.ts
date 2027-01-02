import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Track, buildTracks, poseAt, roadStatus, routePaths } from "../sim";
import { type Stop, hubName, num, waiting } from "../data";
import type { Epoch, Graph, Run, UavImage } from "../types";
import { verdict } from "../yolo";
import { Ants, Flood, Victims, drop, ribbon, rubble } from "./actors";
import { BED, type Door, rescueVehicle, towRig } from "./cars";
import { BODY, type Board, Motion, Planner, paceOf } from "./drive";
import { Boarding, type Group, type Stand, tally } from "./boarding";
import { Hubs } from "./hubs";
import { advice, walkOf } from "../hubs";
import { type City, LAKE, Polyline, buildCity } from "./city";
import { Lidar, ScanField } from "./scan";
import { Fleet, MOST } from "./fleet";
import { scout, type Known } from "./scout";
import { Passages } from "./passages";
import { largest, tone } from "../passages";
import { Disasters, KINDS, type Kind } from "./disasters";
import { type Target, report } from "./report";
import { type FxSet, LEVELS } from "./fx";
import { fuse } from "./fuse";
import { Mirror } from "./mirror";
import { Post } from "./post";
import { Sound } from "./sound";
import { Spray } from "./spray";
import { Station } from "./station";
import { critical, type Critical } from "./critical";
import { clouds, ripples } from "./textures";
import type { Cam, Dash, Hour, Hud, Phase, SceneData, TeamHud, Toast } from "./types";

export interface Screens { box: HTMLElement; pip: HTMLCanvasElement; map: HTMLCanvasElement }
export interface Events { onHud(h: Hud): void; onToast(t: Omit<Toast, "id">): void; /** máy chậm nên đã tự bỏ bớt kỹ thuật */ onFx(f: FxSet): void }
// Các mức chất lượng: độ phân giải tối đa, vẽ lại bóng đổ và camera UAV sau mấy khung hình.
const TIERS = [{ ratio: 2, shadow: 2, eye: 1 }, { ratio: 1.25, shadow: 3, eye: 2 }, { ratio: 1, shadow: 4, eye: 3 }, { ratio: 0.85, shadow: 8, eye: 4 }];
const SOLO = 10; // tự lái một mình: chỉ cần bay dọc chừng này đoạn kiệt, phần còn lại lấy từ bản đồ
const ENOUGH = 0.7; // tự lái: đủ người rồi thì chỉ cần quét chừng này diện tích
const UP = new THREE.Vector3(0, 1, 0), WALK_MPS = 7;
export const TEAM_TONES = ["#4aa3ff", "#b48cff", "#21d19f", "#ff7ac2", "#ffc14a", "#5fe0f0"];
const DAY = { top: "#3f8ad6", low: "#d3e4ee", sun: "#ffeccb", hemi: 0.85, light: 3.7, water: "#4c7f7b" };
const NIGHT = { top: "#050b1c", low: "#18233d", sun: "#8fa8d8", hemi: 0.85, light: 0.6, water: "#16293c" };
const DUSK = { top: "#54719f", low: "#f0b98a", sun: "#ffad62", hemi: 1.15, light: 3.4, water: "#5d6d72" };
const SKY = { day: DAY, dusk: DUSK, night: NIGHT };
/** Hướng tới mặt trời; bầu trời, bóng đổ và phản chiếu cùng dùng một hướng. Chiều thì nắng xiên từ phía tây. */
const RAY = { day: new THREE.Vector3(420, 640, 360).normalize(), dusk: new THREE.Vector3(-0.86, 0.36, 0.36).normalize(), night: new THREE.Vector3(420, 640, 360).normalize() };
const SENSOR = { top: "#02060d", low: "#071826" }; // bầu trời khi khu vực chưa được quét

type Input = { x: number; y: number; up: number; boost: boolean };
/** Một ảnh UAV thật gắn vào đoạn đường `edge`; `at` là nơi đặt trong cảnh. */
interface Shot { i: number; edge: number; at: THREE.Vector3; shut: boolean; seen: boolean }
const LAPSE = { road: 6, back: 3.5, turn: 2 }; // xem gần một xe thì hình chạy nhanh gấp mấy lần ngoài đời
const HOLD = 2.4; // mỗi ảnh UAV hiện ít nhất chừng này giây
interface Car { g: THREE.Group; track?: Track; line?: Polyline; yaw: number; served: number; load: number; /** số người thật sự đang ở trên xe lúc này */ aboard: number; moved: number; slip: number; boarding?: Board & { done: number; down: boolean }; tag: HTMLElement; rig?: THREE.Group; motion?: Motion; /** hướng camera nhìn theo, đứng yên lúc xe lùi và quay đầu */ look: number; steer: number; spot: THREE.Mesh; /** nhóm vừa về trạm, hiện ra khi đã xuống xe hết */ home?: { stop: number; crowd: THREE.Object3D | null; spots: Stand[] }; group?: { stop: number; stands: Stand[] } }
/** Phần chung của đèn, cửa và bánh lái trên mô hình xe. */
interface Rigging { back: THREE.MeshStandardMaterial; stop: THREE.MeshStandardMaterial; steer: THREE.Group[]; open(k: number): void; doors: Door; riders: THREE.Mesh[] }
/** Nhóm đang đi bộ tới điểm tập kết trong mốc này. */
interface March { i: number; line: Polyline; minutes: number; hub: string; told: boolean }

/** Nhiệm vụ 3D: UAV quét khu phố, đàn kiến tìm tuyến, các đội đi cứu. Không phụ thuộc React. */
export class MissionEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(52, 1, 0.8, 6000);
  private eye = new THREE.PerspectiveCamera(62, 1.5, 1, 800);
  // Hình camera UAV vẽ vào ảnh riêng để có thể cập nhật thưa hơn cảnh chính.
  private film = new THREE.WebGLRenderTarget(300, 200, { type: THREE.HalfFloatType, samples: 2 });
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private screen = new THREE.Scene();
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight();
  private hemi = new THREE.HemisphereLight("#fff", "#979080");
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private envs: Partial<Record<Hour, THREE.WebGLRenderTarget>> = {};
  private lake: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private field: ScanField; private lidar: Lidar; private flood: Flood; private fleet!: Fleet; private passages!: Passages; private ants = new Ants();
  private city!: City;
  private street: Polyline; private lines: Polyline[];
  private victims: Victims[] = []; private cars: Car[] = [];
  private disasters: Disasters; private debris: THREE.Group | null = null; private roads: THREE.Group[] = []; private routes: THREE.Group[] = [];
  private labels: { el: HTMLElement; at: THREE.Vector3; show: () => boolean; far: number }[] = [];
  private critical: Critical | null = null;
  private phase: Phase = "ready"; private epoch = 0; private clock = 0; private minute = 0; private length = 0; private linger = 0;
  private cam: Cam = "overview"; private auto = true; private speed = 1; private playing = true; private hour: Hour = "day";
  private fx: FxSet = { ...LEVELS.light }; private easing = false; private post: Post; private mirror = new Mirror(); private spray: Spray; private jumped = true;
  private input: Input = { x: 0, y: 0, up: 0, boost: false }; private keys = new Set<string>();
  private goals: THREE.Vector2[] = []; private layer = true; private latest: { id: number; t: number } | null = null; private lanes: { id: number; at: THREE.Vector3; el: HTMLElement }[] = []; // điểm bay tới khi nước lên; lớp màu kiệt hẻm; đoạn vừa quét; nhãn các đoạn gần nhất
  private seenRoads = new Set<number>(); private reveal = -1; private bright = 0;
  private panels: number[][] = []; // chỗ các bảng thông tin đang chiếm, nhãn 3D tránh ra
  private shots: Shot[] = []; private waitShots: number[] = []; private shot: number | null = null; private held = 0; // ảnh UAV: tất cả, đang chờ hiện, đang hiện
  private news: Disasters["spots"] = []; // sự cố vừa xuất hiện ở mốc này
  private sound = new Sound(); private time = 0; private byHand = false; private warned = 0; private mark: THREE.Vector2 | null = null; private reached = 0;
  private iter = -1; private kept: number[] = []; private told3 = -1; // phút diễn tập đã báo tin tới đâu
  // Nơi đang xem gần: mục tiêu, điểm nhìn vào, chỗ đặt camera, và có phải khoét nhà che không.
  private focus: { t: Target; at: THREE.Vector3; pos: THREE.Vector3; cut: number; back: Cam } | null = null;
  private pools: { id: number; at: THREE.Vector3; el: HTMLElement }[] = []; // nhãn các vùng ngập sâu nhất
  private stations: Station[] = []; private hubs = new Hubs(); private marches: March[] = []; private paths: THREE.Group | null = null; private posts: { at: THREE.Vector3; el: HTMLElement }[] = [];
  private planner: Planner; private boarding: Boarding; private tempo = 2;
  private marks: { name: string; at: THREE.Vector3 }[] = [];
  private hub = new THREE.Vector3(); // giữa các điểm cần cứu và căn cứ, nơi góc toàn cảnh nhìn vào
  private walk = 0; private anchor = new THREE.Vector3(); private yaw = 0; private lift = 0;
  private fly: { t: number; pos: THREE.Vector3; target: THREE.Vector3; toPos: THREE.Vector3; toTarget: THREE.Vector3 } | null = null;
  private base: ImageData; private stamp: HTMLCanvasElement; private painted = -1;
  private raf = 0; private last = 0; private told = 0; private frame = 0; private pace = 16; private tuned = 0; private tier = 0; private dead = false;
  private sized: ResizeObserver; private undo: (() => void)[] = [];

  static async create(ui: Screens, data: SceneData, run: Run, graph: Graph, photos: UavImage[], ev: Events, progress: (f: number) => void, cancelled: () => boolean) {
    const e = new MissionEngine(ui, data, run, graph, photos, ev);
    const breathe = async (f: number) => { progress(f); await new Promise((r) => setTimeout(r)); if (cancelled()) throw new Error("cancelled"); };
    try { await breathe(0.02); e.city = await buildCity(data, e.field, e.junctions(), breathe); } catch (x) { e.dispose(); throw x; }
    e.start();
    return e;
  }

  private constructor(private ui: Screens, private data: SceneData, private run: Run, private graph: Graph, photos: UavImage[], private ev: Events) {
    const { box } = ui;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0; canvas.setAttribute("aria-label", `Cảnh 3D ${data.meta.name ?? "khu đường Hàm Nghi, Đà Nẵng"}`);
    box.prepend(canvas);
    this.camera.layers.enable(1); this.eye.layers.enable(1); // lớp 1: vòng màu, cột sáng, không soi xuống nước
    this.field = new ScanField(data); this.post = new Post(this.renderer); this.spray = new Spray(this.field); this.field.uniforms.uMirror.value = this.mirror.target.texture;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, puff: { value: clouds() }, ray: { value: new THREE.Vector3(420, 640, 360).normalize() }, tint: { value: new THREE.Color() }, k: { value: 0 }, dark: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      // Sương mù của three.js không qua tone mapping, nên bầu trời cũng vậy để đường chân trời liền màu.
      fragmentShader: `uniform vec3 top; uniform vec3 low; uniform sampler2D puff; uniform vec3 ray; uniform vec3 tint; uniform float k; uniform float dark; varying vec3 d;
        void main(){ vec3 n = normalize(d), c = mix(low, top, smoothstep(-.02, .5, n.y)); float s = max(dot(n, ray), 0.), a = atan(n.z, n.x) / 6.2832;
          c += tint * k * (.22 * pow(s, 8.) + .5 * pow(s, 90.) + smoothstep(.9994, .9997, s) * 2.);
          if (n.y > .0 && k > 0.) { vec2 q = vec2(a, n.y * 1.25); vec2 g = vec2(dFdx(q.y), dFdy(q.y)); float m = textureLod(puff, vec2(a * 2., 1. - q.y), clamp(log2(length(g) * 256. + 1e-5), 0., 4.)).a * smoothstep(.02, .2, n.y) * (1. - smoothstep(.7, .8, n.y));
            c = mix(c, mix(mix(low, tint, .55), low * .16, dark), m * k * mix(.85, .55, dark)); }
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: this.film.texture, depthTest: false, depthWrite: false })));
    this.scene.fog = new THREE.Fog("#fff", 500, 2200);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.normalBias = 0.5; this.sun.shadow.autoUpdate = false;
    const n = ripples(); n.repeat.set(110, 110);
    this.lake = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), this.field.wrap(new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.15, normalMap: n, normalScale: new THREE.Vector2(0.2, 0.2) }), { rise: false }));
    this.lake.position.y = LAKE;
    this.lines = graph.edges.map((e) => new Polyline(e.geom.map((p) => this.vec(p))));
    this.street = new Polyline(new THREE.CatmullRomCurve3(data.street.map(([x, y]) => new THREE.Vector3(x / 10, 0, -y / 10)), false, "centripetal").getSpacedPoints(130));
    this.flood = new Flood(this.field, graph, (a, b) => { const v = this.vec([a, b]); return [v.x, v.z]; });
    this.flood.mesh.material.depthWrite = false;
    this.lidar = new Lidar(this.field);
    this.scene.add(this.sky, this.hemi, this.sun, this.sun.target, this.lake, this.flood.mesh, this.lidar.points, this.ants.points, this.spray.group, this.hubs.group);

    this.boarding = new Boarding(this.field); this.scene.add(this.boarding.group);
    this.planner = new Planner({ roads: graph.edges.map((e, i) => ({ u: e.u, v: e.v, width: e.width, pts: this.lines[i].pts.map((p): [number, number] => [p.x, p.z]) })), ground: (x, z) => (this.field.height(x, z) > 0 || this.field.wet(x, z) ? 2 : this.field.free(x, z) ? 1 : 0) });
    const first = run.epochs[0];
    // Các đội xuất phát từ mấy nút đường chung; nút của đội đầu tiên là trạm chỉ huy.
    run.stations.forEach((n, i) => {
      const [lat, lon] = graph.nodes[n], s = new Station(i ? "Trạm cứu hộ" : "Trạm chỉ huy", n, this.vec([lat, lon]), this.field, this.lines.flatMap((l) => l.pts), data.trees); this.stations.push(s); this.scene.add(s.g); fuse(s.g, s.moving);
      this.tag(s.name, s.at.clone().setY(13), "base3d", () => this.phase !== "ready", 3000, () => this.look({ kind: "base", i, name: s.name, node: s.node }));
    });
    this.passages = new Passages(run.fleet?.edges ?? [], this.lines, (id) => tone(largest(run, id))); this.scene.add(this.passages.mesh);
    this.fleet = new Fleet(this.field, this.lines, run.fleet, (p) => this.vec(p), (id) => this.passages.done.has(id), this.stations[0]?.at ?? new THREE.Vector3());
    this.fleet.drones.forEach((d, i) => { this.scene.add(d.g); this.tag(`UAV ${i + 1}`, d.g.position, "uav3d", () => d.g.visible && this.phase !== "ready" && this.phase !== "end", 1600, () => this.setLead(i)); });
    for (let i = 0; i < 8; i++) { const l = { id: -1, at: new THREE.Vector3(), el: null as unknown as HTMLElement }; this.lanes.push(l); l.el = this.tag("", l.at, "lane3d", () => l.id >= 0 && this.passages.mesh.visible, 700, () => this.look({ kind: "road", id: l.id })); }
    run.sites.forEach((s, i) => {
      const [lat, lon] = graph.nodes[s.node], v = this.vec([lat, lon]), wet = graph.edges.some((e, k) => (e.u === s.node || e.v === s.node) && (first.edges[k]?.h.flood_m ?? 0) > 0.35);
      const hub = s.source === "handover", at = hub ? v.clone() : this.field.spot(v.x, v.z, wet), one = new Victims(at, s.people, i, hub); this.victims.push(one); this.scene.add(one.g);
      const over = new THREE.Vector3(), el = this.tag("", over, "site3d", () => { over.set(at.x, at.y + 7, at.z); const text = `${one.left} người${one.walking ? " đang đi bộ" : ""}${["", ", cần sớm", ", nguy kịch"][s.urgency ?? 0]}`; if (el.textContent !== text) el.textContent = text; return !hub && one.found && !one.saved && (one.walking || !!s.urgency || !this.parked(i)); }, 1300, () => this.look({ kind: "site", i }));
    });
    this.disasters = new Disasters(this.field, this.lines, data, this.victims.map((v) => v.at.clone()), (id, k) => this.city.sink(id, k), (x, z) => this.flood.at(x, z)); this.scene.add(this.disasters.group);
    // Nhãn điểm tập kết: bao nhiêu người đang ở đó chờ xe.
    for (let i = 0; i < 16; i++) {
      const post = { at: new THREE.Vector3(), el: null as unknown as HTMLElement }, mine = () => this.hubs.posts[i]; this.posts.push(post);
      post.el = this.tag("", post.at, "hub3d", () => { const h = mine(); if (!h || this.phase === "ready" || this.phase === "scan") return false; post.at.copy(h.at).setY(9.5); const n = this.atHub(h.node), text = `Điểm tập kết ${h.name}${n ? `: ${n} người chờ xe` : ""}`; if (post.el.textContent !== text) post.el.textContent = text; return true; }, 1500, () => { const h = mine(); if (h) this.look({ kind: "hub", node: h.node, name: h.name, water: h.water }); });
    }
    // Mỗi loại sự cố có sẵn vài nhãn, gắn vào sự cố nào đang có trong mốc hiện tại.
    for (const kind of Object.keys(KINDS) as Kind[]) for (let i = 0; i < 4; i++) {
      const at = new THREE.Vector3(), mine = () => this.disasters.spots.filter((q) => q.kind === kind)[i], el = this.tag(KINDS[kind].name, at, "haz3d", () => { const s = mine(); if (s) at.set(s.at.x, 13, s.at.z); return !!s?.seen; }, 1300, () => this.look({ kind: "spot", s: mine() })); el.style.setProperty("--tone", KINDS[kind].color);
    }
    // Hai đoạn đường huyết mạch quan trọng nhất của mốc hiện tại.
    for (let i = 0; i < 2; i++) {
      const at = new THREE.Vector3(), el = this.tag("", at, "life3d", () => { const l = this.critical?.lifelines[i]; if (!l) return false; this.lines[l.id].pose(this.lines[l.id].length / 2, 0, at); at.y = 14; const text = `Huyết mạch: ${l.people} người`; if (el.textContent !== text) el.textContent = text; return true; }, 1600, () => { const l = this.critical?.lifelines[i]; if (l) this.look({ kind: "road", id: l.id }); });
    }
    // Mỗi ảnh UAV thật nằm trên một đoạn đường; YOLO báo bị chặn thì có nhãn để bấm vào xem ảnh.
    photos.forEach((p, i) => {
      if (p.edge == null) return;
      const s: Shot = { i, edge: p.edge, at: this.vec([p.pose.lat, p.pose.lon]), shut: verdict(p.blocked).state === "BLOCKED", seen: false }; this.shots.push(s);
      if (s.shut) this.tag("YOLO: đường bị chặn", s.at.clone().setY(11), "yolo3d", () => s.seen, 1300, () => this.look({ kind: "road", id: s.edge }));
    });
    for (let i = 0; i < 4; i++) {
      const pool = { id: -1, at: new THREE.Vector3(), el: null as unknown as HTMLElement }; this.pools.push(pool);
      pool.el = this.tag("", pool.at, "wet3d", () => pool.id >= 0 && this.phase !== "ready" && this.phase !== "scan", 1300, () => this.look({ kind: "road", id: pool.id }));
    }
    run.teams.forEach((t, k) => {
      const g = rescueVehicle(t.vehicle); fuse(g, g.userData.riders); g.scale.setScalar(1.25); this.scene.add(g);
      const ring = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.8, 48).rotateX(-Math.PI / 2).translate(0, 0.35, 0), new THREE.MeshBasicMaterial({ color: TEAM_TONES[k], transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.layers.set(1); g.add(ring);
      const reach = (BODY[t.vehicle] ?? BODY.pickup).reach * 0.45 + 1.6, tip = new THREE.CircleGeometry(1.1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(reach, 0, 0.4); // vòng mũi tên đánh dấu điểm quay đầu
      const spot = new THREE.Mesh(mergeGeometries([new THREE.RingGeometry(reach - 0.35, reach + 0.35, 48, 1, 0, 5).rotateX(-Math.PI / 2), tip])!, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); spot.layers.set(1); spot.visible = false; this.scene.add(spot);
      this.tag("Điểm quay đầu", spot.position, "turn3d", () => spot.visible, 500, () => this.setCam(`team:${k}`));
      this.cars.push({ g, yaw: 0, look: 0, steer: 0, spot, served: 0, load: 0, aboard: 0, moved: 0, slip: 0, tag: null as unknown as HTMLElement });
      if (t.vehicle === "boat" && run.schema === 4) { const rig = towRig(), truck = rig.children[0]; fuse(truck, truck.userData.riders); fuse(rig); rig.scale.setScalar(1.25); this.scene.add(rig); this.cars[k].rig = rig; }
      const el = this.cars[k].tag = this.tag(run.vehicles[t.vehicle], g.position, "team3d", () => this.phase !== "ready" && this.phase !== "scan" && this.cam !== `team:${k}`, 1600, () => this.setCam(`team:${k}`));
      el.style.setProperty("--tone", TEAM_TONES[k]);
    });
    for (const l of data.landmarks) { const [x, y, h] = l.at, at = new THREE.Vector3(x / 10, h / 10 + 9, -y / 10); this.marks.push({ name: l.name, at }); this.tag(l.name, at, "", () => this.field.at(at.x, at.z) > 0.9 || this.reveal > 900, 900, () => this.look({ kind: "place", name: l.name })); }
    const flag = new THREE.Vector3(); this.tag("Quét lại chỗ này", flag, "goal3d", () => { if (this.mark) flag.set(this.mark.x, 45, this.mark.y); return this.phase === "incident" && !this.auto && !this.reached; }, 3000);

    const all = [...this.victims.map((v) => v.at), ...run.teams.map((t) => { const [a, b] = graph.nodes[t.node]; return this.vec([a, b]); })], span = new THREE.Box3().setFromPoints(all); span.getCenter(this.hub).setY(0);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: 1.52, minDistance: 6, maxDistance: 1500, autoRotateSpeed: 0.5 });
    this.controls.addEventListener("start", () => { this.fly = null; });
    this.stamp = document.createElement("canvas"); this.stamp.width = this.field.nx; this.stamp.height = this.field.nz;
    this.base = new ImageData(this.field.nx, this.field.nz);
    this.sized = new ResizeObserver(() => this.resize());
  }

  private get drone() { return this.fleet.main; }
  private start() {
    this.scene.add(this.city.group);
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => { addEventListener(k, f); this.undo.push(() => removeEventListener(k, f)); };
    const drive = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "Space"];
    on("keydown", (e) => {
      if (e.code === "Escape" && this.focus) { this.leave(); return; }
      const flying = this.phase === "scan" || this.phase === "incident";
      if ((this.cam !== "uav" && !flying) || this.phase === "ready" || !drive.includes(e.code) || /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName) || (e.code === "Space" && (e.target as HTMLElement).tagName === "BUTTON")) return;
      e.preventDefault(); this.keys.add(e.code); if (this.cam !== "uav") this.setCam("uav");
      if (this.auto && e.code !== "ShiftLeft") this.setAuto(false); // chạm phím là giành quyền lái
    });
    on("keyup", (e) => { this.keys.delete(e.code); }); on("blur", () => this.keys.clear());
    const quiet = () => { if (document.hidden) this.sound.hum(0, 0); }; document.addEventListener("visibilitychange", quiet); this.undo.push(() => document.removeEventListener("visibilitychange", quiet));
    let down: [number, number] | null = null; const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) this.pick(e); down = null; });
    const map = this.ui.map, tap = (e: MouseEvent) => {
      const b = map.getBoundingClientRect(), f = this.field, m = f.w / b.width; if (this.phase === "ready") return;
      this.near(f.x0 + (e.clientX - b.left) * m, f.z0 + ((e.clientY - b.top) / b.height) * f.d, 15 * m, 10 * m);
    }; map.addEventListener("click", tap); this.undo.push(() => map.removeEventListener("click", tap));
    this.setHour("day"); this.restart();
    this.sized.observe(this.ui.box); this.resize();
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- Điều khiển từ giao diện ----------
  restart() {
    this.phase = "ready"; this.epoch = 0; this.time = 0; this.told3 = -1; this.mark = null; this.keys.clear(); this.clock = this.minute = 0; this.reveal = -1; this.bright = 0; this.iter = -1;
    this.field.reset(); this.disasters.reset(); this.seenRoads.clear(); this.shots.forEach((s) => { s.seen = false; }); this.waitShots = []; this.shot = null; this.clear();
    this.victims.forEach((v) => v.reset()); this.cars.forEach((c) => { c.served = c.load = c.moved = c.slip = 0; c.home = undefined; }); this.stations.forEach((s) => s.reset()); this.load();
    this.passages.reset(); this.layer = true; this.latest = null; this.goals = []; this.fleet.reset();
    this.enter(0); this.flood.set(this.run.epochs[0].edges, true, this.banks());
    this.focus = null; this.cam = "uav"; this.showcase(true); this.aim(); this.jump();
    this.tell();
  }
  /** Màn hình mở đầu: thấy cả khu phố từ trên cao. Bấm bắt đầu thì bản đồ trống lại để UAV quét. */
  private showcase(on: boolean) {
    if (on) { this.field.fill(); this.cam = "overview"; } else this.field.reset();
    this.field.uniforms.uReveal.value = on ? 5000 : 0; this.bright = on ? 1 : 0; this.paintSky(this.bright);
  }
  begin(auto: boolean) { this.showcase(false); this.auto = auto; this.byHand = !auto; this.sound.start(); this.phase = "scan"; this.clock = 0; this.warned = -9; this.setCam("uav"); this.renderer.domElement.focus({ preventScroll: true }); this.tell(); if (!auto) this.toast({ text: "Vòng cam nhấp nháy trên bản đồ nhỏ là tín hiệu kêu cứu gần nhất.", tone: "find" }); }
  /** Số UAV, đổi được cả khi đang quét. */
  /** Bật hoặc tắt quét ưu tiên. UAV chỉ biết bản đồ đường, trạm và những gì đã quét. */
  setSmart(on: boolean) {
    const at = (x: number, z: number) => this.field.at(x, z) > 0.05, nodes = this.graph.nodes.map(([lat, lon]) => this.vec([lat, lon])), p = new THREE.Vector3();
    const roads = this.graph.edges.map((e, id) => { this.lines[id].pose(this.lines[id].length / 2, 0, p); return { u: e.u, v: e.v, len: e.len, x: p.x, z: p.z }; });
    const known: Known = {
      roads, nodes, stations: this.run.stations, seenRoad: (id) => at(roads[id].x, roads[id].z), seenNode: (n) => at(nodes[n].x, nodes[n].z),
      shut: (id) => Object.entries(this.now.edges[id]?.s ?? {}).some(([v]) => v !== "boat") && Object.entries(this.now.edges[id].s).every(([v, s]) => v === "boat" || s === "BLOCKED"),
      people: (n) => this.victims.reduce((sum, v, i) => sum + (v.found && this.run.sites[i].node === n ? v.left : 0), 0),
    };
    this.fleet.guide = on ? (from, taken) => scout(known, [from], 120, taken)[0] : undefined; this.tell();
  }
  setFleet(n: number) { this.fleet.resize(n, this.phase !== "ready"); if (this.phase === "ready") this.jump(); this.tell(); }
  /** Chọn UAV để theo dõi và lái. */
  setLead(i: number) { if (i >= this.fleet.size) return; if (!this.auto && this.phase === "scan") this.fleet.release(i); this.fleet.lead = i; this.setCam("uav"); }
  setLayer(on: boolean) { this.layer = on; this.tell(); }
  /** Các đoạn kiệt đã quét xong. */
  scannedLanes() { return [...this.passages.done]; }
  setAuto(on: boolean) { if (!on && this.auto) this.fleet.release(this.fleet.lead); this.auto = on; if (on && this.phase === "scan") this.byHand = false; if (!on) this.setCam("uav"); this.tell(); }
  setInput(i: Partial<Input>) { Object.assign(this.input, i); if (this.auto && (i.x || i.y || i.up)) this.setAuto(false); }
  setSpeed(k: number) { this.speed = k; }
  setPlaying(on: boolean) { this.playing = on; this.tell(); }
  setMuted(off: boolean) { this.sound.mute(off); }
  private toast(t: Omit<Toast, "id">) { this.sound.play(t.tone); this.ev.onToast(t); }
  finishScan() { if (this.phase === "scan" && this.reveal < 0) { this.reveal = 0; this.field.fill(); this.passages.all(); this.latest = null; } }
  /** Bỏ qua phần đang chiếu để sang bước kế tiếp. */
  skip() {
    if (this.phase === "scan") { this.byHand = false; this.finishScan(); }
    else if (this.phase === "incident" || this.phase === "search") this.clock = 99;
    else if (this.phase === "drive") { if (this.minute >= this.length) this.linger = 99; this.minute = this.length; }
  }
  setCam(c: Cam) {
    this.cam = c; if (c !== "focus") this.focus = null; this.aim();
    // Khi đi dưới phố, kéo chuột là quay đầu nhìn quanh tại chỗ; các góc khác là xoay quanh vật.
    const look = c === "street", o = this.controls;
    o.enableZoom = o.enablePan = !look; o.rotateSpeed = look ? -0.45 : 1; o.minDistance = look ? 0.1 : 6; o.maxPolarAngle = look ? 2.4 : 1.52;
    const [toPos, toTarget] = this.framing(c); this.lift = 0;
    this.fly = { t: 0, pos: this.camera.position.clone(), target: this.controls.target.clone(), toPos, toTarget };
    this.tell();
  }
  /** Bay lại gần một nơi và mở bảng cảnh báo của nơi đó. */
  look(t: Target) {
    if (this.phase === "ready") return;
    const at = new THREE.Vector3(); let from = at; // điểm phải thấy được, có thể khác tâm hình
    if (t.kind === "site") at.copy(this.victims[t.i].at).setY(this.victims[t.i].at.y + 1);
    else if (t.kind === "place") at.copy(this.marks.find((m) => m.name === t.name)!.at).setY(4);
    else if (t.kind === "hub") at.copy(this.nodeAt(t.node)).setY(1.5);
    else if (t.kind === "base") { const b = this.stations[t.i]; at.copy(b.at).setY(2.5); from = b.at.clone().lerp(b.door, Math.min(1, 7 / (b.at.distanceTo(b.door) || 1))).setY(0.6); }
    else if (t.kind === "road") { this.lines[t.id].pose(this.lines[t.id].length / 2, 0, at); at.y = 1; }
    else if (t.s.core) { at.copy(t.s.at).lerp(t.s.core, 0.5); at.y = t.s.kind === "fire" ? t.s.core.y * 0.7 : 2; from = t.s.at.clone().setY(1.5); } else at.copy(t.s.at).setY(1.5);
    const far = t.kind === "place" ? 150 : t.kind === "road" ? 42 : t.kind === "base" ? 36 : t.kind === "spot" && t.s.core ? (t.s.kind === "fire" ? 50 : 38) : 28, { pos, hidden } = this.vantage(at, far * (this.camera.aspect < 1 ? 1.25 : 1), from, t.kind === "base" ? this.stations[t.i].door : this.camera.position);
    this.focus = { t, at, pos, cut: hidden && !(t.kind === "spot" && t.s.kind === "fire") && t.kind !== "place" ? 8 : 0, back: this.focus?.back ?? this.cam };
    this.setCam("focus");
  }
  /** Đóng bảng cảnh báo, về lại góc nhìn trước đó. */
  leave() { if (this.focus) this.setCam(this.focus.back); }
  /** Thử nhiều hướng quanh điểm nhìn, lấy hướng ít bị nhà che nhất và gần hướng đang nhìn nhất. */
  private vantage(at: THREE.Vector3, far: number, from: THREE.Vector3, cam: THREE.Vector3) {
    const now = Math.atan2(cam.z - at.z, cam.x - at.x), pos = new THREE.Vector3(), p = new THREE.Vector3(), out = new THREE.Vector3(); let best = 1e9, hidden = false;
    for (const tilt of [0.5, 0.66, 0.85, 1.05, 1.25]) for (let k = 0; k < 24; k++) {
      const a = now + (k / 24) * Math.PI * 2, r = Math.cos(tilt) * far; pos.set(at.x + Math.cos(a) * r, at.y + Math.sin(tilt) * far, at.z + Math.sin(a) * r);
      let block = this.field.height(pos.x, pos.z) + 3 > pos.y ? 20 : 0;
      for (let s = 3; s < far; s += 1.5) { p.lerpVectors(from, pos, s / far); if (this.field.height(p.x, p.z) + (s > 9 ? 2 : 0) > p.y) block++; }
      const cost = block * 3 + tilt * 3 + (1 - Math.cos(a - now)) * 0.7; if (cost < best) { best = cost; hidden = block > 0; out.copy(pos); }
    }
    return { pos: out, hidden };
  }
  /** Tìm nơi đáng xem gần tọa độ này nhất: điểm có người và sự cố trước, rồi tới đoạn đường có vấn đề. */
  private near(x: number, z: number, reach: number, road: number) {
    const open = this.phase !== "scan"; let best = reach, t: Target | null = null;
    const offer = (p: THREE.Vector3, to: Target) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; t = to; } };
    this.stations.forEach((s, i) => offer(s.at, { kind: "base", i, name: s.name, node: s.node }));
    this.victims.forEach((v, i) => { if (v.found && !v.hub) offer(v.at, { kind: "site", i }); });
    if (open) this.hubs.posts.forEach((h) => offer(h.at, { kind: "hub", node: h.node, name: h.name, water: h.water }));
    for (const s of this.disasters.spots) if (s.seen) offer(s.at, { kind: "spot", s });
    if (!t) { best = road; for (const id of Object.keys(this.now.edges)) if (open || this.seenRoads.has(+id)) { const d = this.gap(+id, x, z); if (d < best) { best = d; t = { kind: "road", id: +id }; } } }
    if (!t && this.passages.done.size) { best = road; for (const id of this.passages.done) { const d = this.gap(id, x, z); if (d < best) { best = d; t = { kind: "road", id }; } } }
    if (t) this.look(t);
  }
  private gap(id: number, x: number, z: number) {
    let best = 1e9; const l = this.lines[id].pts;
    for (let i = 1; i < l.length; i++) { const a = l[i - 1], dx = l[i].x - a.x, dz = l[i].z - a.z, f = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); best = Math.min(best, Math.hypot(a.x + dx * f - x, a.z + dz * f - z)); }
    return best;
  }
  /** Tình hình cứu hộ của một điểm: đội nào nhận, bao giờ tới. */
  private rescue(i: number): { status: string; team?: number } {
    if (this.victims[i].saved) {
      const k = this.now.done[i] ?? this.cars.findIndex((c) => c.track?.stops.some((s) => s.site === i)), c = this.cars[k], who = this.run.vehicles[this.run.teams[k]?.vehicle];
      return { status: c?.load ? `${who} đã đón hết người ở đây.` : `${who} đã đón hết và đưa ${this.run.teams[k]?.vehicle === "boat" ? "tới điểm tập kết" : "về trạm"}.`, team: c?.load ? k : undefined };
    }
    if (this.phase !== "drive" && this.phase !== "end") return { status: this.phase === "scan" ? "Đang chờ UAV quét xong để chọn đội." : "Đang chờ tuyến mới." };
    for (let k = 0; k < this.cars.length; k++) {
      const all = this.cars[k].track?.stops.filter((q) => q.site === i) ?? [], s = all.find((q) => q.leave > this.minute) ?? all.at(-1); if (!s) continue;
      const name = this.run.vehicles[this.run.teams[k].vehicle], t = Math.max(0, s.arrive - this.minute);
      return { status: t > 0 ? `${name} ${s.again ? "đang đưa người đi, quay lại" : "dự kiến tới"} sau ${Math.max(1, Math.round(t))} phút.` : s.begin && s.begin > this.minute ? `${name} đã tới, đang chờ người đi bộ tới nơi.` : `${name} đang cứu, xong sau ${Math.max(1, Math.round(s.leave - this.minute))} phút.`, team: k };
    }
    return { status: "Chưa đội nào nhận điểm này." };
  }
  /** Ai sẽ tới điểm tập kết này, và bao giờ. */
  private pickup(node: number): { status: string; team?: number } {
    const n = this.atHub(node), here = (q: Stop) => q.site != null && q.node === node && q.leave > this.minute; let best: { k: number; s: Stop } | undefined;
    this.cars.forEach((c, k) => { const s = c.track?.stops.find(here); if (s && this.run.teams[k].vehicle !== "boat" && (!best || s.leave < best.s.leave)) best = { k, s }; });
    const now = n ? `${n} người đang chờ ở đây.` : "Hiện chưa có ai chờ ở đây."; if (!best) return { status: now };
    const t = Math.max(0, best.s.arrive - this.minute); return { status: `${now} ${this.run.vehicles[this.run.teams[best.k].vehicle]} ${t > 0 ? `tới đón sau ${Math.max(1, Math.round(t))} phút.` : "đang ở đây đón người."}`, team: best.k };
  }
  /** Nhóm đang đứng chờ ở một điểm tập kết có bảng hiệu. */
  private parked(i: number) { const g = this.now.guides?.[i]; return !this.victims[i].walking && !!g?.hub && this.hubs.posts.some((h) => h.node === g.node) && this.victims[i].at.distanceTo(this.nodeAt(g.node)) < 12; }
  /** Số người đang có mặt ở một điểm tập kết: nhóm đã đi bộ tới và người xuồng đưa lên bờ. */
  private atHub(node: number) {
    return this.victims.reduce((n, v, i) => n + ((v.hub ? this.run.sites[i].node === node : this.parked(i) && this.now.guides![i].node === node) ? v.left : 0), 0);
  }
  /** Ai xuất phát từ trạm này, đã nhận về bao nhiêu người. */
  private roster(i: number) {
    const s = this.stations[i], teams = this.run.teams.filter((t) => t.node === s.node).map((t) => this.run.vehicles[t.vehicle].toLowerCase());
    return { status: `Nơi xuất phát của ${teams.join(" và ")}. ${s.people ? `Đã đón về ${s.people} người.` : "Chưa có người nào được đưa về."}` };
  }
  private brief() {
    const f = this.focus; if (!f) return null; const { t, at } = f, open = this.phase !== "scan";
    const edges = Object.keys(this.now.edges).filter((id) => open || this.seenRoads.has(+id)).map((id) => ({ id: +id, gap: this.gap(+id, at.x, at.z) }));
    const r = report(this.run, this.graph, this.now, t, { at, waiting: this.victims.reduce((n, v, i) => n + (v.found && !v.saved && Math.hypot(v.at.x - at.x, v.at.z - at.z) < 100 ? v.left : 0), 0), spots: this.disasters.spots.filter((s) => s.seen), edges, critical: this.critical ?? undefined, roof: t.kind === "site" && this.victims[t.i].at.y > 1, ...(t.kind === "site" ? { ...this.rescue(t.i), advice: this.victims[t.i].saved ? "" : advice(this.run, this.now, t.i, this.minute) } : t.kind === "hub" ? this.pickup(t.node) : t.kind === "base" ? this.roster(t.i) : {}) });
    r.shot = t.kind === "road" ? this.shots.find((s) => s.edge === t.id && s.seen)?.i : undefined;
    if (t.kind === "site") r.title = `${this.victims[t.i].left} người chờ cứu`;
    if (t.kind === "site" && this.victims[t.i].saved) { r.title = `${this.run.sites[t.i].people} người đã được đón hết`; r.tone = "#27c46b"; r.alerts = r.alerts.filter((x) => !x.startsWith("Người kẹt")); }
    return r;
  }
  /** Trên điện thoại, bảng cảnh báo nằm nửa dưới nên dời tâm hình lên trên. */
  private aim() {
    const { clientWidth: w, clientHeight: h } = this.ui.box; if (!w || !h) return;
    if (this.cam === "focus" && w <= 600) this.camera.setViewOffset(w, h, 0, h * 0.2, w, h); else this.camera.clearViewOffset();
  }
  setHour(hour: Hour) {
    this.hour = hour; const c = SKY[hour], on = hour === "night", u = this.sky.material.uniforms;
    this.hemi.intensity = c.hemi; this.hemi.color.set({ day: "#eef5ff", dusk: "#cdd3ee", night: "#7f95c9" }[hour]); this.sun.intensity = c.light; this.sun.color.set(c.sun); this.lake.material.color.set(c.water);
    u.ray.value.copy(RAY[hour]); this.field.uniforms.uSun.value.copy(RAY[hour]); this.spray.light(this.sun.color, on ? 0.15 : 1); this.paintSky(1);
    if (!this.envs[hour]) { const s = new THREE.Scene(), p = new THREE.PMREMGenerator(this.renderer), dome = this.sky.clone(); dome.scale.setScalar(0.01); s.add(dome); this.envs[hour] = p.fromScene(s); p.dispose(); }
    this.scene.environment = this.envs[hour]!.texture; this.scene.environmentIntensity = 0.26;
    this.renderer.toneMappingExposure = { day: 0.95, dusk: 1.1, night: 1.15 }[hour];
    this.city.setNight(on); this.paintSky(this.bright); this.jumped = true;
  }
  /** Bật tắt các kỹ thuật hình ảnh. easing: máy chậm thì được tự bỏ bớt. */
  setFx(f: FxSet, easing = false) { this.fx = { ...f }; this.easing = easing; this.field.uniforms.uFx.value.set(+f.noise, +f.bump, +f.wet, +f.leaf); this.spray.group.visible = f.bits; this.sun.shadow.needsUpdate = true; this.jumped = true; }
  /** Chạy tới trước mà không vẽ, dùng khi kiểm thử trên máy không có GPU. */
  advance(seconds: number) { for (let t = 0; t < seconds; t += 0.05) { this.last += 50; this.tick(0.05, this.last / 1000); } this.tell(); this.minimap(); }
  dispose() {
    this.dead = true; this.sound.close(); cancelAnimationFrame(this.raf); this.undo.forEach((f) => f()); this.sized.disconnect(); this.controls.dispose(); this.labels.forEach((l) => l.el.remove());
    this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const k of [m.material].flat()) if (k) { for (const t of Object.values(k)) if (t instanceof THREE.Texture) t.dispose(); k.dispose(); } });
    Object.values(this.envs).forEach((e) => e.dispose()); this.film.dispose(); this.post.dispose(); this.mirror.dispose();
    this.renderer.dispose(); this.renderer.domElement.remove();
  }

  // ---------- Dựng cảnh theo mốc ----------
  private vec([lat, lon]: [number, number]) { const { origin: [ox, oy], k: [kx, ky] } = this.data.meta; return new THREE.Vector3((lon - ox) * kx, 0, -(lat - oy) * ky); }
  private banks() { return (this.now.landings ?? []).map((n) => this.nodeAt(n)); }
  private nodeAt(n: number) { const [lat, lon] = this.graph.nodes[n]; return this.vec([lat, lon]); }
  private junctions() {
    const out: { x: number; z: number; arms: { yaw: number; width: number }[] }[] = [], main = (c: string) => ["primary", "secondary", "tertiary"].includes(c);
    this.graph.nodes.forEach(([lat, lon], n) => {
      const arms = this.graph.edges.filter((e) => (e.u === n || e.v === n) && main(e.cls)); if (arms.length < 3) return;
      const v = this.vec([lat, lon]); out.push({ x: v.x, z: v.z, arms: arms.map((e) => { const g = e.u === n ? e.geom : [...e.geom].reverse(), line = new Polyline(g.map((p) => this.vec(p))), p = new THREE.Vector3(); line.pose(Math.min(10, line.length), 0, p); return { yaw: Math.atan2(-(p.z - v.z), p.x - v.x), width: ({ primary: 9, secondary: 9 } as Record<string, number>)[e.cls] ?? 7 }; }) });
    });
    return out;
  }
  private tag(text: string, at: THREE.Vector3, cls: string, show: () => boolean, far: number, click?: () => void) {
    const el = document.createElement(click ? "button" : "span"); el.className = `tag3d ${cls}`; el.textContent = text; if (click) el.onclick = click;
    this.ui.box.append(el); this.labels.push({ el, at, show, far }); return el;
  }
  private get now(): Epoch { return this.run.epochs[this.epoch]; }
  private get result() { return this.now.algorithms[this.run.algorithms[0]]; }
  private clear() { [...this.roads, ...this.routes, ...(this.debris ? [this.debris] : []), ...(this.paths ? [this.paths] : [])].forEach(drop); this.paths = null; this.roads = []; this.routes = []; this.debris = null; this.ants.points.visible = false; }

  /** Nạp tình trạng đường của một mốc; mặt nước đổi từ từ. */
  private enter(i: number) {
    this.clear(); this.epoch = i;
    const e = this.now, fresh = this.disasters.enter(e); this.flood.set(e.edges, false, this.banks()); this.debris = rubble(e, this.lines, this.field); this.scene.add(this.debris);
    const wet = Object.keys(e.edges).map(Number).filter((id) => (e.edges[id].h.flood_m ?? 0) >= 0.3 && !this.disasters.spots.some((s) => s.edge === id)).sort((a, b) => e.edges[b].h.flood_m - e.edges[a].h.flood_m), far: THREE.Vector3[] = [];
    this.pools.forEach((p) => { p.id = -1; });
    for (const id of wet) { const p = this.pools[far.length], at = new THREE.Vector3(); if (!p) break; this.lines[id].pose(this.lines[id].length / 2, 0, at); if (far.some((q) => q.distanceTo(at) < 170)) continue; far.push(at); p.id = id; p.at.copy(at).setY(12); p.el.textContent = `Ngập ${num(e.edges[id].h.flood_m)} m`; }
    if (i) { fresh.forEach((s) => { s.seen = true; }); this.news = fresh; }
    const trace = this.result.trace ?? [], all: number[][] = [];
    this.kept = trace.map((s) => { for (const o of s.found) { if (all.some((b) => b.every((v, k) => v <= o[k]))) continue; for (let k = all.length - 1; k >= 0; k--) if (o.every((v, q) => v <= all[k][q])) all.splice(k, 1); all.push(o); } return all.length; });
    const tracks = buildTracks(this.run, this.graph, e, this.result.plans[0]), next = this.run.epochs[i + 1];
    const cut = next ? next.t - e.t : 1e9, doors = new Map<string, number>();
    // Hai xe cùng đỗ một chỗ: xe tới sau dừng phía sau xe tới trước.
    const size = (k: number) => (BODY[this.run.teams[k].vehicle] ?? BODY.pickup).len, parks = tracks.map((tr) => tr.stops.map((s) => { const c = s.leg.p.at(-1); return { node: s.node ?? (c === undefined ? -1 : c > 0 ? this.graph.edges[c - 1].v : this.graph.edges[-c - 1].u), from: s.arrive, to: s.leave + 0.5 }; }));
    const back = (k: number, i: number) => { const a = parks[k][i]; return a && a.node >= 0 ? parks.reduce((n, l, j) => (j !== k && l.some((b) => b.node === a.node && (b.from < a.from || (b.from === a.from && j < k)) && b.to > a.from) ? n + (size(j) + size(k)) / 2 + 2 : n), 0) : 0; };
    this.cars.forEach((c, k) => {
      const v = this.run.teams[k].vehicle, tr = tracks[k], pts = tr.path.map((p) => this.vec(p)), key = String(tr.path[0]), slot = doors.get(key) ?? 0; doors.set(key, slot + 12); // hai xe cùng trạm thì đỗ nối đuôi nhau
      c.motion = this.planner.plan(tr, [pts[0].x, pts[0].z], v, (id, x) => paceOf(this.run, this.graph, e, id, x), cut, i ? { x: c.g.position.x, z: c.g.position.z, yaw: c.yaw } : undefined, i ? 0 : slot, (q) => back(k, q));
      c.track = tr; c.line = pts.length > 1 ? new Polyline(pts) : undefined; c.served = 0; c.load = tr.load; c.slip = 0; c.group = undefined; this.arrive(c); if (!i) c.yaw = c.look = c.motion.at(0).yaw;
    });
    this.length = next ? cut : Math.max(...this.cars.map((c) => c.motion!.end)); this.tempo = 2;
    const wait = waiting(e); this.victims.forEach((v, k) => { v.left = wait[k]; if (v.hub && v.left) v.found = true; }); this.hubs.set(this.run, e, (n) => this.nodeAt(n)); this.marchOut(e, wait);
    this.minute = this.linger = 0; this.iter = -1; this.placeCars(0, 0); this.load();
  }
  /** Lối đi bộ của từng nhóm trong mốc này, nối tiếp từ đúng chỗ họ đang đứng. */
  private marchOut(e: Epoch, wait: number[]) {
    this.marches = [];
    e.guides?.forEach((g, i) => {
      const v = this.victims[i]; if (!g.p?.length || !wait[i] || !v) return;
      const pts = walkOf(this.graph, this.run, e, i).path.map((p) => this.vec(p)), a = i * 2.4, end = pts[pts.length - 1]; end.x += Math.cos(a) * 3.4; end.z += Math.sin(a) * 3.4; // các nhóm đứng quanh cột, không chồng lên nhau
      this.marches.push({ i, line: new Polyline([v.at.clone(), ...pts]), minutes: g.t ?? 0, hub: g.hub ?? "", told: false });
    });
  }
  private showPaths() { if (this.paths) drop(this.paths); this.paths = ribbon(this.marches.map((m) => m.line.pts), "#35e08c", 4, 0.4, true, 0.3); this.scene.add(this.paths); }
  private walkers(t: number) {
    const p = new THREE.Vector3();
    for (const m of this.marches) {
      const v = this.victims[m.i], f = m.minutes ? Math.min(1, t / m.minutes) : 1; m.line.pose(m.line.length * f, 0, p); p.y = 0; if (!f) p.copy(v.at); v.move(p, f < 1 && t > 0);
      if (f === 1 && !m.told) { m.told = true; if (m.hub && this.phase === "drive") this.toast({ text: `${v.left} người đã đi bộ tới điểm tập kết ${m.hub}, chờ xe ở đó`, tone: "find" }); }
    }
  }
  private showRoads(width: number) {
    this.roads.forEach(drop); this.roads = [];
    const lists: Record<string, THREE.Vector3[][]> = { closed: [], limited: [] };
    for (const [id, info] of Object.entries(this.now.edges)) { const s = roadStatus(info); if (s) lists[s].push(this.lines[+id].pts); }
    for (const [k, c] of [["closed", "#ff3b30"], ["limited", "#ffa21a"]]) if (lists[k].length) { const r = ribbon(lists[k], c, width, 0.3, true, width > 5 ? 0.4 : 0.12); this.scene.add(r); this.roads.push(r); }
  }
  private showRoutes(paths: THREE.Vector3[][], width: number) { this.routes.forEach(drop); this.routes = paths.map((p, k) => { const r = ribbon(p.length > 1 ? [p] : [], TEAM_TONES[k], width, 0.45, false, width > 8 ? 0.4 : 0.12); this.scene.add(r); return r; }); }

  /** Đổi góc nhìn khi sang bước mới. Đang xem gần một nơi thì giữ nguyên, chỉ đổi góc sẽ quay về; tự lái UAV thì phải quay lại lái. */
  private shift(c: Cam) { if (this.focus && (this.auto || c !== "uav")) this.focus.back = c; else this.setCam(c); }
  private go(p: Phase) {
    this.phase = p; this.clock = 0; this.warned = -9; this.critical = p === "search" || p === "drive" ? critical(this.run, this.graph, this.now, this.victims.map((v) => v.left)) : null;
    if (p === "incident") {
      this.enter(this.epoch + 1); const e = this.now, shut = Object.values(e.edges).filter((x) => roadStatus(x)).length;
      const mid = e.changed_edges.map((id) => this.lines[id].pts[0]).reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(e.changed_edges.length || 1);
      // Điểm quét lại nằm trên đoạn đường vừa đổi, gần tâm vùng thay đổi nhất.
      const near = e.changed_edges.flatMap((id) => this.lines[id].pts).sort((a, b) => a.distanceToSquared(mid) - b.distanceToSquared(mid))[0] ?? mid;
      const hot = this.news.find((s) => s.kind === "collapse") ?? this.news[0]; // ưu tiên tới xem sự cố mới
      this.mark = hot ? new THREE.Vector2(hot.at.x, hot.at.z) : new THREE.Vector2(near.x, near.z); 
      // Mỗi UAV tới một nơi vừa đổi khác nhau, UAV đang theo dõi tới nơi chính.
      this.goals = [this.mark.clone()]; for (const q of [...this.news.map((s) => s.at), ...e.changed_edges.map((id) => this.lines[id].pts[0])]) if (this.goals.length < MOST && this.goals.every((g) => Math.hypot(g.x - q.x, g.y - q.z) > 160)) this.goals.push(new THREE.Vector2(q.x, q.z));
       this.reached = 0; this.shift("uav");
      this.toast({ text: `Phút ${e.t}: nước lên${this.news.length ? `, thêm ${[...new Set(this.news.map((s) => KINDS[s.kind].name.toLowerCase()))].join(", ")}` : ""}. ${shut} đoạn đường bị chặn hoặc hạn chế. ${this.auto ? "UAV bay tới kiểm tra" : "Lái UAV tới điểm được đánh dấu"}.`, tone: "bad" });
    }
    if (p === "search") { this.layer = false; this.showRoads(8); this.shift("overview"); this.ants.points.visible = true; }
    if (p === "drive") {
      this.ants.points.visible = false; this.showRoutes(this.cars.map((c) => c.line?.pts ?? []), 8); this.showRoads(1.8); this.showPaths();
      if (this.epoch === 0) { let best = 0; this.cars.forEach((c, k) => { if ((c.track?.stops.length ?? 0) > (this.cars[best].track?.stops.length ?? 0)) best = k; }); this.shift(`team:${best}`); } else if (["overview", "uav"].includes(this.focus?.back ?? this.cam)) { const k = this.cars.findIndex((c) => !!c.line); this.shift(k < 0 ? "overview" : `team:${k}`); }
    }
    if (p === "end") { this.setCam("overview"); this.sound.play("end"); }
    this.tell();
  }

  // ---------- Vòng lặp ----------
  private loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = THREE.MathUtils.clamp((now - this.last) / 1000, 0, 0.1);
    // Máy yếu: hạ dần độ phân giải, rồi vẽ bóng đổ và camera UAV thưa hơn. Không tắt hẳn bóng vì phải dịch lại mọi shader.
    const gap = now - this.last; if (!document.hidden && gap < 1000) this.pace += (Math.min(gap, 150) - this.pace) * (gap > 90 ? 0.12 : 0.03); // máy rất chậm vẫn phải được tính, chỉ bỏ qua lúc trang bị treo hẳn
    this.last = now; this.frame++;
    if (this.easing && this.pace > 35 && now - this.tuned > 2500 && this.tier === TIERS.length - 1) { this.tuned = now; this.pace = 20; this.setFx(LEVELS.light); this.ev.onFx(this.fx); }
    if (this.pace > 35 && now - this.tuned > 2500 && this.tier < TIERS.length - 1) { this.tuned = now; this.tier++; this.pace = 20; this.renderer.setPixelRatio(Math.min(devicePixelRatio, TIERS[this.tier].ratio)); this.resize(); }
    this.sun.shadow.needsUpdate = this.frame % TIERS[this.tier].shadow === 0;
    this.tick(dt, now / 1000); this.draw();
    this.sound.hum(this.playing && !document.hidden && this.phase !== "ready" && this.phase !== "end" ? (this.cam === "uav" ? 1 : 0.15) : 0, Math.hypot(this.drone.vx, this.drone.vz));
    if (now - this.told > 140) { this.told = now; this.tell(); this.minimap(); }
  };

  private tick(dt: number, time: number) {
    const go = this.playing ? dt : 0;
    if (this.phase !== "ready") this.clock += go * (this.phase === "scan" ? 1 : this.speed);
    this.moveDrone(go, time);
    if (this.phase === "scan" && this.reveal < 0) { this.time += go; this.discover(); }
    this.held += go; if (this.held > HOLD && this.waitShots.length) { this.shot = this.waitShots.shift()!; this.held = 0; this.tell(); } else if (this.shot != null && (this.held > 6 || (this.phase !== "scan" && this.phase !== "incident"))) this.shot = null;
    if (this.reveal >= 0 && this.reveal < 5000) { this.reveal += go * (this.reveal > 1500 ? 4000 : 620); this.field.uniforms.uReveal.value = this.reveal; this.bright = THREE.MathUtils.smoothstep(this.reveal, 100, 1500); this.paintSky(this.bright);
      if (this.phase === "scan" && this.reveal > 1500) { this.victims.forEach((v) => { v.found = !v.hub; }); this.disasters.spots.forEach((s) => { s.seen = true; }); this.shots.forEach((s) => { s.seen = true; }); this.waitShots = []; this.toast({ text: `Bản đồ đã đủ: ${this.run.sites.filter((s) => s.source !== "handover").length} điểm có người kẹt. ${this.run.notes ? "Các đội lên đường." : "Bắt đầu tìm phương án."}`, tone: "good" }); this.go("search"); } }
    if (this.phase === "incident") this.recheck(go);
    this.passages.mesh.visible = this.layer && this.phase !== "ready" && this.phase !== "end"; if (this.frame % 20 === 0) this.nameLanes();
    if (this.phase === "search") this.search();
    if (this.phase === "drive") this.drive(go, dt);
    const watch = this.phase === "incident"; if (this.phase !== "ready" && this.phase !== "scan") this.disasters.drop(watch ? this.drone.g.position : null);
    this.disasters.update(go, time, this.reveal >= 0); this.field.update(go); this.flood.update(go, time); this.ants.update(go); this.victims.forEach((v) => v.update(time, this.camera.position));
    this.stations.forEach((s) => s.update(time)); this.lidar.points.material.uniforms.t.value = time;
    this.hubs.update(this.camera.position); this.hubs.group.visible = this.phase !== "ready" && this.phase !== "scan";
    for (const r of [...this.roads, ...this.routes, ...(this.paths ? [this.paths] : [])]) r.userData.uniforms.t.value = time;
    this.cars.forEach((c, k) => { (c.g.userData.beacon as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(time * 9 + k) > 0 ? 3 : 0.2; c.g.visible = this.phase !== "ready" && (this.phase !== "scan" || this.field.at(c.g.position.x, c.g.position.z) > 0.8 || this.reveal > 0); if (c.rig) c.rig.visible = c.g.visible; });
    this.lake.material.normalMap!.offset.set(time * 0.006, time * 0.009);
    if (this.cam === "street") this.walk = (this.walk + WALK_MPS * go) % this.street.length;
    this.controls.autoRotate = this.cam === "overview" && this.playing && !this.fly && ["ready", "search", "end"].includes(this.phase);
    this.moveCamera(dt); if (this.fx.bits) this.spray.update(go, time, this.cars.map((c) => ({ at: c.g.position, on: c.g.visible && this.phase === "drive" })), (x, z) => this.flood.at(x, z), this.camera.position); this.city.cull(this.camera.position); this.placeLabels();
  }

  /** Nước lên: UAV tự bay thì chờ vài giây, tự lái thì chờ người chơi bay tới nơi. */
  private recheck(go: number) {
    if (this.auto) { if (this.clock > 6 * this.speed) this.go("search"); return; }
    const p = this.drone.g.position;
    if (this.reached || Math.hypot(p.x - this.mark!.x, p.z - this.mark!.y) < 75) { this.reached += go; if (this.reached > 2.5) this.go("search"); }
    else if (this.clock > 45 * this.speed) { this.auto = true; this.clock = 0; this.toast({ text: "Nước đang lên nhanh, UAV tự bay tới kiểm tra.", tone: "bad" }); }
  }
  private moveDrone(dt: number, time: number) {
    if (this.phase === "ready") { this.fleet.active.forEach((d) => d.pose(time, dt, false, 0)); return; }
    const scanning = this.phase === "scan" || this.phase === "incident", f = this.field, n = this.fleet.size, open = this.phase === "scan" && this.reveal < 0;
    this.fleet.active.forEach((d, i) => {
      const p = d.g.position, mine = i === this.fleet.lead;
      if (mine && !this.auto) { this.steer(dt); if (open && d.alt < 80 && this.frame % 3 === 0) this.passages.pass(p.x, p.z, 18).forEach((id) => this.surveyed(id, true)); }
      else if (open) this.fleet.scan(i, dt, this.speed).forEach((id) => this.surveyed(id, mine));
      else {
        const goal = this.phase === "incident" ? this.goals[mine ? 0 : (i || this.fleet.lead) % this.goals.length] : undefined, car = this.cam.startsWith("team:") && mine ? +this.cam.slice(5) : i % this.cars.length, q = this.cars[car].g.position, a = time * 0.16 + i;
        const to = goal ?? new THREE.Vector2(q.x + Math.cos(a) * 85, q.z + Math.sin(a) * 85), v = goal ? 170 : 60;
        const dx = to.x - p.x, dz = to.y - p.z, l = Math.hypot(dx, dz) || 1, want = Math.atan2(-dz, dx), turn = Math.atan2(Math.sin(want - d.heading), Math.cos(want - d.heading)), pace = Math.min(v, l * 1.6), e = 1 - Math.exp(-dt * 2.6);
        if (l > 12) d.heading += turn * (1 - Math.exp(-dt * 2.4));
        d.vx += ((dx / l) * pace - d.vx) * e; d.vz += ((dz / l) * pace - d.vz) * e;
        d.alt += (105 + i * 7 - d.alt) * (1 - Math.exp(-dt));
      }
      if (!open || (mine && !this.auto)) { p.x += d.vx * dt; p.z += d.vz * dt; }
      p.x = THREE.MathUtils.clamp(p.x, f.x0, f.x0 + f.w); p.z = THREE.MathUtils.clamp(p.z, f.z0, f.z0 + f.d);
      d.alt = Math.max(THREE.MathUtils.clamp(d.alt, 30, 190), f.height(p.x, p.z) + 14); // không đâm vào nhà
      const beam = (scanning && this.reveal < 200 || this.phase === "incident") && (mine && !this.auto || this.phase === "incident" || this.fleet.job(i) !== "idle"); d.pose(time, dt, beam, time * 5.5 + i);
      if (scanning && dt > 0 && beam) { if (open) f.sweep(p.x, p.z, d.radius); this.lidar.emit(p.x, p.z, d.radius, time * 5.5 + i, Math.min(500, Math.round((dt * 7000) / Math.sqrt(n) / (mine ? 1 : 1.5))), time); }
    });
  }
  /** Lái tay UAV đang chọn. */
  private steer(dt: number) {
    const d = this.drone, p = d.g.position, k = this.keys, has = (...c: string[]) => +c.some((x) => k.has(x));
    const fwd = has("KeyW", "ArrowUp") - has("KeyS", "ArrowDown") + this.input.y, turn = has("KeyA", "ArrowLeft") - has("KeyD", "ArrowRight") - this.input.x, up = has("KeyE", "Space") - has("KeyQ") + this.input.up;
    d.heading += turn * dt * 1.35; d.alt += up * dt * 42;
    const v = fwd * (has("ShiftLeft") || this.input.boost ? 105 : 62), e = 1 - Math.exp(-dt * 2.2); d.vx += (Math.cos(d.heading) * v - d.vx) * e; d.vz += (-Math.sin(d.heading) * v - d.vz) * e;
    const f = this.field, m = 4; if (dt && fwd && (p.x < f.x0 + m || p.z < f.z0 + m || p.x > f.x0 + f.w - m || p.z > f.z0 + f.d - m) && this.clock - this.warned > 6) { this.warned = this.clock; this.toast({ text: "Hết khu vực cần quét. Hãy xoay UAV quay lại.", tone: "find" }); }
  }
  /** Một đoạn kiệt vừa được bay dọc xong. UAV đang theo dõi được ưu tiên hiện trên bảng "vừa quét". */
  private surveyed(id: number, mine: boolean) {
    if (!this.passages.mark(id)) return;
    if (mine || !this.latest || this.time - this.latest.t > 2.5) this.latest = { id, t: this.time };
  }
  /** Còn bao nhiêu kiệt phải bay mới được coi là quét xong. */
  private get lanesDone() { const { done, ids } = this.passages; return done.size >= (!this.auto && this.fleet.size === 1 ? Math.min(SOLO, ids.length) : ids.length); }
  /** Nhãn bề rộng cho các đoạn kiệt đã quét gần tâm hình nhất. */
  private nameLanes() {
    const c = this.cam === "uav" ? this.drone.g.position : this.controls.target, near: { id: number; d: number }[] = [], p = new THREE.Vector3();
    if (this.passages.mesh.visible) for (const id of this.passages.done) { const l = this.lines[id]; if (l.length < 25) continue; l.pose(l.length / 2, 0, p); const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < 260) near.push({ id, d }); }
    near.sort((a, b) => a.d - b.d); const want = near.slice(0, this.lanes.length).map((x) => x.id);
    for (const l of this.lanes) if (!want.includes(l.id)) l.id = -1; // nhãn còn dùng thì giữ nguyên để khỏi nhấp nháy
    for (const id of want) if (!this.lanes.some((l) => l.id === id)) { const l = this.lanes.find((x) => x.id < 0)!; l.id = id; this.lines[id].pose(this.lines[id].length / 2, 0, l.at); l.at.y = 9; l.el.textContent = `Rộng ${num(this.graph.edges[id].width)} m`; l.el.style.setProperty("--tone", tone(largest(this.run, id))); }
  }
  /** Tự lái: người kẹt gần nhất chưa tìm thấy, hoặc vùng tối gần nhất khi đã đủ người. */
  private signal(): THREE.Vector2 | undefined {
    const p = this.drone.g.position; let best = 1e12, out: THREE.Vector2 | undefined;
    for (const v of this.victims) if (!v.found && !v.hub) { const d = (v.at.x - p.x) ** 2 + (v.at.z - p.z) ** 2; if (d < best) { best = d; out = new THREE.Vector2(v.at.x, v.at.z); } }
    return out ?? (this.field.done < ENOUGH ? this.fleet.gap(p) : this.nearestLane(p));
  }
  /** Đoạn kiệt chưa quét gần nhất, để người tự lái biết bay tới đâu. */
  private nearestLane(p: THREE.Vector3) {
    let best = 1e12, out: THREE.Vector2 | undefined; if (this.lanesDone) return out;
    for (const id of this.passages.ids) if (!this.passages.done.has(id)) for (const q of this.lines[id].pts) { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < best) { best = d; out = new THREE.Vector2(q.x, q.z); } }
    return out;
  }
  private discover() {
    this.victims.forEach((v, i) => { if (!v.found && !v.hub && this.field.at(v.at.x, v.at.z) > 0.6) { v.found = true; this.toast({ text: `Phát hiện ${this.run.sites[i].people} người kẹt${v.at.y > 1 ? " trên mái nhà" : ""}`, tone: "find" }); } });
    if (this.frame % 12 === 0) for (const [id, info] of Object.entries(this.now.edges)) if (!this.seenRoads.has(+id) && roadStatus(info)) { const p = this.lines[+id].pts[this.lines[+id].pts.length >> 1]; if (this.field.at(p.x, p.z) > 0.6) this.seenRoads.add(+id); }
    for (const s of this.disasters.spots) if (!s.seen && this.field.at(s.at.x, s.at.z) > 0.6) { s.seen = true; this.toast({ text: `Phát hiện ${KINDS[s.kind].name.toLowerCase()}${this.graph.edges[s.edge].name ? ` ở ${this.graph.edges[s.edge].name.replace(/^Đường /, "")}` : ""}`, tone: "warn" }); }
    for (const s of this.shots) if (!s.seen && this.field.at(s.at.x, s.at.z) > 0.6) {
      s.seen = true; if (s.shut) this.waitShots.unshift(s.i); else this.waitShots.push(s.i); // ảnh có đường bị chặn được xem trước
      if (s.shut) this.toast({ text: `YOLO thấy đường bị chặn${this.graph.edges[s.edge].name ? ` ở ${this.graph.edges[s.edge].name.replace(/^Đường /, "")}` : ""}`, tone: "warn" });
    }
    if (this.waitShots.length > 3) this.waitShots.length = 3; // bay nhanh thì bỏ bớt ảnh cũ
    if (this.field.done > (this.auto ? 0.96 : ENOUGH) && this.victims.every((v) => v.found || v.hub) && this.lanesDone) this.finishScan();
  }
  private search() {
    const trace = this.result.trace, S = this.epoch ? 6 : 9;
    if (!trace || this.clock >= S) return this.go("drive");
    const i = Math.min(trace.length - 1, Math.floor((this.clock / S) * trace.length));
    if (i === this.iter) return;
    let best: number[][] | undefined; for (let k = this.iter + 1; k <= i; k++) best = trace[k].best ?? best;
    this.iter = i; const lay = (r: number[][]) => routePaths(this.run, this.graph, this.now, r).map((p) => p.map((q) => this.vec(q)));
    if (best) this.showRoutes(lay(best), 9);
    this.ants.follow(trace[i].tried.flatMap(lay));
  }
  private drive(go: number, dt: number) {
    const want = this.lapse(); this.tempo = want > this.tempo ? want : this.tempo + (want - this.tempo) * (1 - Math.exp(-dt * 5)); // chậm lại ngay, nhanh lên từ từ
    let to = this.minute + (go / this.tempo) * this.speed; const mine = this.cam.startsWith("team:") ? this.cars[+this.cam.slice(5)].motion?.boards.find((b) => b.t0 > this.minute) : undefined; if (mine) to = Math.min(to, mine.t0 + 1e-4); // tua nhanh cũng không nhảy qua lúc người bắt đầu lên xe
    this.minute = Math.min(this.length, to);
    this.placeCars(this.minute, dt); this.relay();
    if (this.minute < this.length) return;
    if (this.epoch + 1 < this.run.epochs.length) return this.go("incident");
    // Đội cuối vừa về: nán lại nhìn mọi người ở trạm rồi mới tổng kết.
    if (!this.linger && !this.focus) { const last = this.cars.reduce((a, b) => ((b.track?.time ?? 0) > (a.track?.time ?? 0) ? b : a)).g.position, i = this.stations.reduce((x, s, k) => (s.door.distanceTo(last) < this.stations[x].door.distanceTo(last) ? k : x), 0), s = this.stations[i]; if (s.people) this.look({ kind: "base", i, name: s.name, node: s.node }); }
    this.linger += go; if (this.linger > 6 || !this.home) this.go("end");
  }
  /** Bản phát lại diễn tập: báo những gì sở chỉ huy nhận được tới phút này. */
  private relay() {
    const now = this.now.t + this.minute, { notes = [], drops = [] } = this.run;
    for (const n of notes) if (n.kind === "surprise" && n.t > this.told3 && n.t <= now) this.toast({ text: `${this.run.vehicles[this.run.teams[n.team!].vehicle]} gặp đường bị chặn${this.graph.edges[n.edge!].name ? ` ở ${this.graph.edges[n.edge!].name.replace(/^Đường /, "")}` : ""} mà chưa ai báo`, tone: "bad" });
    for (const d of drops) if (d.t > this.told3 && d.t <= now) this.toast({ text: `UAV vừa thả thuốc và nước cho ${this.victims[d.site].left} người đang chờ`, tone: "good" });
    this.told3 = now;
  }
  /** Xuồng nổi chỉ vào tới mép nước chứ không leo lên bờ: phải lùi hay tiến bao nhiêu mét để còn ở chỗ đủ nước. */
  private ashore(m: Motion, t: number) {
    const wet = (d: number) => { const p = m.beside(t, d); return this.flood.at(p.x, p.z) >= 0.3; };
    for (let d = 0; d <= 60; d += 1.5) { if (wet(-d)) return -d; if (wet(d)) return d; }
    return 0;
  }
  /** Ghi sổ các lần dừng đã xong, đúng thứ tự thời gian giữa mọi đội: xuồng trả người trước thì xe mới đón được. */
  private settle(t: number) {
    const due = this.cars.flatMap((c, k) => { const from = c.served; if (!c.track) return []; c.served = Math.max(from, poseAt(c.track, t).served); return c.track.stops.slice(from, c.served).map((s) => ({ c, k, s })); });
    due.sort((x, y) => x.s.leave - y.s.leave || Number(y.s.handover != null) - Number(x.s.handover != null));
    for (const { c, k, s } of due) {
      const who = this.run.vehicles[this.run.teams[k].vehicle];
      if (s.launch) this.toast({ text: s.launch === "down" ? `Xe kéo đã hạ ${who.toLowerCase()} xuống nước` : `${who} được đưa lên xe kéo để sang vùng ngập khác`, tone: "find" });
      else if (s.handover != null) {
        const v = this.victims[s.handover], n = -s.took; v.found = true; v.left += n; c.moved += n; this.toast({ text: `${who} đưa ${n} người tới ${this.place(s.handover)}, chờ xe chở về trạm`, tone: "good" });
      } else if (s.site == null) {
        const n = -s.took, base = this.depot(c.line, s); c.moved += n;
        if (n) { this.arrive(c); const w = base.welcome(n), i = c.track!.stops.indexOf(s); c.home = { stop: i, ...w }; if (w.crowd) w.crowd.visible = !c.motion?.boards.some((b) => b.stop === i && b.t1 > t); if (n > 1) this.toast({ text: `${who} đã đưa ${n} người về ${base.name.toLowerCase()}`, tone: "good" }); }
      } else {
        const v = this.victims[s.site]; v.found = true; v.left -= s.took;
        if (s.took > 1 || v.saved) this.toast({ text: v.left ? `${who} đã đầy, đón ${s.took} người, còn ${v.left} người chờ` : `${who} đã đón ${s.took} người${v.hub ? ` ở ${this.place(s.site)}` : s.took < v.count ? " cuối cùng ở điểm này" : ""}`, tone: "good" });
      }
      c.load = s.load; this.load();
    }
  }
  private placeCars(t: number, dt: number) {
    this.walkers(t); this.settle(t); const on = this.phase === "drive";
    this.cars.forEach((c, k) => {
      const m = c.motion; if (!c.track || !m) return;
      const p = poseAt(c.track, t), boat = this.run.teams[k].vehicle === "boat", towed = !!c.rig && !p.afloat, now = m.at(t), ease = dt ? 1 - Math.exp(-dt * 12) : 1, rig = c.g.userData as Rigging;
      if (c.rig) { const to = towed ? 0 : this.ashore(m, t); c.slip += (to - c.slip) * (dt ? 1 - Math.exp(-dt * 2.5) : 1); }
      const at = Math.abs(c.slip) > 0.5 ? m.beside(t, c.slip) : now; c.g.position.x = at.x; c.g.position.z = at.z;
      c.yaw += Math.atan2(Math.sin(now.yaw - c.yaw), Math.cos(now.yaw - c.yaw)) * ease; if (now.moving && now.mode === "road") c.look = now.yaw;
      if (c.line && this.routes[k]) this.routes[k].userData.uniforms.passed.value = on ? (now.d / (c.track.cum.at(-1) || 1)) * c.line.length - 3 : -1;
      c.g.rotation.y = c.yaw; c.g.position.y = !boat ? 0 : towed ? BED * 1.25 : this.flood.at(c.g.position.x, c.g.position.z) - 0.1;
      const body = BODY[towed ? "rig" : this.run.teams[k].vehicle] ?? BODY.pickup; c.steer += (THREE.MathUtils.clamp(Math.atan(now.bend * body.base) * now.gear, -0.6, 0.6) - c.steer) * ease;
      let lamps = rig;
      if (towed) { // hạ xuồng xong thì xe kéo đỗ lại ở bến; rơ moóc gập theo đầu kéo khi vào cua
        const r = c.rig!, truck = r.children[0], dx = now.tx - at.x, dz = now.tz - at.z, cos = Math.cos(c.yaw), sin = Math.sin(c.yaw); r.position.copy(c.g.position).setY(0); r.rotation.y = c.yaw;
        truck.position.set((dx * cos - dz * sin) / 1.25, 0, (dx * sin + dz * cos) / 1.25); truck.rotation.y = now.tyaw - now.yaw; lamps = truck.userData as Rigging;
      }
      lamps.steer.forEach((w) => { w.rotation.y = c.steer; }); lamps.back.emissiveIntensity = on && now.gear < 0 && now.mode !== "road" ? 3 : 0; lamps.stop.emissiveIntensity = on && now.braking ? 2.4 : 0.25;
      const turn = on ? m.turns.find((q) => t > q.t0 - 0.4 && t < q.t1 && !m.board(t)) : undefined; c.spot.visible = !!turn && c.g.visible; if (turn) { c.spot.position.set(turn.x, (boat ? this.flood.at(turn.x, turn.z) : 0) + 0.3, turn.z); c.spot.rotation.y = t * 9; }
    });
    this.embark(t);
  }
  /** Người đang lên và xuống xe ở phút này. Số người ở chỗ chờ và trên xe đổi theo từng người một. */
  private embark(t: number) {
    const groups: Group[] = []; this.victims.forEach((v) => { v.show = null; });
    this.cars.forEach((c, k) => {
      const rig = c.g.userData as Rigging, b = this.phase === "drive" ? c.motion?.board(t) : undefined; let aboard = c.load;
      if (!b || !c.track) { rig.open(0); if (c.home?.crowd && !c.home.crowd.visible) this.arrive(c); }
      else {
        const s = c.track.stops[b.stop], n = Math.abs(b.n), down = b.n < 0, q = (t - b.t0) / (b.t1 - b.t0), settled = t >= s.leave, { gone, done } = tally(q, n), v = s.site != null ? this.victims[s.site] : s.handover != null ? this.victims[s.handover] : undefined;
        if (v) { v.found = true; const base = settled ? v.left + b.n : v.left; if (c.group?.stop !== b.stop) c.group = { stop: b.stop, stands: Array.from({ length: n }, (_, i) => v.slot(Math.max(0, down ? base + i : base - 1 - i))) }; if (!down) v.show = base - gone; else if (settled) v.show = base; }
        // Camera dạt sang bên có người để thấy rõ cửa xe và người bước lên.
        const stands = v ? c.group!.stands : c.home?.stop === b.stop ? c.home.spots : []; if (stands.length) c.look = c.yaw + (c.g.worldToLocal(stands[0].at.clone()).z < 0 ? -0.95 : 0.95); rig.open(THREE.MathUtils.smoothstep(Math.min(q, 1 - q), 0, 0.06));
        groups.push({ car: c.g, door: rig.doors, q, down, stands }); aboard = s.load - s.took + (down ? -gone : done);
        const el = `${this.run.vehicles[this.run.teams[k].vehicle]}: ${down ? "xuống" : "lên"} ${done}/${n}`; if (c.tag.textContent !== el) c.tag.textContent = el; c.boarding = { ...b, done, down };
      }
      if (!b && c.boarding) { c.boarding = undefined; c.look = c.yaw; this.load(); }
      c.aboard = aboard; rig.riders.forEach((r, i) => { r.visible = i < aboard; });
    });
    this.boarding.update(groups, this.time + t * 60);
  }
  /** Cho hiện nhóm vừa về trạm, khi họ đã xuống xe xong hoặc khi phần đó bị bỏ qua. */
  private arrive(c: Car) { if (c.home?.crowd) c.home.crowd.visible = true; c.home = undefined; }
  /** Một phút mô phỏng chiếu trong mấy giây. Xe đang chạy thì nhanh gấp 6 lần thật, lùi và quay đầu thì chậm hơn để nhìn rõ, lúc sơ cứu tại chỗ thì tua nhanh. */
  private lapse(): number {
    let k = this.cam.startsWith("team:") ? +this.cam.slice(5) : -1;
    if (k < 0 && this.focus && ["site", "hub", "base"].includes(this.focus.t.kind)) { const at = this.focus.at; k = this.cars.findIndex((c) => c.motion?.board(this.minute) && Math.hypot(c.g.position.x - at.x, c.g.position.z - at.z) < 45); }
    const m = k < 0 ? undefined : this.cars[k].motion; if (!m) return 2;
    const b = m.board(this.minute); if (b) return (4 + 1.3 * Math.abs(b.n)) / (b.t1 - b.t0);
    const now = m.at(this.minute); return now.moving || now.mode !== "road" ? (60 * now.rate) / LAPSE[now.mode] : 1.1;
  }
  /** Đồng hồ tốc độ của xe đang được theo dõi. */
  private dash(): Dash | null {
    if (!this.cam.startsWith("team:") || this.phase !== "drive") return null;
    const k = +this.cam.slice(5), c = this.cars[k], m = c.motion, v = this.run.teams[k].vehicle; if (!m || !c.track) return null;
    const now = m.at(this.minute), tow = !!c.rig && !poseAt(c.track, this.minute).afloat, kind = tow ? "rig" : v, body = BODY[kind] ?? BODY.pickup, e = this.graph.edges[now.edge], p = paceOf(this.run, this.graph, this.now, now.edge, tow ? "pickup" : v), busy = now.moving || now.mode !== "road";
    const turn = m.turns.find((q) => this.minute >= q.t0 && this.minute < q.t1), width = `lòng đường ${num(e.width)} m`, b = c.boarding;
    const note = b ? (b.down ? `Đang cho người xuống: ${b.done}/${-b.n}` : `Đang đón người lên: ${b.done}/${b.n}`) : !busy ? "Đang dừng"
      : turn ? (turn.kind === "side" ? "Quay đầu: lùi vào đường nhánh rồi tiến ra" : v === "motorbike" ? "Quay đầu tại chỗ" : "Quay đầu: tiến, lùi từng nhịp") : now.mode === "back" ? `Đang lùi: ${width}, không đủ chỗ quay đầu`
      : p.why.length ? `Đi cẩn thận: ${p.why.map((w) => w.toLowerCase()).join(", ")}` : v === "boat" && !tow ? "Chạy trên vùng ngập" : e.width < 4 || ["service", "path", "living_street"].includes(e.cls) ? `Đường hẹp, ${width}, đi chậm` : `Đường thông thoáng, ${width}`;
    return { team: k, kmh: busy ? now.kmh : 0, top: body.top, limit: !busy ? null : now.mode === "turn" ? body.crawl : now.mode === "back" ? body.back : p.kmh, state: !busy ? "stop" : now.gear < 0 ? "back" : now.mode === "turn" ? "turn" : p.why.length ? "care" : "go", note, lapse: busy ? (LAPSE[now.mode] * this.speed) : null };
  }

  private place(site: number) { const g = this.run.sites[site]; return `điểm tập kết ${hubName(this.run, g.node)}`; }
  private get shore() { return this.victims.reduce((n, v) => n + (v.hub ? v.left : 0), 0); }
  private get home() { return this.stations.reduce((n, s) => n + s.people, 0); }
  /** Trạm mà lần dừng `s` ghé: nút cuối của chặng, hoặc nút đội đang đứng nếu không phải đi đâu. */
  private depot(line: Polyline | undefined, s: Stop) {
    const c = s.leg.p.at(-1), e = c === undefined ? undefined : this.graph.edges[Math.abs(c) - 1], node = e ? (c! > 0 ? e.v : e.u) : s.node, i = this.stations.findIndex((x) => x.node === node);
    if (i >= 0) return this.stations[i];
    const at = line?.pts[0] ?? this.stations[0].door; return this.stations.reduce((x, y) => (y.door.distanceTo(at) < x.door.distanceTo(at) ? y : x));
  }
  /** Cập nhật số người đi cùng từng đội trên nhãn và trên xe. */
  private load() {
    this.cars.forEach((c, k) => { const n = c.load, name = this.run.vehicles[this.run.teams[k].vehicle]; c.tag.textContent = n ? `${name}, ${n}/${this.run.teams[k].seats} chỗ` : name; });
  }

  // ---------- Hình ảnh ----------
  private paintSky(k: number) {
    const c = SKY[this.hour], night = this.hour === "night", u = this.sky.material.uniforms;
    u.k.value = k; u.dark.value = +night; u.tint.value.set(night ? "#aebfe6" : this.hour === "dusk" ? "#ffb070" : "#fff1d6"); this.field.uniforms.uTop.value.set(c.top); this.field.uniforms.uLow.value.set(c.low);
    u.top.value.set(SENSOR.top).lerp(new THREE.Color(c.top), k); u.low.value.set(SENSOR.low).lerp(new THREE.Color(c.low), k); (this.scene.fog as THREE.Fog).color.copy(u.low.value);
  }
  private draw() {
    const r = this.renderer, { box, pip } = this.ui; r.setScissorTest(false); r.setViewport(0, 0, box.clientWidth, box.clientHeight); r.clear();
    // Khoét nhà che xe đang theo dõi, hoặc che UAV khi bay thấp.
    const focus = this.field.uniforms.uFocus.value, team = this.cam.startsWith("team:"), at = team ? this.cars[+this.cam.slice(5)].g.position : this.drone.g.position;
    focus.set(at.x, at.y + (team ? 1.5 : 0), at.z, this.fly ? 0 : team ? 7 : this.cam === "uav" ? 30 : 0);
    if (this.focus) focus.set(this.focus.at.x, this.focus.at.y, this.focus.at.z, this.fly ? 0 : this.focus.cut);
    this.disasters.view.px.value = (r.domElement.height / 2) / Math.tan((this.camera.fov * Math.PI) / 360); this.paint(box.clientWidth, box.clientHeight); focus.w = 0;
    if (!pip.clientWidth || !(this.phase === "scan" || this.phase === "incident")) return;
    // Camera gắn dưới UAV, nhìn thẳng xuống, vẽ vào góc màn hình.
    const a = box.getBoundingClientRect(), b = pip.getBoundingClientRect(), p = this.drone.g.position, x = b.left - a.left, y = a.bottom - b.bottom;
    this.eye.aspect = b.width / b.height; this.eye.position.set(p.x, p.y - 4, p.z); this.eye.up.set(Math.cos(this.drone.heading), 0, -Math.sin(this.drone.heading)); this.eye.lookAt(p.x, 0, p.z); this.eye.updateProjectionMatrix(); this.eye.updateMatrixWorld();
    this.fleet.show(false); this.lidar.points.visible = false; this.victims.forEach((v) => { v.g.children[1].visible = false; });
    if (this.frame % TIERS[this.tier].eye === 0 || !this.film.texture.userData.ready) {
      const k = this.renderer.getPixelRatio(); this.film.setSize(Math.round(b.width * k), Math.round(b.height * k)); this.film.texture.userData.ready = true; this.disasters.view.px.value = (b.height * k) / 1.2;
      r.setRenderTarget(this.film); r.clear(); r.render(this.scene, this.eye); r.setRenderTarget(null);
    }
    this.fleet.show(); this.lidar.points.visible = true; this.victims.forEach((v) => { v.g.children[1].visible = true; });
    r.setScissorTest(true); r.setViewport(x, y, b.width, b.height); r.setScissor(x, y, b.width, b.height); r.render(this.screen, this.flat);
    this.boxes(b.width, b.height);
  }
  /** Vẽ cảnh chính, kèm soi bóng nước và hậu kỳ nếu đang bật. */
  private paint(w: number, h: number) {
    const r = this.renderer, cam = this.camera, f = this.fx, u = this.field.uniforms, team = this.cam.startsWith("team:"), fx = { ...f, blur: f.blur && team && this.phase === "drive" } /* nhòe tốc độ chỉ dành cho lúc theo xe, không dùng khi xem UAV */, at = team ? this.cars[+this.cam.slice(5)].g.position : this.controls.target;
    // Chỉ soi bóng khi camera ở thấp và quanh đó có nước; mặt gương đặt ở mực nước gần nơi đang nhìn.
    const near = f.mirror && cam.position.y < 45 && this.phase !== "scan" ? Math.max(this.flood.at(at.x, at.z), this.flood.at(cam.position.x, cam.position.z), this.flood.at((at.x + cam.position.x) / 2, (at.z + cam.position.z) / 2)) : 0, on = near > 0.04 && cam.position.y > near + 0.3;
    u.uFx2.value.x = 0;
    if (on && (this.frame % 2 === 0 || this.jumped)) { const cut = u.uFocus.value.w, k = r.getPixelRatio(), hide = [this.flood.mesh, this.lake, this.spray.group, this.passages.mesh, ...this.labels3d()], was = hide.map((o) => o.visible), fresh = this.sun.shadow.needsUpdate; u.uFocus.value.w = 0; hide.forEach((o) => { o.visible = false; }); cam.updateMatrixWorld();
      this.mirror.render(r, this.scene, cam, near, w * k, h * k, u.uMirrorM.value); hide.forEach((o, i) => { o.visible = was[i]; }); u.uFocus.value.w = cut; if (fresh) this.sun.shadow.needsUpdate = false; r.setViewport(0, 0, w, h); }
    u.uFx2.value.x = +on;
    if (Post.needed(fx)) this.post.render(this.scene, cam, w, h, { fx, dark: +(this.hour === "night"), still: this.still.set(at.x, at.y + 1.2, at.z, team ? 5 : 0), cut: this.jumped });
    else r.render(this.scene, cam);
    u.uFx2.value.x = 0; this.jumped = false;
  }
  private still = new THREE.Vector4();
  /** Dải màu và vòng đánh dấu: không có ngoài đời nên không soi xuống nước. */
  private labels3d() { return [...this.roads, ...this.routes, this.ants.points, this.lidar.points]; }
  /** Khung nhận diện trên hình camera UAV. */
  private boxes(w: number, h: number) {
    const c = this.ui.pip; if (c.width !== Math.round(w)) { c.width = Math.round(w); c.height = Math.round(h); }
    const g = c.getContext("2d")!, v = new THREE.Vector3(), used: [number, number][] = []; g.clearRect(0, 0, c.width, c.height); g.lineWidth = 2; g.font = "600 11px system-ui, sans-serif";
    const mark = (at: THREE.Vector3, size: number, text: string, color: string) => {
      v.copy(at).project(this.eye); const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h; if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.92 || used.some(([a, b]) => Math.hypot(a - x, b - y) < 38)) return;
      used.push([x, y]); g.strokeStyle = color; g.strokeRect(x - size / 2, y - size / 2, size, size); g.fillStyle = color; g.fillRect(x - size / 2 - 1, y - size / 2 - 15, g.measureText(text).width + 8, 15); g.fillStyle = "#06121a"; g.fillText(text, x - size / 2 + 3, y - size / 2 - 4);
    };
    this.victims.forEach((q) => { if (q.found && !q.saved) mark(q.at, 26, "Người", "#ffb020"); });
    for (const s of this.disasters.spots) if (s.seen) mark(s.at, 38, KINDS[s.kind].name, KINDS[s.kind].color);
    for (const [id, i] of Object.entries(this.now.edges)) { const pts = this.lines[+id].pts, p = pts[pts.length >> 1]; if (Math.abs(p.x - this.eye.position.x) > 130 || Math.abs(p.z - this.eye.position.z) > 130 || (this.phase === "scan" && this.field.at(p.x, p.z) < 0.6)) continue; if (i.h.obstruction > 0.05) mark(p, 34, "Vật cản", "#ff5d52"); else if (i.h.debris > 0.1) mark(p, 34, "Đất đá", "#ff5d52"); else if (i.h.flood_m > 0.2) mark(p, 34, "Ngập", "#4cc9ff"); }
  }
  private minimap() {
    const o = this.ui.box.getBoundingClientRect(); this.panels = [...this.ui.box.querySelectorAll(".hud, .hint3d")].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - o.left - 30, r.top - o.top, r.right - o.left + 30, r.bottom - o.top + 26]);
    const c = this.ui.map; if (!c.clientWidth) return;
    const f = this.field, W = c.width, H = c.height, g = c.getContext("2d")!, X = (x: number) => ((x - f.x0) / f.w) * W, Z = (z: number) => ((z - f.z0) / f.d) * H, key = f.covered + (this.reveal > 400 ? 1e6 : 0) + (this.phase === "scan" ? this.frame : 0);
    if (key !== this.painted) { this.painted = key; f.paint(this.base); this.stamp.getContext("2d")!.putImageData(this.base, 0, 0); }
    g.imageSmoothingEnabled = true; g.drawImage(this.stamp, 0, 0, W, H);
    const line = (p: THREE.Vector3[], color: string, w: number) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(q.x), Z(q.z))); g.stroke(); };
    const known = (id: string) => (this.phase !== "scan" && this.phase !== "ready") || this.field.at(this.lines[+id].pts[0].x, this.lines[+id].pts[0].z) > 0.6;
    for (const [id, i] of Object.entries(this.now.edges)) if ((i.h.flood_m ?? 0) > 0.1 && known(id)) line(this.lines[+id].pts, "#1d7dff", 9);
    for (const [id, i] of Object.entries(this.now.edges)) if (this.phase !== "scan" && this.phase !== "ready" || this.seenRoads.has(+id)) { const s = roadStatus(i); if (s) line(this.lines[+id].pts, s === "closed" ? "#ff4a3f" : "#ffab2e", 3); }
    if (this.passages.mesh.visible) for (const id of this.passages.done) line(this.lines[id].pts, tone(largest(this.run, id)), 2);
    if (this.phase === "drive") this.cars.forEach((q, k) => q.line && line(q.line.pts, TEAM_TONES[k], 3));
    const spot = (x: number, z: number, r: number, color: string) => { g.fillStyle = color; g.strokeStyle = "#04101a"; g.lineWidth = 2; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); g.stroke(); };
    if (this.phase === "drive") for (const m of this.marches) { g.setLineDash([7, 5]); line(m.line.pts, "#35e08c", 3); g.setLineDash([]); }
    if (this.hubs.group.visible) for (const h of this.hubs.posts) { const x = X(h.at.x), y = Z(h.at.z); g.fillStyle = "#0b7a4a"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.fillRect(x - 9, y - 9, 18, 18); g.strokeRect(x - 9, y - 9, 18, 18); g.fillStyle = "#fff"; g.font = "800 14px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(h.name, x, y + 1); }
    for (const s of this.disasters.spots) if (s.seen) { g.save(); g.translate(X(s.at.x), Z(s.at.z)); g.rotate(Math.PI / 4); g.fillStyle = KINDS[s.kind].color; g.strokeStyle = "#04101a"; g.lineWidth = 2; g.fillRect(-6, -6, 12, 12); g.strokeRect(-6, -6, 12, 12); g.restore(); }
    for (const s of this.shots) if (s.seen) { g.fillStyle = s.shut ? "#ff3b30" : "#2fd46b"; g.strokeStyle = "#fff"; g.lineWidth = 2; g.fillRect(X(s.at.x) - 5, Z(s.at.z) - 5, 10, 10); g.strokeRect(X(s.at.x) - 5, Z(s.at.z) - 5, 10, 10); }
    const call = this.auto ? undefined : this.phase === "scan" && this.reveal < 0 ? this.signal() : this.phase === "incident" && !this.reached ? this.mark : undefined;
    if (call) for (const lag of [0, 0.5]) { const k = (this.last / 1300 + lag) % 1; g.globalAlpha = 1 - k; g.strokeStyle = "#ff9226"; g.lineWidth = 4; g.beginPath(); g.arc(X(call.x), Z(call.y), 5 + k * 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
    for (const s of this.stations) { const x = X(s.at.x), y = Z(s.at.z); g.fillStyle = "#fff"; g.strokeStyle = "#04101a"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 12, y - 2); g.lineTo(x + 12, y + 10); g.lineTo(x - 12, y + 10); g.lineTo(x - 12, y - 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#d62f2a"; g.fillRect(x - 2, y - 5, 4, 12); g.fillRect(x - 6, y - 1, 12, 4); }
    this.victims.forEach((v) => v.found && !v.hub && spot(v.at.x, v.at.z, 6, v.saved ? "#27c46b" : "#ff9226"));
    if (this.phase !== "scan" && this.phase !== "ready") this.cars.forEach((q, k) => spot(q.g.position.x, q.g.position.z, 8, TEAM_TONES[k]));
    this.fleet.active.forEach((d, i) => {
      const p = d.g.position, mine = i === this.fleet.lead; g.strokeStyle = "#39e6ff"; g.lineWidth = mine ? 2 : 1; if (this.phase === "scan" || this.phase === "incident") { g.beginPath(); g.arc(X(p.x), Z(p.z), (d.radius / f.w) * W, 0, 7); g.stroke(); }
      g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(-d.heading); if (!mine) g.scale(0.8, 0.8); g.fillStyle = mine ? "#fff" : "#9beaff"; g.strokeStyle = "#04101a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 7); g.lineTo(-3, 0); g.lineTo(-7, -7); g.closePath(); g.fill(); g.stroke(); g.restore();
    });
  }

  private track(v: Cam, out: THREE.Vector3): number | null {
    if (v === "street") { const y = this.street.pose(this.walk, 1.2, out); out.y = 2.8 + this.flood.at(out.x, out.z); return y; }
    if (v === "uav") { out.copy(this.drone.g.position); out.y = this.drone.alt; return this.drone.heading; }
    if (v.startsWith("team:")) { const c = this.cars[+v.slice(5)]; out.copy(c.g.position); out.y += 2; return c.look; }
    return null;
  }
  private framing(v: Cam): [THREE.Vector3, THREE.Vector3] {
    if (v === "focus" && this.focus) return [this.focus.pos.clone(), this.focus.at.clone()];
    const yaw = this.track(v, this.anchor);
    if (yaw === null) {
      if (this.phase === "ready") return [new THREE.Vector3(-190, 150, 330).multiplyScalar(this.camera.aspect < 1 ? 1.3 : 1).add(this.hub), this.hub.clone().setY(30)];
      // Lùi vừa đủ để thấy mọi trạm, chừa chỗ cho bảng ở mép phải và mép dưới.
      const eye = new THREE.PerspectiveCamera(this.camera.fov, this.camera.aspect, 1, 9000), p = new THREE.Vector3(); let k = 1;
      for (; k < 2; k += 0.05) { eye.position.copy(this.hub).add(new THREE.Vector3(-330, 430, 560).multiplyScalar(k)); eye.lookAt(this.hub); eye.updateMatrixWorld(); if (this.stations.every((s) => { p.copy(s.at).setY(13).project(eye); return p.z < 1 && Math.abs(p.x) < 0.52 && Math.abs(p.y) < 0.8; })) break; }
      return [eye.position.clone(), this.hub.clone()];
    }
    this.yaw = yaw;
    const [back, ahead] = v === "street" ? [[-0.5, 0], [0, 0]] : v === "uav" ? [[-92, 52], [30, -62]] : [[-19, 8.5], [6, 0]], at = ([x, y]: number[]) => this.anchor.clone().add(new THREE.Vector3(x, y, 0).applyAxisAngle(UP, yaw));
    return [at(back), at(ahead)];
  }
  private jump() { const [a, b] = this.framing(this.cam); this.camera.position.copy(a); this.controls.target.copy(b); this.fly = null; this.jumped = true; }
  private moveCamera(dt: number) {
    const cam = this.camera.position, target = this.controls.target, next = new THREE.Vector3(), yaw = this.track(this.cam, next);
    cam.y -= this.lift;
    if (yaw !== null) {
      const turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * (1 - Math.exp(-dt * (this.cam.startsWith("team:") ? 2 : 3.2))), carry = (p: THREE.Vector3) => p.sub(this.anchor).applyAxisAngle(UP, turn).add(next);
      if (this.fly) { carry(this.fly.toPos); carry(this.fly.toTarget); } else { carry(cam); carry(target); }
      this.anchor.copy(next); this.yaw += turn;
    }
    if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / 1.7); const k = f.t * f.t * (3 - 2 * f.t);
      cam.lerpVectors(f.pos, f.toPos, k); target.lerpVectors(f.target, f.toTarget, k); if (f.t === 1) this.fly = null;
    }
    this.controls.update();
    // Camera chạm vào nhà thì được nâng lên khỏi mái; nhà chắn trước mặt thì được khoét ra lúc vẽ.
    const street = this.cam === "street"; let need = street || this.fly ? 0 : Math.max(0, this.field.height(cam.x, cam.z) + 3 - cam.y);
    if (this.cam.startsWith("team:")) need = Math.min(need, 20);
    this.lift += (need - this.lift) * (1 - Math.exp(-dt * (need > this.lift || street ? 9 : 2)));
    cam.y = Math.max(cam.y + this.lift, 1.2);
    if (this.lift > 0.05) this.camera.lookAt(target);
    this.sky.position.copy(cam); const fog = this.scene.fog as THREE.Fog; fog.near = 700 + cam.y * 1.6; fog.far = 2300 + cam.y;
    const r = THREE.MathUtils.clamp(cam.distanceTo(target) * 0.95, 95, 560), s = this.sun.shadow.camera, grid = r / 40, c = this.cam === "uav" ? next : target, cx = Math.round(c.x / grid) * grid, cz = Math.round(c.z / grid) * grid;
    this.sun.target.position.set(cx, 0, cz); this.sun.position.copy(RAY[this.hour]).multiplyScalar(847).add(this.sun.target.position); // buổi sáng nắng từ phía biển
    if (Math.abs(s.right - r) > 2) { s.left = s.bottom = -r; s.right = s.top = r; s.near = 50; s.far = 1700; s.updateProjectionMatrix(); }
  }
  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.ui.box, p = new THREE.Vector3(), used: [number, number][] = [];
    for (const l of this.labels) {
      let on = this.phase !== "ready" && l.show(), x = 0, y = 0;
      if (on) { p.copy(l.at); if (l.el.classList.contains("team3d")) p.y += 6; on = p.distanceTo(this.camera.position) < l.far; p.project(this.camera); x = ((p.x + 1) / 2) * w; y = ((1 - p.y) / 2) * h; on &&= p.z < 1 && x > 30 && x < w - 30 && y > 20 && y < h - 20 && !this.panels.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && !used.some(([a, b]) => Math.abs(a - x) < 80 && Math.abs(b - y) < 26); }
      l.el.style.visibility = on ? "visible" : "hidden";
      if (on) { used.push([x, y]); l.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    }
  }
  private pick(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const k = this.cars.findIndex((c) => c.g.visible && ray.intersectObject(c.g).length); if (k >= 0) return this.setCam(`team:${k}`);
    if (this.phase === "ready" || (this.cam === "uav" && !this.auto)) return; // đang tự lái thì không giật camera đi chỗ khác
    const p = new THREE.Vector3(); let d = 4; // dò theo tia nhìn tới khi chạm mái nhà hoặc mặt đất
    for (; d < 2500; d += Math.max(1, d * 0.004)) { ray.ray.at(d, p); if (p.y <= Math.max(0.3, this.field.height(p.x, p.z))) break; }
    if (d < 2500) this.near(p.x, p.z, Math.max(12, d * 0.035), Math.max(9, d * 0.018));
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.ui.box; if (!w || !h) return;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = w < h ? 68 : 52; this.camera.updateProjectionMatrix(); this.aim();
    this.lidar.points.material.uniforms.k.value = this.renderer.getPixelRatio();
  }
  private tell() {
    const people = (l: number[]) => l.reduce((n, s) => n + (this.victims[s].hub ? 0 : this.run.sites[s].people), 0), e = this.now, found = this.victims.map((v, i) => (v.found ? i : -1)).filter((i) => i >= 0);
    const teams: TeamHud[] = this.cars.map((c, k) => {
      const p = c.track && poseAt(c.track, this.minute), busy = !!c.track?.stops.length || c.load > 0;
      return { load: c.aboard, seats: this.run.teams[k].seats, people: c.moved, doing: !p || p.finished ? (busy ? "done" : "wait") : (p.seg?.kind === "wait" ? "hold" : p.seg?.kind ?? "go"), tow: !!p?.seg?.tow, site: p?.seg?.site, again: !!p?.seg?.again, board: c.boarding && { down: c.boarding.down, done: c.boarding.done, of: Math.abs(c.boarding.n) }, back: !c.load };
    });
    this.ev.onHud({
      phase: this.phase, epoch: this.epoch, cam: this.cam, auto: this.auto, scanned: this.reveal >= 0 ? 1 : this.field.done, sites: found.length, people: people(found), hazards: Object.fromEntries((Object.keys(KINDS) as Kind[]).map((k) => [k, this.disasters.spots.filter((s) => s.kind === k && s.seen).length])) as Record<Kind, number>,
      alt: this.drone.alt, iter: Math.max(0, this.iter), iters: (this.result.trace?.length ?? 1) - 1, kept: this.kept[Math.max(0, this.iter)] ?? 0,
      playing: this.playing, time: this.time, byHand: this.byHand, minute: e.t + Math.min(this.minute, Math.max(...this.cars.map((c) => c.track?.time ?? 0), this.run.epochs[this.epoch + 1] ? this.length : 0)), dash: this.dash(), saved: this.victims.reduce((n, v) => n + (v.hub ? 0 : v.count - v.left), 0), teams, home: this.home, shore: this.shore, focus: this.brief(), shot: this.shot, shots: this.shots.filter((s) => s.seen).length,
      fleet: { smart: !!this.fleet.guide, size: this.fleet.size, lead: this.fleet.lead, jobs: this.fleet.active.map((_, i) => this.fleet.job(i)) }, lanes: { done: this.passages.done.size, total: this.passages.ids.length, latest: this.latest && this.time - this.latest.t < 6 ? this.latest.id : null }, layer: this.layer,
    });
  }
}
