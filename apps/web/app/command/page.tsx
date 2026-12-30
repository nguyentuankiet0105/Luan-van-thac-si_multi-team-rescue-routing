"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Status } from "@/components/ui";
import { getArea } from "@/lib/area/store";
import type { AreaFile } from "@/lib/area/types";
import { useJson } from "@/lib/data";
import type { Graph, Run } from "@/lib/types";

const Command = dynamic(() => import("@/components/Command"), { ssr: false, loading: () => <Status what="phòng chỉ huy" /> });

export default function Page() { return <Suspense fallback={<Status what="phòng chỉ huy" />}><Room /></Suspense>; }
function Room() { const id = useSearchParams().get("area"); return id ? <Own key={id} id={id} /> : <HamNghi />; }

function HamNghi() {
  const run = useJson<Run>("/api/runs/ham-nghi"), graph = useJson<Graph>(run.data ? `/api/graphs/${run.data.graph}` : null);
  if (!run.data || !graph.data) return <Status error={run.error ?? graph.error} what="khu Hàm Nghi" />;
  return <Command run={run.data} graph={graph.data} name="Đường Hàm Nghi, Đà Nẵng" />;
}
function Own({ id }: { id: string }) {
  const [area, setArea] = useState<AreaFile | null | undefined>();
  useEffect(() => { getArea(id).then((a) => setArea(a ?? null), () => setArea(null)); }, [id]);
  if (area === undefined) return <Status what="địa bàn" />;
  if (!area) return <p className="status">Trình duyệt này chưa có địa bàn đó. <Link href="/areas">Mở file hoặc tạo địa bàn mới</Link>.</p>;
  return <Command run={area.run} graph={area.graph} name={area.name} area={id} scene={area.scene} />;
}
