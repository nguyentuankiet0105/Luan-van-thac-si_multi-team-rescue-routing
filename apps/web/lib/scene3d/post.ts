import * as THREE from "three";
import type { FxSet } from "./fx";

/**
 * Hậu kỳ: vẽ cảnh vào ảnh riêng, thêm tối ở khe, luồng nắng, gộp khung hình, nhòe tốc độ và chỉnh màu.
 * Cảnh được vẽ với đúng tone mapping và mã màu như khi vẽ thẳng ra màn hình, nên tắt hết thì hình không đổi.
 */
const VERT = "varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const COMMON = /* glsl */ `
varying vec2 uv0; uniform sampler2D depth; uniform mat4 inv; uniform mat4 prev; uniform vec3 eye; uniform vec4 still; uniform vec2 px; uniform float seed;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); } vec3 enc(vec3 c){ return pow(max(c, 0.), vec3(1. / 2.2)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p + seed * 5.588238, vec2(.06711056, .00583715)))); }
vec3 world(vec2 uv){ vec4 p = inv * vec4(vec3(uv, texture2D(depth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
vec2 before(vec2 uv, vec3 at){ // vị trí của điểm này ở khung trước; vật đang được theo thì coi như đứng yên trên màn hình
  if (still.w > 0. && distance(at, still.xyz) < still.w) return uv;
  vec4 p = prev * vec4(at, 1.); return p.w <= 0. ? uv : p.xy / p.w * .5 + .5; }
`;
// Nửa độ phân giải: kênh đỏ là độ tối ở khe, kênh lục là luồng nắng.
const HALF = /* glsl */ `${COMMON}
uniform sampler2DShadow shade; uniform mat4 sunM; uniform vec3 sun; uniform vec2 on; uniform float focal;
void main(){
  float z = texture2D(depth, uv0).r; vec3 at = world(uv0), to = at - eye; float far = length(to), ao = 1., ray = 0., r = ign(gl_FragCoord.xy);
  if (on.x > 0. && z < 1. && far < 220.) {
    vec3 a = world(uv0 + vec2(px.x, 0.)) - at, b = at - world(uv0 - vec2(px.x, 0.)), c = world(uv0 + vec2(0., px.y)) - at, d = at - world(uv0 - vec2(0., px.y));
    vec3 n = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); if (dot(n, to) > 0.) n = -n;
    float wide = 1.7, size = clamp(focal * wide / far, .004, .16), sum = 0.;
    for (int i = 0; i < 9; i++) { float k = (float(i) + r) / 9., t = float(i) * 2.3999 + r * 6.283; vec2 q = uv0 + vec2(cos(t), sin(t) * px.y / px.x) * size * sqrt(k);
      vec3 v = world(q) - at; float l = length(v) + 1e-4; sum += max(0., dot(n, v) / l - .09) * smoothstep(wide * 1.8, wide * .5, l); }
    ao = mix(1. - min(.75, sum / 9. * 1.5), 1., smoothstep(90., 220., far));
  }
  if (on.y > 0.) {
    float reach = min(far, 190.); vec3 dir = to / far;
    for (int i = 0; i < 14; i++) { float s = reach * (float(i) + r) / 14.; vec3 p = eye + dir * s; vec4 q = sunM * vec4(p, 1.); q.xyz /= q.w;
      if (all(greaterThan(q.xyz, vec3(0.))) && all(lessThan(q.xyz, vec3(1.)))) ray += texture(shade, vec3(q.xy, q.z - .002)) * exp(-max(p.y, 0.) * .03); }
    float c = max(dot(dir, sun), 0.); ray = ray / 14. * (reach / 190.) * (.05 + .55 * pow(c, 5.));
  }
  gl_FragColor = vec4(ao, ray, 0., 1.);
}`;
const MIX = /* glsl */ `${COMMON}
uniform sampler2D view; uniform sampler2D extra; uniform sampler2D past; uniform vec2 halfPx; uniform vec2 jit; uniform vec3 tint; uniform vec2 on; uniform float keep;
vec3 get(vec2 uv){ return texture2D(view, uv).rgb; }
void main(){
  vec2 at = uv0 + jit; vec3 c = get(at); float z = texture2D(depth, uv0).r;
  if (keep > 0.) {
    vec3 m = c, q = c * c; for (int i = 0; i < 8; i++) { vec2 o = i < 4 ? vec2(i < 2 ? float(i) * 2. - 1. : 0., i < 2 ? 0. : float(i) * 2. - 5.) : vec2(i < 6 ? -1. : 1., (i == 4 || i == 6) ? -1. : 1.); vec3 s = get(at + o * px); m += s; q += s * s; }
    m /= 9.; vec3 dev = sqrt(max(q / 9. - m * m, 0.)) * 1.3 + .004; vec2 was = before(uv0, world(uv0));
    if (was.x > 0. && was.y > 0. && was.x < 1. && was.y < 1.) { vec3 old = clamp(texture2D(past, was).rgb, m - dev, m + dev); float go = length((was - uv0) / px); c = mix(c, old, keep * mix(1., .8, clamp(go / 12., 0., 1.))); }
  }
  gl_FragColor = vec4(c, 1.);
}`;
/** Ghép độ tối ở khe và luồng nắng vào ảnh, trước khi gộp khung. */
const LAY = /* glsl */ `${COMMON}
uniform sampler2D view; uniform sampler2D extra; uniform vec2 halfPx; uniform vec3 tint;
void main(){
  vec3 c = lin(texture2D(view, uv0).rgb); float d = length(world(uv0) - eye), w = 0.; vec2 e = vec2(0.);
  for (int i = 0; i < 9; i++) { vec2 q = uv0 + (vec2(float(i % 3), float(i / 3)) - 1.) * halfPx * 1.3; float k = 1. / (.02 + abs(length(world(q) - eye) - d) / d); e += texture2D(extra, q).rg * k; w += k; }
  e /= w; gl_FragColor = vec4(enc(c * mix(e.r, 1., clamp(dot(c, vec3(.25)), 0., .4)) + tint * e.g * (1. - c * .7)), 1.);
}`;
const GLOW = /* glsl */ `varying vec2 uv0; uniform sampler2D view; uniform vec2 step1; uniform float cut;
void main(){ vec3 s = vec3(0.); for (int i = -4; i <= 4; i++) { vec3 c = pow(texture2D(view, uv0 + step1 * float(i) * 1.5).rgb, vec3(cut > 0. ? 2.2 : 1.)); if (cut > 0.) c *= smoothstep(cut, 1.3, max(c.r, max(c.g, c.b))); s += c * exp(-float(i * i) * .13); } gl_FragColor = vec4(s / 4.86, 1.); }`;
const LAST = /* glsl */ `${COMMON}
uniform sampler2D view; uniform sampler2D glow; uniform float grade; uniform float blur; uniform float dark;
void main(){
  vec3 c = texture2D(view, uv0).rgb;
  if (blur > 0.) { vec3 at = world(uv0); vec2 v = (uv0 - before(uv0, at)) * blur; float l = length(v); v *= min(1., .035 / max(l, 1e-5));
    if (l > px.x) { float r = ign(gl_FragCoord.xy) - .5, w = 1.; for (int i = 0; i < 7; i++) { vec2 q = uv0 + v * ((float(i) + r) / 6. - .5); float ok = still.w > 0. && distance(world(q), still.xyz) < still.w ? 0. : 1.; c += texture2D(view, q).rgb * ok; w += ok; } c /= w; } }
  if (grade > 0.) {
    vec3 k = lin(c) + texture2D(glow, uv0).rgb * mix(.16, .5, dark); float y = dot(k, vec3(.2126, .7152, .0722));
    k *= mix(mix(vec3(.93, 1., 1.07), vec3(1.), dark), vec3(1.03, 1., .965), smoothstep(.04, .55, y)); k = mix(vec3(y), k, 1.07); k = mix(k, k * k * (3. - 2. * k), .12 * step(y, 1.));
    vec2 q = uv0 - .5; k *= 1. - dot(q, q) * .3; c = enc(k) + (fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014;
  }
  gl_FragColor = vec4(c, 1.);
}`;

const SHIFT = Array.from({ length: 8 }, (_, i) => { const h = (n: number, b: number) => { let f = 1, r = 0; for (; n; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; }; return [h(i + 1, 2) - 0.5, h(i + 1, 3) - 0.5]; });
const flat = (depthBuffer: boolean, type: THREE.TextureDataType = THREE.UnsignedByteType) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer, type });

export interface Look { fx: FxSet; sun: THREE.DirectionalLight; ray: THREE.Vector3; tint: THREE.Color; dark: number; /** vật camera đang bám theo và bán kính của nó */ still: THREE.Vector4; /** cắt cảnh hoặc đổi góc đột ngột */ cut: boolean }
export class Post {
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private view: THREE.WebGLRenderTarget | null = null; private half = flat(false); private lay = flat(false); private past = [flat(false, THREE.HalfFloatType), flat(false, THREE.HalfFloatType)]; /* gộp nhiều khung mà chỉ 8 bit thì sai số dồn lại thành loang màu */ private glow = [flat(false, THREE.HalfFloatType), flat(false, THREE.HalfFloatType)];
  private common = { depth: { value: null as THREE.Texture | null }, inv: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, still: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, seed: { value: 0 } };
  private m; private size = new THREE.Vector2(); private frame = 0; private fresh = true; private last = new THREE.Matrix4();
  constructor(private r: THREE.WebGLRenderer) {
    const make = (fragmentShader: string, u: Record<string, THREE.IUniform>, own = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: own ? u : { ...this.common, ...u }, depthTest: false, depthWrite: false, toneMapped: false });
    const v = () => ({ value: null as THREE.Texture | null }), v2 = () => ({ value: new THREE.Vector2() });
    this.m = {
      half: make(HALF, { shade: v(), sunM: { value: new THREE.Matrix4() }, sun: { value: new THREE.Vector3() }, on: v2(), focal: { value: 1 } }),
      lay: make(LAY, { view: v(), extra: v(), halfPx: v2(), tint: { value: new THREE.Color() } }),
      mix: make(MIX, { view: v(), past: v(), jit: v2(), keep: { value: 0 } }),
      glow: make(GLOW, { view: v(), step1: v2(), cut: { value: 0 } }, true),
      last: make(LAST, { view: v(), glow: v(), grade: { value: 0 }, blur: { value: 0 }, dark: { value: 0 } }),
    };
    this.quad.frustumCulled = false; this.scene.add(this.quad); this.scene.matrixWorldAutoUpdate = false;
  }
  static needed(f: FxSet) { return f.grade || f.sharp || f.ao || f.rays || f.blur; }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** Vẽ cảnh ra màn hình, cỡ w × h điểm CSS. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, w: number, h: number, o: Look) {
    const { r, m, common: c } = this, f = o.fx, ratio = r.getPixelRatio(), W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio)), k = f.sharp ? 0.77 : 1, iw = Math.round(W * k), ih = Math.round(H * k), samples = f.sharp ? 0 : 4;
    if (this.view?.samples !== samples) { this.view?.depthTexture?.dispose(); this.view?.dispose(); this.view = new THREE.WebGLRenderTarget(iw, ih, { samples, depthTexture: new THREE.DepthTexture(iw, ih, THREE.UnsignedIntType) });
      // Để three.js áp tone mapping và mã hóa sRGB ngay trong vật liệu, y như khi vẽ ra màn hình; RGBA8 để GPU không mã hóa thêm lần nữa.
      Object.assign(this.view, { isXRRenderTarget: true }); this.view.texture.colorSpace = THREE.SRGBColorSpace; this.view.texture.internalFormat = "RGBA8"; this.fresh = true; }
    const view = this.view!; if (this.size.x !== W || this.size.y !== H || view.width !== iw) { this.size.set(W, H); view.setSize(iw, ih); this.half.setSize(iw >> 1, ih >> 1); this.lay.setSize(iw, ih); this.past.forEach((t) => t.setSize(W, H)); this.glow.forEach((t) => t.setSize(W >> 2, H >> 2)); this.fresh = true; }
    if (o.cut) this.fresh = true;
    this.frame++; const [jx, jy] = f.sharp ? SHIFT[this.frame % 8] : [0, 0], p = camera.projectionMatrix.elements, [a, b] = [p[8], p[9]];
    camera.updateMatrixWorld(); const now = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    p[8] += (2 * jx) / iw; p[9] += (2 * jy) / ih; r.setRenderTarget(view); r.clear(); r.render(scene, camera); p[8] = a; p[9] = b;
    c.depth.value = view.depthTexture; c.inv.value.copy(now).invert(); c.prev.value.copy(this.fresh ? now : this.last); c.eye.value.setFromMatrixPosition(camera.matrixWorld); c.still.value.copy(o.still); c.px.value.set(1 / iw, 1 / ih); c.seed.value = f.sharp ? this.frame % 64 : 0;
    let image: THREE.Texture = view.texture; const map = o.sun.shadow.map?.depthTexture ?? null, rays = f.rays && !!map && o.tint.r > 0;
    if (f.ao || rays) {
      const u = m.half.uniforms; u.on.value.set(+f.ao, +rays); u.shade.value = map; u.sunM.value.copy(o.sun.shadow.matrix); u.sun.value.copy(o.ray); u.focal.value = p[0] / 2; this.pass(m.half, this.half);
      const q = m.lay.uniforms; q.view.value = image; q.extra.value = this.half.texture; q.halfPx.value.set(1 / this.half.width, 1 / this.half.height); q.tint.value.copy(o.tint); this.pass(m.lay, this.lay); image = this.lay.texture;
    }
    if (f.sharp) { const u = m.mix.uniforms; u.view.value = image; u.past.value = this.past[1].texture; u.jit.value.set(-jx / iw, -jy / ih); u.keep.value = this.fresh ? 0 : 0.9; this.pass(m.mix, this.past[0]); this.past.reverse(); image = this.past[1].texture; }
    if (f.grade) { const u = m.glow.uniforms, [x, y] = this.glow; u.view.value = image; u.step1.value.set(1 / x.width, 0); u.cut.value = 0.72; this.pass(m.glow, x); u.view.value = x.texture; u.step1.value.set(0, 1 / x.height); u.cut.value = 0; this.pass(m.glow, y); }
    const u = m.last.uniforms; u.view.value = image; u.glow.value = this.glow[1].texture; u.grade.value = +f.grade; u.blur.value = f.blur && !this.fresh ? 0.8 : 0; u.dark.value = o.dark;
    r.setRenderTarget(null); r.setViewport(0, 0, w, h); this.pass(m.last, null); this.last.copy(now); this.fresh = false;
  }
  dispose() { this.view?.depthTexture?.dispose(); [this.view, this.half, this.lay, ...this.past, ...this.glow].forEach((t) => t?.dispose()); Object.values(this.m).forEach((x) => x.dispose()); this.quad.geometry.dispose(); }
}

// Bóng mềm dần: so độ sâu ở vài mức để ước khoảng cách tới vật che, rồi mở rộng vùng lấy mẫu theo khoảng cách đó.
// `shadowRadius` trên 2 là số điểm bóng đổ bị nhòe cho mỗi mét cách vật che, nhân 100; còn lại thì như mặc định của three.js.
// Phần lẻ của `shadowIntensity` xoay mẫu theo từng khung, để lúc gộp khung hình hết hạt.
export const SUN_SPAN = 1650;
const SPOT = /vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;\s*vec2 radius = shadowRadius \* texelSize;/, CHUNK = THREE.ShaderChunk.shadowmap_pars_fragment;
const SOFTLY = /* glsl */ `if ( shadowRadius > 2.0 ) { // softly
					float per = ( shadowRadius - 2.0 ) / 100.0, turn = ( interleavedGradientNoise( gl_FragCoord.xy ) + fract( shadowIntensity ) ) * PI2; vec2 texel = 1.0 / shadowMapSize; vec4 hit = vec4( 0.0 );
					for ( int i = 0; i < 3; i ++ ) { vec2 q = shadowCoord.xy + vogelDiskSample( i, 3, turn ) * texel * clamp( per * 14.0, 1.0, 14.0 );
						hit += 1.0 - vec4( texture( shadowMap, vec3( q, shadowCoord.z - 0.0002 ) ), texture( shadowMap, vec3( q, shadowCoord.z - 3.0 / ${SUN_SPAN}.0 ) ), texture( shadowMap, vec3( q, shadowCoord.z - 9.0 / ${SUN_SPAN}.0 ) ), texture( shadowMap, vec3( q, shadowCoord.z - 22.0 / ${SUN_SPAN}.0 ) ) ); }
					if ( hit.x == 0.0 ) return 1.0;
					float away = ( hit.y * 3.0 + hit.z * 6.0 + hit.w * 16.0 ) / hit.x, sum = 0.0; vec2 wide = texel * clamp( away * per, 0.9, 14.0 );
					for ( int i = 0; i < 8; i ++ ) sum += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 8, turn ) * wide, shadowCoord.z ) );
					return sum / 8.0;
				}
				`;
if (!CHUNK.includes("softly")) THREE.ShaderChunk.shadowmap_pars_fragment = CHUNK.replace(SPOT, (was) => SOFTLY + was);
/** Bản three.js khác có thể đổi đoạn mã này; khi đó thì giữ bóng mặc định. */
export const SOFT = THREE.ShaderChunk.shadowmap_pars_fragment.includes("softly");
