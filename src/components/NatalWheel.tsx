"use client";

import { ChartWheel } from "caelus-wheel";
import type { Chart } from "caelus";

const LIGHT_ON_DARK = {
  background: "transparent",
  fontFamily:
    "ui-sans-serif, system-ui, 'Apple Symbols', 'Segoe UI Symbol', 'Noto Sans Symbols 2', sans-serif",
};

export default function NatalWheel({ chart }: { chart: Chart }) {
  return (
    <div className="rounded-2xl bg-zinc-950 p-2 sm:p-4">
      <div className="mx-auto w-full max-w-[36rem] [&_svg]:h-auto [&_svg]:w-full">
        <ChartWheel
          chart={chart}
          size={560}
          showAspects
          aspectTypes={["conjunction", "sextile", "square", "trine", "opposition"]}
          theme={LIGHT_ON_DARK}
        />
      </div>
    </div>
  );
}
