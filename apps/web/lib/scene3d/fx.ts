/** Các kỹ thuật hình ảnh bật tắt được. Ý tưởng theo bài "12 prompt" của An À Ha (annguyen.work), mã viết riêng cho cảnh này. */
export const FX = [
  { id: "noise", name: "Mặt đường cũ", hint: "Vết vá, vết dầu, bụi và sơn bạc, tính theo vị trí thật nên không lặp lại.", heavy: false },
  { id: "bump", name: "Gồ ghề", hint: "Nhựa đường, gạch và tường có chỗ lồi lõm khi nắng quét qua.", heavy: false },
  { id: "wet", name: "Đường ướt", hint: "Mép vùng ngập sẫm và bóng, đường khô thì lì.", heavy: false },
  { id: "leaf", name: "Lá xuyên nắng", hint: "Lá cây sáng vàng xanh khi nắng ở phía sau.", heavy: false },
  { id: "bits", name: "Nước văng", hint: "Nước bắn theo xe ở chỗ ngập, bụi trong nắng, lá rơi.", heavy: false },
  { id: "grade", name: "Màu phim", hint: "Vùng sáng ấm, vùng tối hơi xanh, quầng sáng nhẹ.", heavy: false },
  { id: "mirror", name: "Soi bóng nước", hint: "Mặt nước ngập phản chiếu nhà cửa khi nhìn từ dưới thấp.", heavy: true },
  { id: "blur", name: "Nhòe tốc độ", hint: "Chỉ khi theo phương tiện: rìa khung nhòe nhẹ lúc xe chạy, xe vẫn nét.", heavy: false },
] as const;
export type FxId = (typeof FX)[number]["id"];
export type FxSet = Record<FxId, boolean>;
export type Level = "light" | "medium" | "high";
const from = (on: (f: (typeof FX)[number]) => boolean) => Object.fromEntries(FX.map((f) => [f.id, on(f)])) as FxSet;
// Nhòe tốc độ để người dùng tự bật: có người thấy chóng mặt.
export const LEVELS: Record<Level, FxSet> = { light: from(() => false), medium: from((f) => !f.heavy && f.id !== "blur"), high: from((f) => f.id !== "blur") };
export const levelOf = (s: FxSet) => (Object.keys(LEVELS) as Level[]).find((l) => FX.every((f) => LEVELS[l][f.id] === s[f.id]));
/** Đọc lựa chọn đã lưu; hỏng hoặc thiếu thì trả về undefined. */
export function readFx(text: string | null): FxSet | undefined {
  try { const v = JSON.parse(text ?? "") as Partial<FxSet> | null; return v && typeof v === "object" ? from((f) => v[f.id] === true) : undefined; } catch { return undefined; }
}
