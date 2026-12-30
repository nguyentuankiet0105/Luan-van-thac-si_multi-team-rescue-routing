import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { read, split } from "../lib/area/messages.ts";
import type { Graph } from "../lib/types.ts";

const graph = JSON.parse(gunzipSync(readFileSync(new URL("../../../data/graphs/danang-hamnghi.json.gz", import.meta.url))).toString()) as Graph;
const one = (s: string) => read(s, graph)[0];

test("đọc số người, mức cấp cứu và địa chỉ", () => {
  const a = one("Cứu với ạ! Nhà em ở K385/12 Nguyễn Văn Linh, có 5 người, bà ngoại 82 tuổi bị liệt, nước tới ngực rồi. LH 0905 123 456");
  assert.equal(a.people, 5); assert.equal(a.urgency, 2); assert.equal(a.street, "Kiệt 385 Nguyễn Văn Linh"); assert.ok(a.sure && a.at);
  assert.ok(!a.text.includes("123 456") && a.text.includes("đuôi 56"), a.text);
  const b = one("266 Hoàng Diệu còn 2 cụ già và 3 cháu nhỏ, hết đồ ăn từ sáng"); assert.equal(b.people, 5); assert.equal(b.urgency, 1); assert.equal(b.street, "Đường Hoàng Diệu"); assert.equal(b.sure, false);
  const c = one("Hai vợ chồng và 1 bé sơ sinh kẹt trên mái nhà, đường Đỗ Quang"); assert.equal(c.people, 3); assert.equal(c.urgency, 2);
});
test("tin có phủ định, tin thiếu thông tin", () => {
  const a = one("Nhà ở Hàm Nghi, bốn người, không ai bị thương, chờ được"); assert.equal(a.people, 4); assert.equal(a.urgency, 0);
  const b = one("cứu em với nước lên nhanh quá"); assert.equal(b.counted, false); assert.equal(b.at, null); assert.equal(b.people, 1); assert.equal(b.urgency, 1);
});
test("gộp tin trùng", () => {
  const l = read("Kiệt 50 Văn Cao có 3 người kẹt, 0905123456\n\nXin giúp gia đình ở kiệt 50 Văn Cao, 4 người, có bà bầu. SĐT 0905.123.456\n\nĐường Tản Đà 2 người cần thuốc", graph);
  assert.equal(l.length, 2); const a = l.find((x) => x.street.includes("Văn Cao"))!; assert.equal(a.copies, 1); assert.equal(a.people, 4); assert.equal(a.urgency, 1);
});
test("tọa độ, số viết bằng chữ, tin không cần cứu", () => {
  const a = one("SOS 16.0667, 108.2090 có người trên nóc nhà"); assert.deepEqual(a.at, { lat: 16.0667, lon: 108.209 }); assert.equal(a.urgency, 2);
  assert.equal(one("gia đình gồm mười hai người ở kiệt 82 Nguyễn Văn Linh").people, 12);
  assert.equal(one("Xin hỏi đường Hùng Vương còn đi được không ạ").doubt, true); assert.equal(a.doubt, false);
});
test("tách tin", () => { assert.equal(split("tin thứ nhất\ntin thứ hai").length, 2); assert.equal(split("tin một dòng a\ndòng b\n\ntin hai nhé").length, 2); assert.deepEqual(read("   ", graph), []); });
