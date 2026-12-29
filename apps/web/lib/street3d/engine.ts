import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { EdgeState } from "../types";
import { rescueVehicle } from "./cars";
import { RIVER, buildCity, smooth } from "./city";
import { ripples } from "./textures";
import type { Picked, StreetData, View } from "./types";

interface Events { onPick(p: Picked | null): void; onWalk(fraction: number): void; onView(v: View | null): void }
const LANE: Record<string, number> = { heavy: -4, pickup: -1.2, boat: 1.7, motorbike: 4.5 };
const START: Record<string, number> = { heavy: 0.16, pickup: 0.12, motorbike: 0.2, boat: 0.14 };
const REFUGE: Record<string, number> = { heavy: 92, pickup: 105, motorbike: 114 }; // chỗ chờ trên Cầu Rồng, mét từ đầu cầu
const WALK_MPS = 9, UP = new THREE.Vector3(0, 1, 0);
const DAY = { top: "#4f93d2", low: "#cfe0ea", fog: "#cfe0ea", sun: "#ffedc9", hemi: 0.95, light: 3.6, env: 0.3, water: "#3f7274" };
const NIGHT = { top: "#050b1c", low: "#18233d", fog: "#18233d", sun: "#8fa8d8", hemi: 0.5, light: 0.45, env: 0.3, water: "#16293c" };

/** Cảnh 3D của con phố. Không phụ thuộc React; giao diện gọi các hàm set… bên dưới. */
export class StreetEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 1, 6000);
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight();
  private hemi = new THREE.HemisphereLight("#fff", "#8d8778");
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private envs: Partial<Record<"day" | "night", THREE.WebGLRenderTarget>> = {};
  private water: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private street;
  private city;
  private cars: { kind: string; g: THREE.Group; s: number; v: number; side: number; refuge: boolean }[] = [];
  private traffic: { body: THREE.InstancedMesh; top: THREE.InstancedMesh; s: number[] };
  private labels: { el: HTMLButtonElement; at: THREE.Vector3 }[] = [];
  private view: View | null = "overview";
  private walk = 0;
  private anchor = new THREE.Vector3();
  private yaw = 0;
  private fly: { t: number; pos: THREE.Vector3; target: THREE.Vector3; toPos: THREE.Vector3; toTarget: THREE.Vector3 } | null = null;
  private depth = 0;
  private level = RIVER;
  private night = false;
  private playing = true;
  private raf = 0;
  private last = 0;
  private shown = 0;
  private slow = 0;
  private sized: ResizeObserver;

  constructor(private box: HTMLElement, private data: StreetData, private ev: Events) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Mô hình 3D đường Bạch Đằng, Đà Nẵng. Phím mũi tên để dịch góc nhìn.");
    box.prepend(canvas);

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      // Sương mù của three.js không qua tone mapping, nên bầu trời cũng vậy để đường chân trời liền màu.
      fragmentShader: "uniform vec3 top; uniform vec3 low; varying vec3 d; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-0.02, 0.55, normalize(d).y)), 1.0);\n#include <colorspace_fragment>\n}",
    }));
    this.scene.add(this.sky, this.hemi, this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog("#fff", 500, 2500);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.6;

    this.street = smooth(data.street);
    this.city = buildCity(data, this.street);
    this.scene.add(this.city.group);

    const normal = ripples();
    normal.repeat.set(110, 110);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0.1, normalMap: normal, normalScale: new THREE.Vector2(0.22, 0.22), transparent: true, opacity: 0.88 }));
    this.scene.add(this.water);

    for (const kind of Object.keys(data.flood.vehicles)) {
      const g = rescueVehicle(kind);
      this.scene.add(g);
      this.cars.push({ kind, g, s: START[kind] * this.street.length, v: 0, side: kind === "boat" ? 45 : LANE[kind], refuge: false });
    }
    const n = 44, paint = ["#e9ebec", "#c9ced1", "#3b4248", "#8d1f1c", "#27507c", "#d8d3c6"], c = new THREE.Color();
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 0.8, 1.8).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n);
    const top = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.62, 1.6).translate(-0.2, 1.45, 0), new THREE.MeshStandardMaterial({ color: "#28343c", roughness: 0.2 }), n);
    for (let i = 0; i < n; i++) body.setColorAt(i, c.set(paint[i % paint.length]));
    body.castShadow = true; body.frustumCulled = top.frustumCulled = false;
    this.scene.add(body, top);
    this.traffic = { body, top, s: Array.from({ length: n }, (_, i) => ((i * 0.618) % 1) * this.city.bridgeLine.length) };

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.54, minDistance: 5, maxDistance: 1500 });
    this.controls.listenToKeyEvents(canvas);
    this.controls.addEventListener("start", () => { this.fly = null; });

    for (const l of [...this.city.labels, ...data.landmarks.map(({ name, at: [x, y, h] }) => ({ name, at: new THREE.Vector3(x / 10, h / 10 + (name === "Nhà thờ Chính tòa" ? 38 : 6), -y / 10) }))]) {
      const el = document.createElement("button");
      el.className = "tag3d"; el.textContent = l.name; el.title = `Bay tới ${l.name}`;
      el.onclick = () => this.goto(l.at);
      box.append(el);
      this.labels.push({ el, at: l.at });
    }

    let down: [number, number] | null = null;
    canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) this.pick(e); down = null; });

    this.setNight(false);
    const [pos, target] = this.framing("overview");
    this.camera.position.copy(pos); this.controls.target.copy(target);
    this.sized = new ResizeObserver(() => this.resize());
    this.sized.observe(box);
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- Điều khiển từ giao diện ----------
  setDepth(m: number) { this.depth = m; }
  setPlaying(on: boolean) { this.playing = on; }
  setWalk(f: number) {
    this.walk = f * this.street.length;
    if (this.view !== "walk" || this.fly) return;
    const [pos, target] = this.framing("walk"); // nhảy tới chỗ mới thì nhìn thẳng theo phố
    this.camera.position.copy(pos); this.controls.target.copy(target);
  }

  setNight(on: boolean) {
    this.night = on;
    const c = on ? NIGHT : DAY, key = on ? "night" : "day", u = this.sky.material.uniforms;
    u.top.value.set(c.top); u.low.value.set(c.low);
    (this.scene.fog as THREE.Fog).color.set(c.fog);
    this.hemi.intensity = c.hemi; this.hemi.color.set(on ? "#7f95c9" : "#f3f8ff"); this.sun.intensity = c.light; this.sun.color.set(c.sun);
    if (!this.envs[key]) {
      const s = new THREE.Scene(), p = new THREE.PMREMGenerator(this.renderer), dome = this.sky.clone();
      dome.scale.setScalar(0.01); s.add(dome); this.envs[key] = p.fromScene(s); p.dispose();
    }
    this.scene.environment = this.envs[key]!.texture; this.scene.environmentIntensity = c.env;
    this.renderer.toneMappingExposure = on ? 1.15 : 0.92;
    this.city.setNight(on);
  }

  setView(v: View) {
    this.view = v;
    // Khi đi bộ, kéo chuột là quay đầu nhìn quanh tại chỗ; các góc khác là xoay quanh vật.
    const c = this.controls, look = v === "walk";
    c.enableZoom = c.enablePan = !look; c.rotateSpeed = look ? -0.45 : 1;
    c.minDistance = look ? 0.1 : 5; c.maxPolarAngle = look ? 2.4 : 1.54;
    const [toPos, toTarget] = this.framing(v);
    this.fly = { t: 0, pos: this.camera.position.clone(), target: this.controls.target.clone(), toPos, toTarget };
  }

  state(kind: string, depth = this.depth): EdgeState {
    return this.data.flood.vehicles[kind].states[this.index(depth)];
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.sized.disconnect(); this.controls.dispose();
    this.labels.forEach((l) => l.el.remove());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const k of [m.material].flat()) if (k) { for (const t of Object.values(k)) if (t instanceof THREE.Texture) t.dispose(); k.dispose(); }
    });
    Object.values(this.envs).forEach((e) => e.dispose());
    this.renderer.dispose(); this.renderer.domElement.remove();
  }

  // ---------- Bên trong ----------
  private index(d: number) { return Math.min(Math.round(d / this.data.flood.step), this.data.flood.vehicles.heavy.states.length - 1); }

  private goto(at: THREE.Vector3) {
    this.view = null; this.ev.onView(null);
    Object.assign(this.controls, { enableZoom: true, enablePan: true, rotateSpeed: 1, minDistance: 5, maxPolarAngle: 1.54 });
    const toTarget = new THREE.Vector3(at.x, at.y * 0.55, at.z), far = Math.max(95, at.y * 2);
    const toPos = toTarget.clone().add(new THREE.Vector3(far * 0.95, far * 0.42 + 10, far * 0.5));
    this.fly = { t: 0, pos: this.camera.position.clone(), target: this.controls.target.clone(), toPos, toTarget };
  }

  private park(c: { kind: string; g: THREE.Group; s: number; side: number; refuge: boolean }) {
    c.g.rotation.y = c.refuge ? this.city.bridgeLine.pose(REFUGE[c.kind], 16.4, c.g.position) : this.street.pose(c.s, c.side, c.g.position);
  }

  /** Điểm bám của góc nhìn đang chạy, kèm hướng. Trả về null nếu góc nhìn đứng yên. */
  private track(v: View | null, out: THREE.Vector3): number | null {
    if (v === "walk") { const y = this.street.pose(this.walk, 1.5, out); out.y = 2.6 + Math.max(0, this.level); return y; }
    const car = v?.startsWith("car:") && this.cars.find((c) => `car:${c.kind}` === v);
    if (!car) return null;
    out.copy(car.g.position); out.y += 1.6;
    return car.g.rotation.y;
  }

  private framing(v: View): [THREE.Vector3, THREE.Vector3] {
    const yaw = this.track(v, this.anchor);
    if (yaw === null) return [new THREE.Vector3(330, 125, 800), new THREE.Vector3(70, 0, 350)];
    this.yaw = yaw;
    const back = v === "walk" ? new THREE.Vector3(-0.5, 0, 0) : new THREE.Vector3(-14, 5, 0);
    return [this.anchor.clone().add(back.applyAxisAngle(UP, yaw)), this.anchor.clone()];
  }

  private pick(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const car = this.cars.find((c) => ray.intersectObject(c.g).length);
    if (car) { this.setView(`car:${car.kind}`); this.ev.onView(`car:${car.kind}`); return; }
    const hit = ray.intersectObjects(this.city.walls)[0];
    if (!hit) return this.ev.onPick(null);
    const [h, est, name] = this.data.buildings[this.city.ownerOf.get(hit.object as THREE.Mesh)![hit.faceIndex!]];
    this.ev.onPick({ name: name ? this.data.names[name - 1] : "", height: h / 10, estimated: est === 1 });
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.box;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h; this.camera.fov = w < h ? 66 : 50; this.camera.updateProjectionMatrix();
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.last) / 1000, 0.1);
    // Máy yếu: hạ độ phân giải, rồi tắt bóng đổ.
    this.slow = document.hidden ? 0 : this.slow * 0.97 + (now - this.last > 45 ? 0.03 : 0);
    this.last = now;
    if (this.slow > 0.85) { this.slow = 0; if (this.renderer.getPixelRatio() > 1) this.renderer.setPixelRatio(1); else if (this.sun.castShadow) this.sun.castShadow = false; }
    this.tick(dt, now / 1000);
    this.renderer.render(this.scene, this.camera);
  };

  private tick(dt: number, time: number) {
    const go = this.playing ? dt : 0;
    const want = this.depth > 0 ? this.depth : RIVER;
    this.level += (want - this.level) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(want - this.level) < 0.004) this.level = want;
    this.water.position.y = this.level;
    this.water.material.color.set(this.night ? NIGHT.water : DAY.water).lerp(new THREE.Color(this.night ? "#2b2a26" : "#a08a63"), THREE.MathUtils.clamp((this.level - RIVER) / 1.6, 0, 1) * 0.85);
    this.water.material.normalMap!.offset.set(time * 0.012, time * 0.019);

    const L = this.street.length, shown = Math.max(0, this.level);
    for (const c of this.cars) {
      const stop = c.kind !== "boat" && this.data.flood.vehicles[c.kind].states[this.index(this.depth)] === "BLOCKED";
      if (stop !== c.refuge) { // xe không qua được thì rút lên cầu, nước rút lại xuống phố
        c.refuge = stop; c.v = 0;
        if (!stop) c.s = START[c.kind] * L;
        this.park(c);
        if (this.view === `car:${c.kind}`) this.setView(this.view);
      }
      (c.g.userData.beacon as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(time * 9) > 0 ? 3 : 0.2;
      if (c.refuge) continue;
      const info = this.data.flood.vehicles[c.kind], i = this.index(shown), afloat = c.kind === "boat" && info.states[i] === "AVAILABLE";
      const top = c.kind === "boat" ? info.kmh / 3.6 : (info.kmh / 3.6) * info.speed[i];
      c.v += (top - c.v) * (1 - Math.exp(-dt * 1.5));
      c.s += c.v * go;
      if (c.s > L) c.s = 0;
      if (c.kind === "boat") c.side += THREE.MathUtils.clamp((afloat ? LANE.boat : 45) - c.side, -6 * go, 6 * go);
      c.g.rotation.y = this.street.pose(c.s, c.side, c.g.position);
      c.g.position.y = c.kind === "boat" ? this.level + Math.sin(time * 1.7) * 0.05 : 0;
      if (c.kind === "boat") c.g.rotation.z = Math.sin(time * 1.3) * 0.025;
    }
    this.traffic.body.visible = this.traffic.top.visible = shown < 0.3; // hai đầu cầu ngập thì cấm xe
    const B = this.city.bridgeLine, o = new THREE.Object3D(), t = this.traffic;
    t.s.forEach((s, i) => {
      t.s[i] = (s + go * (10 + (i % 5))) % B.length;
      const east = i % 2 === 0, lane = 7 + (i % 3) * 3.4; // chừa dải giữa cho thân rồng
      o.rotation.y = B.pose(east ? t.s[i] : B.length - t.s[i], east ? lane : -lane, o.position) + (east ? 0 : Math.PI);
      o.updateMatrix(); t.body.setMatrixAt(i, o.matrix); t.top.setMatrixAt(i, o.matrix);
    });
    t.body.instanceMatrix.needsUpdate = t.top.instanceMatrix.needsUpdate = true;

    if (this.view === "walk") {
      this.walk += WALK_MPS * go;
      if (this.walk >= L) this.walk = 0;
      if (time - this.shown > 0.12) { this.shown = time; this.ev.onWalk(this.walk / L); }
    }
    this.moveCamera(dt);
    this.placeLabels();
  }

  private moveCamera(dt: number) {
    const cam = this.camera.position, target = this.controls.target, next = new THREE.Vector3(), yaw = this.track(this.view, next);
    if (yaw !== null) {
      const turn = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), jump = next.distanceTo(this.anchor) > 60 && !this.fly;
      const carry = (p: THREE.Vector3) => p.sub(this.anchor).applyAxisAngle(UP, turn).add(next);
      if (this.fly) { carry(this.fly.toPos); carry(this.fly.toTarget); } else { carry(cam); carry(target); }
      if (jump) this.controls.update();
      this.anchor.copy(next); this.yaw = yaw;
    }
    if (this.fly) {
      const f = this.fly;
      f.t = Math.min(1, f.t + dt / 1.8);
      const k = f.t * f.t * (3 - 2 * f.t);
      cam.lerpVectors(f.pos, f.toPos, k); cam.y += Math.sin(Math.PI * k) * Math.min(60, f.pos.distanceTo(f.toPos) * 0.12);
      target.lerpVectors(f.target, f.toTarget, k);
      if (f.t === 1) this.fly = null;
    }
    this.controls.update();
    cam.y = Math.max(cam.y, Math.max(0, this.level) + 1);
    this.sky.position.copy(cam);

    const r = THREE.MathUtils.clamp(cam.distanceTo(target) * 0.9, 110, 620), s = this.sun.shadow.camera, grid = r / 40;
    const cx = Math.round(target.x / grid) * grid, cz = Math.round(target.z / grid) * grid;
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(cx + 420, 620, cz + 330); // nắng buổi sáng từ phía biển
    if (Math.abs(s.right - r) > 1) { s.left = s.bottom = -r; s.right = s.top = r; s.near = 50; s.far = 1700; s.updateProjectionMatrix(); }
  }

  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.box, p = new THREE.Vector3(), used: [number, number][] = [];
    const near = this.view === "walk" || !!this.view?.startsWith("car:");
    for (const l of this.labels) {
      const d = l.at.distanceTo(this.camera.position);
      p.copy(l.at).project(this.camera);
      const x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h;
      const on = p.z < 1 && x > 40 && x < w - 40 && y > 24 && y < h - 20 && d < (near ? 420 : 1500) && !used.some(([a, b]) => Math.abs(a - x) < 110 && Math.abs(b - y) < 28);
      l.el.style.visibility = on ? "visible" : "hidden";
      if (on) { used.push([x, y]); l.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    }
  }
}
