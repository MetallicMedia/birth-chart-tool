import { fmtLon, type Chart } from "caelus";
import { formatOffset, formatUtc, type Place } from "@/lib/places";
import type { UTResult } from "caelus-birth";

export type System = "tropical" | "sidereal";

export const PLANET_ORDER = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
] as const;

const BODY_LABELS: Record<string, string> = {
  sun: "Sun",
  moon: "Moon",
  mercury: "Mercury",
  venus: "Venus",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
  uranus: "Uranus",
  neptune: "Neptune",
  pluto: "Pluto",
  chiron: "Chiron",
  true_node: "True Node",
  mean_node: "Mean Node",
};

export function systemFromZodiac(zodiac: string): System {
  return zodiac.startsWith("sidereal") ? "sidereal" : "tropical";
}

export function systemLabel(system: System): string {
  return system === "sidereal"
    ? "Vedic (Sidereal – Lahiri)"
    : "Western (Tropical)";
}

export function bodyLabel(id: string): string {
  return BODY_LABELS[id] ?? id.replaceAll("_", " ");
}

export function formatPlacement(
  name: string,
  lon: number,
  house?: number,
  retrograde?: boolean
): string {
  const degree = fmtLon(lon);
  const parts = [degree];
  if (house != null) parts.push(`House ${house}`);
  if (retrograde) parts.push("retrograde");
  return `${name} — ${parts.join(", ")}`;
}

export function formatHouseLabel(house: number, approximate: boolean): string {
  return approximate ? `House ${house} (approx)` : `House ${house}`;
}

export function buildChartSummary(input: {
  chart: Chart;
  place: Place;
  date: string;
  time: string;
  conversion: UTResult;
  timeUnknown?: boolean;
}): string {
  const { chart, place, date, time, conversion, timeUnknown = false } = input;
  const system = systemFromZodiac(chart.zodiac);
  const approx = timeUnknown;
  const localTime = timeUnknown ? `${time} noon (assumed)` : time;

  const lines: string[] = [
    `${systemLabel(system)} natal chart`,
    place.name,
    `Local: ${date} ${localTime} (${conversion.zone}${conversion.dst ? ", DST" : ""}, ${formatOffset(conversion.offsetMinutes)})`,
    `UT: ${formatUtc(conversion.utc)}`,
    `Houses: ${chart.houseSystem}${approx ? " (approximate)" : ""}`,
  ];

  if (timeUnknown) {
    lines.push(
      "Note: Exact birth time unknown. 12:00 noon was used. The Ascendant and house placements are approximate."
    );
  }

  const placement = (
    name: string,
    lon: number,
    house?: number,
    retrograde?: boolean,
    houseless = false
  ) => {
    const parts = [fmtLon(lon)];
    if (!houseless && house != null) {
      parts.push(formatHouseLabel(house, approx));
    }
    if (houseless && approx) parts.push("approximate");
    if (retrograde) parts.push("retrograde");
    return `${name} — ${parts.join(", ")}`;
  };

  lines.push(
    "",
    placement("Sun", chart.bodies.sun.lon, chart.bodies.sun.house, chart.bodies.sun.retrograde),
    placement("Moon", chart.bodies.moon.lon, chart.bodies.moon.house, chart.bodies.moon.retrograde),
    placement("Ascendant", chart.angles.asc, undefined, false, true),
    ""
  );

  for (const id of PLANET_ORDER) {
    if (id === "sun" || id === "moon") continue;
    const body = chart.bodies[id];
    if (!body) continue;
    lines.push(placement(bodyLabel(id), body.lon, body.house, body.retrograde));
  }

  for (const id of ["chiron", "true_node"] as const) {
    const body = chart.bodies[id];
    if (!body) continue;
    lines.push(placement(bodyLabel(id), body.lon, body.house, body.retrograde));
  }

  return lines.join("\n");
}
