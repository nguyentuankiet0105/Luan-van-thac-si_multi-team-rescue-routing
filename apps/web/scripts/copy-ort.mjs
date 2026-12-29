// Chép phần chạy của ONNX Runtime vào public để trình duyệt tải từ chính trang này, không qua máy chủ khác.
import { cpSync, mkdirSync } from "node:fs";
const from = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url), to = new URL("../public/ort/", import.meta.url);
mkdirSync(to, { recursive: true });
for (const f of ["ort.wasm.min.js", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"]) cpSync(new URL(f, from), new URL(f, to));
