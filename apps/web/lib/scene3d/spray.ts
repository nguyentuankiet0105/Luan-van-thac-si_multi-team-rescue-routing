import * as THREE from "three";
import type { ScanField } from "./scan";
import { rng } from "./textures";

const MAX = 1400, AIR = 420, BOX = 70;
/** Nước văng theo xe ở chỗ ngập, kèm sương; quanh camera có bụi trong nắng và lá rơi. Chuyển động tính trong shader. */
export class Spray {
  readonly group = new THREE.Group();
  private next = 0; private was: (THREE.Vector3 | null)[] = []; private debt: number[] = [];
  private pos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); private vel = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); private born = new THREE.InstancedBufferAttribute(new Float32Array(MAX).fill(-99), 1);
  private drops: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private air: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  constructor(field: ScanField) {
    const quad = () => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position); return g; };
    const g = quad(); for (const a of [this.pos, this.vel, this.born]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute("at", this.pos); g.setAttribute("vel", this.vel); g.setAttribute("born", this.born); g.instanceCount = MAX;
    const look = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    this.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...look, uniforms: { t: { value: 0 }, lit: { value: new THREE.Color() } },
      // vel.w dưới 1 là giọt nước kéo dài theo hướng bay, từ 1 trở lên là đám sương.
      vertexShader: /* glsl */ `attribute vec3 at; attribute vec4 vel; attribute float born; uniform float t; varying vec2 q; varying float a; varying float mist;
        void main(){ float age = t - born, life = vel.w < 1. ? .45 + vel.w * .5 : 1.5; mist = step(1., vel.w); q = position.xy * 2.; a = age < 0. || age > life ? 0. : 1. - age / life;
          vec3 v = vel.xyz - vec3(0., mist > 0. ? .4 : 9.8, 0.) * age; vec3 p = at + vel.xyz * age * (mist > 0. ? exp(-age) : 1.) - vec3(0., mist > 0. ? .2 : 4.9, 0.) * age * age;
          vec4 c = viewMatrix * vec4(p, 1.); vec2 d = (viewMatrix * vec4(v, 0.)).xy; float l = length(d); d = l > .01 ? d / l : vec2(1., 0.);
          float w = mist > 0. ? .7 + age * 1.5 : max(.03, -c.z * .0026), len = mist > 0. ? w : w * 1.6 + min(l * .035, .32); // ở xa vẫn phải thấy được c.xy += d * position.x * len + vec2(-d.y, d.x) * position.y * w;
          gl_Position = a <= 0. ? vec4(0., 0., 9., 1.) : projectionMatrix * c; }`,
      fragmentShader: /* glsl */ `uniform vec3 lit; varying vec2 q; varying float a; varying float mist; void main(){ float k = max(0., 1. - dot(q, q)); gl_FragColor = vec4(lit, k * a * (mist > 0. ? .16 : .75));
        #include <colorspace_fragment>
      }` }));
    const s = quad(), R = rng(8); s.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: AIR * 4 }, R), 4)); s.instanceCount = AIR;
    this.air = new THREE.Mesh(s, new THREE.ShaderMaterial({ ...look, uniforms: { t: { value: 0 }, lit: { value: new THREE.Color() }, uSun: field.uniforms.uSun },
      vertexShader: /* glsl */ `attribute vec4 seed; uniform float t; uniform vec3 uSun; varying vec2 q; varying vec4 c; uniform vec3 lit;
        void main(){ bool leaf = seed.w < .14; vec3 drift = leaf ? vec3(.7 + seed.x, -.9 - seed.y * .5, .4) : vec3(.35, -.05 - seed.y * .1, .2);
          vec3 p = seed.xyz * ${BOX}. + drift * t; if (leaf) p += vec3(sin(t * 1.3 + seed.x * 40.), 0., cos(t * 1.1 + seed.z * 40.)) * .8;
          p = mod(p - cameraPosition + ${BOX / 2}., ${BOX}.) + cameraPosition - ${BOX / 2}.; vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z, r = t * (1. + seed.x * 2.) + seed.z * 20.;
          vec2 o = leaf ? mat2(cos(r), sin(r), -sin(r), cos(r)) * (position.xy * vec2(.17, .085 * abs(sin(r * 1.7)) + .015)) : position.xy * .028; v.xy += o; q = position.xy * 2.;
          float seen = smoothstep(1.2, 4., d) * (1. - smoothstep(${BOX * 0.3}., ${BOX * 0.5}., d)), sun = pow(max(dot(normalize(p - cameraPosition), uSun), 0.), 2.);
          c = leaf ? vec4(mix(vec3(.3, .33, .07), vec3(.5, .33, .07), seed.y) * (.3 + lit), seen) : vec4(vec3(1., .9, .7) * lit, seen * (.1 + .6 * sun)); gl_Position = p.y < .2 ? vec4(0., 0., 9., 1.) : projectionMatrix * v; }`,
      fragmentShader: /* glsl */ `varying vec2 q; varying vec4 c; void main(){ float k = 1. - dot(q, q); if (k < 0.) discard; gl_FragColor = vec4(c.rgb, c.a * min(1., k * 2.));
        #include <colorspace_fragment>
      }` }));
    this.drops.frustumCulled = this.air.frustumCulled = false; this.drops.renderOrder = 3; this.group.add(this.drops, this.air);
  }
  private put(x: number, y: number, z: number, vx: number, vy: number, vz: number, kind: number, t: number) { const i = this.next; this.pos.setXYZ(i, x, y, z); this.vel.setXYZW(i, vx, vy, vz, kind); this.born.setX(i, t); this.next = (i + 1) % MAX; }
  /** `cars`: vị trí các xe trong khung này; `water`: độ sâu ngập tại một điểm. */
  update(dt: number, t: number, cars: { at: THREE.Vector3; on: boolean }[], water: (x: number, z: number) => number, cam: THREE.Vector3) {
    for (const m of [this.drops, this.air]) m.material.uniforms.t.value = t; this.air.visible = cam.y < 60; if (dt <= 0) return;
    const first = this.next; let put = 0;
    cars.forEach((c, k) => {
      const was = this.was[k]; this.was[k] = c.on ? c.at.clone() : null; if (!was || !c.on) return;
      const dx = c.at.x - was.x, dz = c.at.z - was.z, gone = Math.hypot(dx, dz), v = gone / dt; if (v < 0.5 || gone > 12 || cam.distanceTo(c.at) > 170) return;
      const deep = water(c.at.x, c.at.z); if (deep < 0.03) return;
      const ux = dx / gone, uz = dz / gone, go = Math.min(v, 14), n = (this.debt[k] = Math.min(60, (this.debt[k] ?? 0) + dt * (90 + 420 * Math.min(1, deep / 0.5)) * Math.min(1, v / 6)));
      for (let i = Math.floor(n); i > 0; i--) { // bốn bánh, nước tạt ra hai bên và hất về phía sau
        const side = Math.random() < 0.5 ? 1 : -1, along = Math.random() < 0.5 ? 1.7 : -1.8, x = c.at.x + ux * along - uz * side * 1, z = c.at.z + uz * along + ux * side * 1, out = (0.8 + Math.random() * 1.8) * side * (0.4 + go * 0.09), mist = Math.random() < 0.06;
        this.put(x + (Math.random() - 0.5) * 0.4, deep + 0.05, z + (Math.random() - 0.5) * 0.4, -uz * out + ux * go * 0.12 * (Math.random() - 0.6), mist ? 0.9 : 1.2 + Math.random() * (1 + go * 0.17), ux * out + uz * go * 0.12 * (Math.random() - 0.6), mist ? 1 : Math.random() * 0.99, t); put++;
      }
      this.debt[k] = n % 1;
    });
    if (!put) return; for (const a of [this.pos, this.vel, this.born]) { a.clearUpdateRanges(); if (this.next > first) a.addUpdateRange(first * a.itemSize, (this.next - first) * a.itemSize); a.needsUpdate = true; }
  }
  light(c: THREE.Color, k: number) { this.drops.material.uniforms.lit.value.copy(c).lerp(new THREE.Color("#dfeaf0"), 0.5).multiplyScalar(0.25 + 0.75 * k); this.air.material.uniforms.lit.value.copy(c).multiplyScalar(k); }
}
