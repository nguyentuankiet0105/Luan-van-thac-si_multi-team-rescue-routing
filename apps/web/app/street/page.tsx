"use client";
import dynamic from "next/dynamic";
import { Status } from "@/components/ui";
import { useJson } from "@/lib/data";
import type { StreetData } from "@/lib/street3d/types";

const Street3D = dynamic(() => import("@/components/Street3D"), { ssr: false, loading: () => <Status what="cảnh 3D" /> });

export default function Street() {
  const { data, error } = useJson<StreetData>("/street3d/bach-dang.json");
  return data ? <Street3D data={data} /> : <Status error={error} what="cảnh 3D" />;
}
