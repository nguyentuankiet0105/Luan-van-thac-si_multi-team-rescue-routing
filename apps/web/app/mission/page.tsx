"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Status } from "@/components/ui";
import { getArea } from "@/lib/area/store";
import type { AreaFile } from "@/lib/area/types";
import { useJson } from "@/lib/data";
import type { SceneData } from "@/lib/scene3d/types";
import type { Graph, Observations, Run, UavImage } from "@/lib/types";

const Mission3D = dynamic(() => import("@/components/Mission3D"), { ssr: false, loading: () => <Status what="cảnh 3D" /> });
const NONE: UavImage[] = [];

export default function Page() { return <Suspense fallback={<Status what="cảnh 3D" />}><Mission /></Suspense>; }
function Mission() { const id = useSearchParams().get("area"); return id ? <Own key={id} id={id} /> : <HamNghi />; }

function HamNghi() {
  const scene = useJson<SceneData>("/scene3d/ham-nghi.json"), run = useJson<Run>("/api/runs/ham-nghi"), uav = useJson<Observations>("/api/uav"), graph = useJson<Graph>(run.data ? `/api/graphs/${run.data.graph}` : null);
  if (!scene.data || !run.data || !graph.data || !(uav.data || uav.error)) return <Status error={scene.error ?? run.error ?? graph.error} what="khu phố Hàm Nghi" />;
  return <Mission3D scene={scene.data} run={run.data} graph={graph.data} photos={uav.data?.graph === run.data.graph ? uav.data.images ?? NONE : NONE} />;
}

/** Địa bàn người dùng tự tạo, đọc từ trình duyệt. */
function Own({ id }: { id: string }) {
  const [area, setArea] = useState<AreaFile | null | undefined>();
  useEffect(() => { getArea(id).then((a) => setArea(a ?? null), () => setArea(null)); }, [id]);
  const photos = useMemo(() => area?.uav?.images?.map((i) => ({ ...i, src: area.photos[i.file] })) ?? NONE, [area]);
  if (area === undefined) return <Status what="địa bàn" />;
  if (!area) return <p className="status">Trình duyệt này chưa có địa bàn đó. <Link href="/areas">Mở file hoặc tạo địa bàn mới</Link>.</p>;
  return <Mission3D scene={area.scene} run={area.run} graph={area.graph} photos={photos} />;
}
