import * as THREE from "three";
import type { FxSet } from "./fx";

/**
 * Hậu kỳ: vẽ cảnh vào ảnh riêng, thêm nhòe tốc độ và chỉnh màu.
 * Cảnh được vẽ với đúng tone mapping và mã màu như khi vẽ thẳng ra màn hình, nên tắt hết thì hình không đổi.
 */
const VERT = "varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const COMMON = /* glsl */ `
varying vec2 uv0; uniform sampler2D depth; uniform mat4 inv; uniform mat4 prev; uniform vec4 still; uniform vec2 px;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); } vec3 enc(vec3 c){ return pow(max(c, 0.), vec3(1. / 2.2)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 world(vec2 uv){ vec4 p = inv * vec4(vec3(uv, texture2D(depth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
vec2 before(vec2 uv, vec3 at){ // vị trí của điểm này ở khung trước; vật đang được theo thì coi như đứng yên trên màn hình
  if (still.w > 0. && distance(at, still.xyz) < still.w) return uv;
  vec4 p = prev * vec4(at, 1.); return p.w <= 0. ? uv : p.xy / p.w * .5 + .5; }
`;
const GLOW = /* glsl */ `varying vec2 uv0; uniform sampler2D view; uniform vec2 step1; uniform float cut;
void main(){ vec3 s = vec3(0.); for (int i = -4; i <= 4; i++) { vec3 c = pow(texture2D(view, uv0 + step1 * float(i) * 1.5).rgb, vec3(cut > 0. ? 2.2 : 1.)); if (cut > 0.) c *= smoothstep(cut, 1.3, max(c.r, max(c.g, c.b))); s += c * exp(-float(i * i) * .13); } gl_FragColor = vec4(s / 4.86, 1.); }`;
const LAST = /* glsl */ `${COMMON}
uniform sampler2D view; uniform sampler2D glow; uniform float grade; uniform float blur; uniform float dark;
void main(){
  vec3 c = texture2D(view, uv0).rgb;
  if (blur > 0.) { vec3 at = world(uv0); vec2 v = (uv0 - before(uv0, at)) * blur * smoothstep(.18, .5, length(uv0 - .5)); float l = length(v); v *= min(1., .009 / max(l, 1e-5)); // giữa khung luôn nét
    if (l > px.x) { float r = ign(gl_FragCoord.xy) - .5, w = 1.; for (int i = 0; i < 7; i++) { vec2 q = uv0 + v * ((float(i) + r) / 6. - .5); float ok = still.w > 0. && distance(world(q), still.xyz) < still.w ? 0. : 1.; c += texture2D(view, q).rgb * ok; w += ok; } c /= w; } }
  if (grade > 0.) {
    vec3 k = lin(c) + texture2D(glow, uv0).rgb * mix(.16, .5, dark); float y = dot(k, vec3(.2126, .7152, .0722));
    k *= mix(mix(vec3(.93, 1., 1.07), vec3(1.), dark), vec3(1.03, 1., .965), smoothstep(.04, .55, y)); k = mix(vec3(y), k, 1.07); k = mix(k, k * k * (3. - 2. * k), .12 * step(y, 1.));
    vec2 q = uv0 - .5; k *= 1. - dot(q, q) * .3; c = enc(k) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014;
  }
  gl_FragColor = vec4(c, 1.);
}`;

const flat = (depthBuffer: boolean, type: THREE.TextureDataType = THREE.UnsignedByteType) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer, type });

export interface Look { fx: FxSet; dark: number; /** vật camera đang bám theo và bán kính của nó */ still: THREE.Vector4; /** cắt cảnh hoặc đổi góc đột ngột */ cut: boolean }
export class Post {
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private view: THREE.WebGLRenderTarget | null = null; private glow = [flat(false, THREE.HalfFloatType), flat(false, THREE.HalfFloatType)];
  private common = { depth: { value: null as THREE.Texture | null }, inv: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, still: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() } };
  private m; private size = new THREE.Vector2(); private fresh = true; private last = new THREE.Matrix4(); private turn = new THREE.Quaternion(); private pull = 0;
  constructor(private r: THREE.WebGLRenderer) {
    const make = (fragmentShader: string, u: Record<string, THREE.IUniform>, own = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: own ? u : { ...this.common, ...u }, depthTest: false, depthWrite: false, toneMapped: false });
    const v = () => ({ value: null as THREE.Texture | null }), v2 = () => ({ value: new THREE.Vector2() });
    this.m = {
      glow: make(GLOW, { view: v(), step1: v2(), cut: { value: 0 } }, true),
      last: make(LAST, { view: v(), glow: v(), grade: { value: 0 }, blur: { value: 0 }, dark: { value: 0 } }),
    };
    this.quad.frustumCulled = false; this.scene.add(this.quad); this.scene.matrixWorldAutoUpdate = false;
  }
  static needed(f: FxSet) { return f.grade || f.blur; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** Vẽ cảnh ra màn hình, cỡ w × h điểm CSS. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, w: number, h: number, o: Look) {
    const { r, m, common: c } = this, f = o.fx, ratio = r.getPixelRatio(), W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio));
    if (!this.view) { this.view = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
      // Để three.js áp tone mapping và mã hóa sRGB ngay trong vật liệu, y như khi vẽ ra màn hình; RGBA8 để GPU không mã hóa thêm lần nữa.
      Object.assign(this.view, { isXRRenderTarget: true }); this.view.texture.colorSpace = THREE.SRGBColorSpace; this.view.texture.internalFormat = "RGBA8"; }
    const view = this.view; if (this.size.x !== W || this.size.y !== H) { this.size.set(W, H); view.setSize(W, H); this.glow.forEach((t) => t.setSize(Math.max(1, W >> 2), Math.max(1, H >> 2))); this.fresh = true; }
    if (o.cut) this.fresh = true;
    camera.updateMatrixWorld(); const now = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    r.setRenderTarget(view); r.clear(); r.render(scene, camera);
    c.depth.value = view.depthTexture; c.inv.value.copy(now).invert(); c.prev.value.copy(this.fresh ? now : this.last); c.still.value.copy(o.still); c.px.value.set(1 / W, 1 / H);
    // Camera càng xoay nhanh thì càng bớt nhòe: cả khung hình trôi ngang mà còn nhòe thì gây chóng mặt. Lúc bật lại thì tăng dần.
    const spin = this.turn.angleTo(camera.quaternion), want = f.blur && !this.fresh ? Math.max(0, 1 - spin / 0.012) : 0; this.pull = want < this.pull ? want : this.pull + (want - this.pull) * 0.06; this.turn.copy(camera.quaternion);
    const image = view.texture;
    if (f.grade) { const u = m.glow.uniforms, [x, y] = this.glow; u.view.value = image; u.step1.value.set(1 / x.width, 0); u.cut.value = 0.72; this.pass(m.glow, x); u.view.value = x.texture; u.step1.value.set(0, 1 / x.height); u.cut.value = 0; this.pass(m.glow, y); }
    const u = m.last.uniforms; u.view.value = image; u.glow.value = this.glow[1].texture; u.grade.value = +f.grade; u.blur.value = 0.35 * this.pull; u.dark.value = o.dark;
    r.setRenderTarget(null); r.setViewport(0, 0, w, h); this.pass(m.last, null); this.last.copy(now); this.fresh = false;
  }
  dispose() { this.view?.depthTexture?.dispose(); [this.view, ...this.glow].forEach((t) => t?.dispose()); Object.values(this.m).forEach((x) => x.dispose()); this.quad.geometry.dispose(); }
}
