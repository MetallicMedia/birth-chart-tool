"use client";

import { useState } from "react";
import { fmtLon, type Chart } from "caelus";
import type { UTResult } from "caelus-birth";
import NatalWheel from "@/components/NatalWheel";
import { formatOffset, formatUtc, type Place } from "@/lib/places";
import {
  bodyLabel,
  buildChartSummary,
  formatHouseLabel,
  systemLabel,
  type System,
} from "@/lib/summary";

export type DualCharts = {
  tropical: Chart;
  sidereal: Chart;
};

type ChartResultsProps = {
  charts: DualCharts;
  place: Place;
  date: string;
  time: string;
  timeUnknown: boolean;
  conversion: UTResult;
  dstNote: string;
};

type CopyState = "idle" | "copied" | "failed";

export default function ChartResults({
  charts,
  place,
  date,
  time,
  timeUnknown,
  conversion,
  dstNote,
}: ChartResultsProps) {
  const [view, setView] = useState<System>("tropical");
  const [copyState, setCopyState] = useState<Record<System, CopyState>>({
    tropical: "idle",
    sidereal: "idle",
  });

  const chart = charts[view];
  const sun = chart.bodies.sun;
  const moon = chart.bodies.moon;
  const localTimeLabel = timeUnknown ? "12:00 noon (assumed)" : time;

  async function copySummary(system: System) {
    try {
      await navigator.clipboard.writeText(
        buildChartSummary({
          chart: charts[system],
          place,
          date,
          time,
          conversion,
          timeUnknown,
        })
      );
      setCopyState((s) => ({ ...s, [system]: "copied" }));
      window.setTimeout(() => {
        setCopyState((s) => ({ ...s, [system]: s[system] === "copied" ? "idle" : s[system] }));
      }, 2000);
    } catch {
      setCopyState((s) => ({ ...s, [system]: "failed" }));
      window.setTimeout(() => {
        setCopyState((s) => ({ ...s, [system]: s[system] === "failed" ? "idle" : s[system] }));
      }, 2500);
    }
  }

  function downloadJson(system: System) {
    const payload = {
      place,
      local: { date, time, timeUnknown },
      conversion,
      system,
      systemLabel: systemLabel(system),
      chart: charts[system],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `natal-chart-${system}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Natal charts</h2>
        <p className="mt-2 text-sm text-zinc-600">
          {place.name} · {date} {localTimeLabel} ({conversion.zone}
          {conversion.dst ? ", DST" : ""}, {formatOffset(conversion.offsetMinutes)})
          → {formatUtc(conversion.utc)}
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          Western and Vedic charts were calculated from the same birth data. Switch
          below to view each one; each can be copied or downloaded on its own.
        </p>
      </div>

      {timeUnknown ? (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          Exact birth time is unknown, so <strong>12:00 noon</strong> was used. The
          Ascendant and house placements are approximate. Planet signs (and usually
          the Moon) are still usable.
        </p>
      ) : null}

      {dstNote ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dstNote}
        </p>
      ) : null}

      <div
        role="tablist"
        aria-label="Chart system"
        className="grid grid-cols-2 overflow-hidden rounded-xl border border-zinc-300 bg-white"
      >
        {(["tropical", "sidereal"] as const).map((system) => {
          const selected = view === system;
          return (
            <button
              key={system}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setView(system)}
              className={`px-3 py-2.5 text-sm font-medium transition ${
                selected
                  ? system === "sidereal"
                    ? "bg-violet-600 text-white"
                    : "bg-indigo-600 text-white"
                  : "bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {systemLabel(system)}
            </button>
          );
        })}
      </div>

      <div
        className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${
          view === "sidereal"
            ? "bg-violet-100 text-violet-800"
            : "bg-indigo-100 text-indigo-800"
        }`}
      >
        Viewing {systemLabel(view)}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Highlight
          title="Sun"
          detail={fmtLon(sun.lon)}
          extra={
            timeUnknown
              ? `${formatHouseLabel(sun.house, true)}${sun.retrograde ? " · Rx" : ""}`
              : `House ${sun.house}${sun.retrograde ? " · Rx" : ""}`
          }
        />
        <Highlight
          title="Moon"
          detail={fmtLon(moon.lon)}
          extra={
            timeUnknown
              ? `${formatHouseLabel(moon.house, true)}${moon.retrograde ? " · Rx" : ""}`
              : `House ${moon.house}${moon.retrograde ? " · Rx" : ""}`
          }
        />
        <Highlight
          title="Ascendant"
          detail={fmtLon(chart.angles.asc)}
          extra={timeUnknown ? "Approximate (noon used)" : "1st house cusp"}
          warn={timeUnknown}
        />
      </div>

      <NatalWheel chart={chart} />

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-zinc-50 text-left text-zinc-600">
              <th className="px-3 py-2.5 font-medium">Body</th>
              <th className="px-3 py-2.5 font-medium">Longitude</th>
              <th className="px-3 py-2.5 font-medium">Sign</th>
              <th className="px-3 py-2.5 font-medium">
                {timeUnknown ? "House (approx)" : "House"}
              </th>
              <th className="px-3 py-2.5 font-medium">Retro</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(chart.bodies).map(([name, body]) =>
              body ? (
                <tr key={name} className="border-t border-zinc-100">
                  <td className="px-3 py-2.5">{bodyLabel(name)}</td>
                  <td className="px-3 py-2.5 tabular-nums">{fmtLon(body.lon)}</td>
                  <td className="px-3 py-2.5">{body.sign || "—"}</td>
                  <td className={`px-3 py-2.5 ${timeUnknown ? "text-zinc-500" : ""}`}>
                    {body.house ?? "—"}
                  </td>
                  <td className="px-3 py-2.5">{body.retrograde ? "℞" : ""}</td>
                </tr>
              ) : null
            )}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ExportCard
          system="tropical"
          copyState={copyState.tropical}
          onCopy={() => copySummary("tropical")}
          onDownload={() => downloadJson("tropical")}
        />
        <ExportCard
          system="sidereal"
          copyState={copyState.sidereal}
          onCopy={() => copySummary("sidereal")}
          onDownload={() => downloadJson("sidereal")}
        />
      </div>
    </section>
  );
}

function ExportCard({
  system,
  copyState,
  onCopy,
  onDownload,
}: {
  system: System;
  copyState: CopyState;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const label = systemLabel(system);
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-zinc-900">{label}</p>
      <p className="mt-1 text-xs text-zinc-500">Copy or download this chart only.</p>
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={onCopy}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50"
        >
          {copyState === "copied"
            ? "Copied"
            : copyState === "failed"
              ? "Copy failed"
              : "Copy summary to clipboard"}
        </button>
        <button
          type="button"
          onClick={onDownload}
          className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
        >
          Download JSON
        </button>
      </div>
    </div>
  );
}

function Highlight({
  title,
  detail,
  extra,
  warn = false,
}: {
  title: string;
  detail: string;
  extra: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border bg-white px-4 py-3 shadow-sm ${
        warn ? "border-amber-200" : "border-zinc-200"
      }`}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</p>
      <p className="mt-1 text-base font-semibold text-zinc-900">{detail}</p>
      <p className={`text-sm ${warn ? "text-amber-800" : "text-zinc-500"}`}>{extra}</p>
    </div>
  );
}
