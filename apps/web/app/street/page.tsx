"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Status } from "@/components/ui";

/** Địa chỉ cũ của cảnh 3D. */
export default function Street() {
  const router = useRouter();
  useEffect(() => router.replace("/mission"), [router]);
  return <Status what="cảnh 3D" />;
}
