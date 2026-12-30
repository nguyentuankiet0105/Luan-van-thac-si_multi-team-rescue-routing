import type { AreaFile } from "./types";

/* Địa bàn lưu ngay trong trình duyệt (IndexedDB). Muốn dùng ở máy khác thì lưu thành file rồi mở lại. */
export interface Head { id: string; name: string; saved: number; buildings: number; people: number; photos: number }
const head = (a: AreaFile): Head => ({ id: a.id, name: a.name, saved: a.saved, buildings: a.scene.meta.buildings, people: a.run.sites.reduce((n, s) => n + s.people, 0), photos: a.uav?.images?.length ?? 0 });

const open = () => new Promise<IDBDatabase>((ok, fail) => {
  const r = indexedDB.open("rescue-areas", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("areas", { keyPath: "id" }); r.result.createObjectStore("heads", { keyPath: "id" }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
});
async function run<T>(mode: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((ok, fail) => { const t = db.transaction(["areas", "heads"], mode), r = f(t); t.oncomplete = () => ok(r?.result as T); t.onerror = t.onabort = () => fail(t.error); }); } finally { db.close(); }
}
export const listAreas = () => run<Head[]>("readonly", (t) => t.objectStore("heads").getAll()).then((l) => l.sort((a, b) => b.saved - a.saved));
export const getArea = (id: string) => run<AreaFile | undefined>("readonly", (t) => t.objectStore("areas").get(id));
export const putArea = (a: AreaFile) => run<void>("readwrite", (t) => { t.objectStore("areas").put(a); t.objectStore("heads").put(head(a)); });
export const dropArea = (id: string) => run<void>("readwrite", (t) => { t.objectStore("areas").delete(id); t.objectStore("heads").delete(id); });

export const newId = () => `khu-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export async function toFile(a: AreaFile): Promise<Blob> {
  return new Response(new Blob([JSON.stringify(a)]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
}
/** Đọc file địa bàn (.json hoặc .json.gz). Ném lỗi nói rõ khi file không đúng khuôn. */
export async function fromFile(f: Blob): Promise<AreaFile> {
  const lead = new Uint8Array(await f.slice(0, 2).arrayBuffer()), zip = lead[0] === 0x1f && lead[1] === 0x8b; let a: AreaFile;
  try { a = JSON.parse(await new Response(zip ? f.stream().pipeThrough(new DecompressionStream("gzip")) : f.stream()).text()); } catch { throw new Error("File này không phải file địa bàn."); }
  if (a?.schema !== 1 || !a.scene?.meta?.window || !a.graph?.edges?.length || !a.run?.epochs?.length || !Array.isArray(a.center)) throw new Error("File này không phải file địa bàn, hoặc được lưu từ bản khác của trang.");
  // Ảnh trong file lạ chỉ được là ảnh nhúng, không được là địa chỉ web.
  const photos = Object.fromEntries(Object.entries(a.photos ?? {}).filter(([, u]) => /^data:image\/(jpeg|png|webp);base64,/.test(u)));
  return { ...a, name: String(a.name || "Địa bàn"), size: Number(a.size) || 1400, saved: Date.now(), marks: a.marks ?? [], inputs: a.inputs ?? [], photos };
}
