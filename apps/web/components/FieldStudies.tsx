"use client";
import { num, useJson } from "@/lib/data";

interface Cell { mean: number; sd: number; diff?: number; ci?: [number, number]; wins?: number; losses?: number; p_holm?: number }
interface Study { n: number; baseline: string; conditions: Record<string, Record<string, Cell>> }
type Column = [metric: string, label: string, digits: number];
const SAVED: Column = ["saved", "Người được đón", 1], WAIT: Column = ["wait", "Chờ trung bình (phút)", 1], CLASH: Column = ["surprises", "Lần gặp đường chặn bất ngờ", 1], DUE: Column = ["in_time", "Người cần gấp được đón kịp hạn", 1];

/** Mỗi thí nghiệm: câu hỏi, câu trả lời viết sau khi đọc số liệu, và các cột đáng xem. */
const STUDIES: [key: string, question: string, answer: string, columns: Column[]][] = [
  ["thong-tin", "Thêm UAV thì cứu được nhiều hơn không?", "Khi đã có bản đồ ngập từ đầu, UAV giúp xe ít đâm vào đường chặn hơn nhiều, nhưng số người được đón gần như không đổi. Bắt các đội chờ UAV quét xong thì số người được đón giảm một nửa.", [SAVED, WAIT, CLASH]],
  ["chua-biet-ngap", "Nếu lúc đầu chưa ai biết chỗ nào ngập thì sao?", "Lúc này UAV mới giúp cứu thêm được người: 3 UAV đón thêm khoảng 1,6 người, 6 UAV thêm khoảng 2,4 người.", [SAVED, WAIT, CLASH]],
  ["tim-nguoi", "Nếu phải bay đi tìm người kẹt thì sao?", "Biết vị trí người kẹt quan trọng hơn mọi yếu tố khác đã thử. Khoảng cách lớn hay nhỏ còn tùy giả định camera và điện thoại tìm được bao nhiêu người.", [SAVED, WAIT, DUE]],
  ["nguy-cap", "Ưu tiên người nguy cấp thì được gì, mất gì?", "Người nguy kịch chờ ít hơn 14 phút, thêm khoảng 6 người cần gấp được đón kịp hạn, mà tổng số người được đón không giảm. Cách này đổi mục tiêu của bài toán.", [SAVED, DUE, ["wait_2", "Người nguy kịch chờ (phút)", 1]]],
  ["trung-chuyen", "Xuồng trả người ở mép nước có lợi không?", "Có được có mất: đón thêm hơn 1 người, nhưng ít hơn khoảng 3 người về tới trạm trong giờ, vì có người còn đợi xe ở mép nước.", [SAVED, ["home", "Đã về tới trạm", 1], WAIT]],
  ["xin-them", "Chỉ xin được thêm một thứ thì nên xin gì?", "Xin xe trước, UAV sau. Một xe hạng nặng, bán tải hoặc xuồng giúp đón thêm khoảng 4 đến 5 người; thêm một UAV gần như không đổi số người được đón.", [SAVED, WAIT, DUE]],
  ["bat-ngo", "Chọn phương án chịu được bất ngờ có đáng không?", "Đáng, nhất là khi các đội có thể mất liên lạc: đón thêm khoảng 3 người. Nếu lập lại được kế hoạch giữa chừng thì lợi ích còn nhỏ.", [SAVED, ["tail", "Người được đón khi diễn biến xấu", 1], WAIT]],
  ["tiep-te", "Một UAV chở thuốc và nước giúp được bao nhiêu?", "Người kẹt chờ mà chưa có gì trong khoảng 14 phút, thay vì 26 phút. Đây là mức tốt nhất có thể, vì giờ các đội tới nơi coi như biết trước.", [["dry", "Chờ mà chưa có gì (phút)", 1], ["helped", "Người nhận hàng trước khi được đón", 1]]],
];

export default function FieldStudies() {
  const { data } = useJson<Record<string, Study>>("/api/field");
  if (!data) return null;
  const have = STUDIES.filter(([k]) => data[k]); if (!have.length) return null;
  return (
    <section className="panel studies">
      <h2>Thử nghiệm mở rộng cho tình huống thực địa</h2>
      <p className="muted">Mỗi câu hỏi chạy {data[have[0][0]].n} kịch bản giả lập ở khu Hàm Nghi. Phần này tách riêng, không thuộc bộ số liệu chính ở trên.</p>
      {have.map(([key, question, answer, columns]) => { const s = data[key]; return (
        <details key={key}>
          <summary>{question}</summary><p>{answer}</p>
          <div className="scroll"><table>
            <thead><tr><th>Cách làm</th>{columns.map(([m, label]) => <th key={m}>{label}</th>)}</tr></thead>
            <tbody>{Object.entries(s.conditions).map(([name, cells]) => <tr key={name}><td>{name}{name === s.baseline && <small> (mốc)</small>}</td>
              {columns.map(([m, , d]) => { const c = cells[m]; return <td key={m}>{num(c.mean, d)}{c.diff != null && <small className={(c.p_holm ?? 1) < 0.05 ? "sure" : ""}> {c.diff > 0 ? "+" : ""}{num(c.diff, d)}{(c.p_holm ?? 1) < 0.05 && "*"}</small>}</td>; })}</tr>)}</tbody>
          </table></div>
        </details>); })}
      <p className="muted">Số nhỏ là chênh lệch so với mốc. Dấu * là chênh lệch có ý nghĩa thống kê (Wilcoxon ghép cặp, hiệu chỉnh Holm, p &lt; 0,05). Sức chứa xe, tốc độ bay, hạn đón và diễn biến nước là giả định.</p>
    </section>
  );
}
