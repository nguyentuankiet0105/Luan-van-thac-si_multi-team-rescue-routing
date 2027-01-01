import * as THREE from "three";

/** Vẽ cảnh lần hai từ camera lật qua mặt nước, để mặt ngập soi bóng nhà cửa (cách làm như Reflector của three.js). */
export class Mirror {
  readonly target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); private cam = new THREE.PerspectiveCamera(); private m = new THREE.Matrix4();
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, from: THREE.PerspectiveCamera, y: number, w: number, h: number, out: THREE.Matrix4) {
    const c = this.cam, e = from.position, dir = from.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(from.quaternion);
    this.target.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); c.position.set(e.x, 2 * y - e.y, e.z); c.up.set(up.x, -up.y, up.z); c.lookAt(c.position.x + dir.x, c.position.y - dir.y, c.position.z + dir.z);
    c.near = from.near; c.far = 420; c.updateMatrixWorld(); c.projectionMatrix.copy(new THREE.Matrix4().makePerspective(-1, 1, 1, -1, c.near, c.far)); const p = c.projectionMatrix.elements, f = from.projectionMatrix.elements; p[0] = f[0]; p[5] = f[5]; p[8] = f[8]; p[9] = f[9];
    out.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    // Mặt cắt gần trùng mặt nước, để không vẽ những gì nằm dưới nước
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y + 0.02).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), q = new THREE.Vector4((Math.sign(k.x) + p[8]) / p[0], (Math.sign(k.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    k.multiplyScalar(2 / k.dot(q)); p[2] = k.x; p[6] = k.y; p[10] = k.z + 1; p[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    r.setRenderTarget(this.target); r.clear(); r.render(scene, c); r.setRenderTarget(null);
  }
  dispose() { this.target.dispose(); }
}
