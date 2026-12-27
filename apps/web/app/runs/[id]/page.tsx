"use client";
import { use } from "react";
import Simulation from "@/components/Simulation";

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  return <Simulation id={decodeURIComponent(use(params).id)} />;
}
