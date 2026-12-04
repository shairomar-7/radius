"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type ActivityMapType from "@/components/app/ActivityMap";

const ActivityMap = dynamic(() => import("@/components/app/ActivityMap"), {
  ssr: false,
  loading: () => <div className="activity-map single map-loading">Loading map…</div>,
});

export default function DetailMap({ a }: { a: ComponentProps<typeof ActivityMapType>["items"][number] }) {
  return <ActivityMap items={[a]} single height={170} />;
}
