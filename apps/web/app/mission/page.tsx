"use client";
import dynamic from "next/dynamic";
import { Status } from "@/components/ui";
import { useJson } from "@/lib/data";
import type { SceneData } from "@/lib/scene3d/types";
import type { Graph, Observations, Run, UavImage } from "@/lib/types";

const Mission3D = dynamic(() => import("@/components/Mission3D"), { ssr: false, loading: () => <Status what="cảnh 3D" /> });

const NONE: UavImage[] = [];
export default function Mission() {
  const scene = useJson<SceneData>("/scene3d/ham-nghi.json"), run = useJson<Run>("/api/runs/ham-nghi"), uav = useJson<Observations>("/api/uav"), graph = useJson<Graph>(run.data ? `/api/graphs/${run.data.graph}` : null);
  if (!scene.data || !run.data || !graph.data || !(uav.data || uav.error)) return <Status error={scene.error ?? run.error ?? graph.error} what="khu phố Hàm Nghi" />;
  return <Mission3D scene={scene.data} run={run.data} graph={graph.data} photos={uav.data?.graph === run.data.graph ? uav.data.images ?? NONE : NONE} />;
}
