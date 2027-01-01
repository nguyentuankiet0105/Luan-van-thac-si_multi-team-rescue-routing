import assert from "node:assert/strict";
import test from "node:test";
import { FX, LEVELS, levelOf, readFx } from "../lib/scene3d/fx.ts";

test("mức Nhẹ tắt hết, mức Vừa không có kỹ thuật nặng", () => {
  assert.ok(FX.every((f) => !LEVELS.light[f.id]));
  assert.ok(FX.every((f) => LEVELS.medium[f.id] === (!f.heavy && f.id !== "blur")));
});
test("nhận ra mức đang dùng, chỉnh tay thì không thuộc mức nào", () => {
  assert.equal(levelOf({ ...LEVELS.high }), "high");
  assert.equal(levelOf({ ...LEVELS.high, blur: true }), undefined);
});
test("lựa chọn đã lưu bị hỏng thì bỏ qua, thiếu mục thì coi như tắt", () => {
  for (const bad of [null, "", "{", "3", "null"]) assert.equal(readFx(bad), undefined);
  assert.deepEqual(readFx('{"wet":true,"la":1}'), { ...LEVELS.light, wet: true });
});
