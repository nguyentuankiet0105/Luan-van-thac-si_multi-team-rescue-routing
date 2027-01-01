import type { Graph } from "../types";
import type { LatLon } from "./types";

/* Đọc tin kêu cứu dán vào, ngay trong trình duyệt, theo luật viết tay. Kết quả chỉ là gợi ý: người dùng xem lại từng tin rồi
   mới đặt lên bản đồ. Số điện thoại chỉ dùng để nhận ra tin trùng, không được lưu và không hiện đầy đủ. */
export interface Plea {
  text: string; // nguyên văn, đã che số điện thoại
  people: number; counted: boolean; // counted: tin có nói số người
  urgency: 0 | 1 | 2; signs: string[]; // những dấu hiệu khiến tin được xếp mức đó
  street: string; at: LatLon | null; sure: boolean; // chỗ gợi ý trên bản đồ; sure: khớp đúng tên kiệt hoặc tên đường duy nhất
  doubt: boolean; // đọc giống câu hỏi thăm hoặc báo tin đã ổn
  copies: number; // số tin trùng đã gộp vào
}

export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const PHONE = /(?:\+?84|0)(?:[\s.-]?\d){9}(?!\d)/g;
const WORDS: Record<string, number> = { mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
const N = "(\\d{1,3}|muoi (?:mot|hai|ba|bon|lam|nam|sau|bay|tam|chin)|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)";
const value = (w: string) => (w.startsWith("muoi ") ? 10 + (w.endsWith("lam") ? 5 : WORDS[w.slice(5)]) : WORDS[w] ?? Number(w));
const KIND = "(?:tre so sinh|tre em|tre nho|tre|em be|chau nho|chau|be|cu gia|cu|nguoi gia|ong ba|ba bau|nguoi lon|sinh vien|cong nhan|hoc sinh|benh nhan|em|ban)";

// [mẫu, mức, cách nói với người xem]
const SIGNS: [RegExp, 1 | 2, string][] = [
  [/bat tinh|ngat xiu|hon me|khong tho|kho tho|tho oxy|binh oxy|may tho/, 2, "khó thở hoặc bất tỉnh"], [/chay mau|bi thuong|gay (chan|tay|xuong)|dien giat/, 2, "bị thương"],
  [/sap sinh|chuyen da|dau bung de|sinh non/, 2, "sắp sinh"], [/chay than|loc mau|tieu duong|tai bien|dot quy|dau tim|benh tim|benh nang/, 2, "bệnh nặng"],
  [/(toi|ngang|len|qua|den) (nguc|co|dau|mai)\b|mai nha|noc nha|ngap (toi )?mai/, 2, "nước rất sâu"], [/so sinh|\d+ thang tuoi|may thang tuoi/, 2, "có trẻ sơ sinh"], [/sap nha|nha sap|troi nha|sap tuong/, 2, "nhà sập"],
  [/ba bau|co bau|co thai|mang thai/, 1, "có người mang thai"], [/cu gia|nguoi gia|ba gia|ong gia|lon tuoi|\b[789]\d tuoi|liet|khong di lai/, 1, "có người già hoặc không đi lại được"], [/tre em|tre nho|em be|chau nho|\bbe\b|con nho/, 1, "có trẻ nhỏ"],
  [/het (do an|nuoc|thuc an|gao|pin)|doi|khat|lanh/, 1, "thiếu ăn, thiếu nước hoặc bị lạnh"], [/nuoc (dang )?(len|dang) nhanh|(toi|ngang|den|qua) (bung|hong|that lung)/, 1, "nước đang lên"],
];
const FINE = /van an toan|da an toan|nha (minh|em|toi) on\b|nuoc (da )?rut|da duoc (cuu|don)|xin hoi|cho (em |minh )?hoi|di duoc khong/;
const NOT = /\b(khong|chua) (co )?(ai )?$/; // "không ai bị thương" thì không tính

/** Tách đoạn dán vào thành từng tin: cách nhau bằng dòng trống; không có dòng trống thì mỗi dòng là một tin. */
export function split(raw: string): string[] {
  const t = raw.replace(/\r/g, "").trim(); if (!t) return [];
  return (/\n\s*\n/.test(t) ? t.split(/\n\s*\n+/) : t.split("\n")).map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => s.length > 5).slice(0, 200);
}

function people(t: string): number | null {
  const whole = t.match(new RegExp(`(?:tong(?: cong)?|gom|nha co|gia dinh(?: \\S+){0,3}? co|co|con|ket|voi)?\\s*\\b${N}\\s*(?:nguoi|ng\\b|nhan khau|mang nguoi)(?! (?:lon|gia))`)); if (whole) return value(whole[1]);
  let n = 0; for (const m of t.matchAll(new RegExp(`\\b${N}\\s+${KIND}\\b`, "g"))) n += value(m[1]);
  if (/(hai|2) vo chong|vo chong/.test(t)) n += 2; if (/hai me con|2 me con|me con/.test(t)) n = Math.max(n, 2); if (/\bmot minh\b/.test(t)) n = Math.max(n, 1);
  return n || null;
}

interface Road { key: string; name: string; mid: LatLon; len: number }
const LANE = /\b(?:kiet|hem|ngo|k|h)\s*\.?\s*(\d+[a-z]?(?:[/-]\d+[a-z]?)*)/;
/** Tên đường trong khu, mỗi tên lấy điểm giữa của đoạn dài nhất. */
function roads(graph: Graph): Road[] {
  const best = new Map<string, Road>();
  for (const e of graph.edges) if (e.name) { const key = plain(e.name).replace(/^duong /, ""), old = best.get(key); if (!old || e.len > old.len) { const p = e.geom[e.geom.length >> 1]; best.set(key, { key, name: e.name, mid: { lat: p[0], lon: p[1] }, len: e.len }); } }
  return [...best.values()].sort((a, b) => b.key.length - a.key.length);
}
function locate(t: string, list: Road[]): { street: string; at: LatLon | null; sure: boolean } {
  const point = t.match(/(-?\d{1,2}\.\d{3,})\s*[,; ]\s*(\d{2,3}\.\d{3,})/); if (point) return { street: "tọa độ ghi trong tin", at: { lat: +point[1], lon: +point[2] }, sure: true };
  const lane = t.match(LANE), number = lane?.[1].split(/[/-]/)[0], mains = list.filter((r) => !LANE.test(r.key) && new RegExp(`(^|[^a-z0-9])${r.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(t));
  const main = mains[0]; if (!main && !number) return { street: "", at: null, sure: false };
  if (number) {
    const same = list.filter((r) => r.key.match(LANE)?.[1].split(/[/-]/)[0] === number && (!main || r.key.includes(main.key)));
    if (same.length && (main || same.length === 1)) return { street: same[0].name, at: same[0].mid, sure: true };
  }
  return main ? { street: main.name, at: main.mid, sure: false } : { street: "", at: null, sure: false };
}

/** Đọc các tin và gộp tin trùng: cùng số điện thoại, hoặc cùng chỗ và giống nhau phần lớn số từ. */
export function read(raw: string, graph: Graph): Plea[] {
  const list = roads(graph), out: (Plea & { phones: string[]; bag: Set<string> })[] = [];
  for (const s of split(raw)) {
    const phones = (s.match(PHONE) ?? []).map((p) => p.replace(/\D/g, "").replace(/^84/, "0")), clean = s.replace(PHONE, (p) => `(số đuôi ${p.replace(/\D/g, "").slice(-2)})`), t = plain(s.replace(PHONE, " "));
    const signs = SIGNS.filter(([re]) => { const m = t.match(re); return !!m && !NOT.test(t.slice(0, m.index)); }), urgency = signs.reduce<0 | 1 | 2>((n, x) => (x[1] > n ? x[1] : n), 0), n = people(t), place = locate(t, list), bag = new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length > 1));
    const twin = out.find((p) => (phones.some((x) => p.phones.includes(x))) || (p.street === place.street && place.street !== "" && overlap(p.bag, bag) > 0.6));
    if (twin) { // tin sau bổ sung cho tin trước, số người lấy số lớn hơn
      twin.copies++; twin.phones.push(...phones); if (n != null && (!twin.counted || n > twin.people)) { twin.people = n; twin.counted = true; }
      if (urgency > twin.urgency) twin.urgency = urgency; twin.signs = [...new Set([...twin.signs, ...signs.map((x) => x[2])])]; if (!twin.sure && place.at && (place.sure || !twin.at)) Object.assign(twin, place); continue;
    }
    out.push({ text: clean, people: Math.min(200, Math.max(1, n ?? 1)), counted: n != null, urgency, signs: signs.map((x) => x[2]), ...place, doubt: FINE.test(t), copies: 0, phones, bag });
  }
  return out.map(({ phones: _, bag: __, ...p }) => p).sort((a, b) => +a.doubt - +b.doubt || b.urgency - a.urgency);
}
function overlap(a: Set<string>, b: Set<string>) { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)); }
