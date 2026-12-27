import Link from "next/link";

export default function NotFound() {
  return <div className="status"><h1>Trang này không còn nữa</h1><p><Link href="/">Mở mô phỏng</Link></p></div>;
}
