"use client";

import { useCallback, useState } from "react";
import { Engine, type Chart } from "caelus";
import { toUT, type UTResult } from "caelus-birth";
import { embeddedData } from "caelus/data-embedded";
import ChartResults, { type DualCharts } from "@/components/ChartResults";
import CitySearch from "@/components/CitySearch";
import Spinner from "@/components/Spinner";
import { type Place } from "@/lib/places";

const engine = new Engine(embeddedData);
const NOON = "12:00";

type SavedResult = {
  charts: DualCharts;
  place: Place;
  date: string;
  time: string;
  timeUnknown: boolean;
  conversion: UTResult;
  dstNote: string;
};

export default function Home() {
  const [date, setDate] = useState("1990-06-15");
  const [time, setTime] = useState("14:30");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [searchingCity, setSearchingCity] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SavedResult | null>(null);

  const onSearchingChange = useCallback((searching: boolean) => {
    setSearchingCity(searching);
  }, []);

  async function calculate() {
    setError("");

    if (!date) {
      setError("Enter a birth date.");
      return;
    }
    if (!timeUnknown && !time) {
      setError("Enter a local birth time, or check that you don’t know it.");
      return;
    }
    if (!place) {
      setError("Search for a city and pick it from the list.");
      return;
    }

    const usedTime = timeUnknown ? NOON : time;
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = usedTime.split(":").map(Number);
    if (![year, month, day, hour, minute].every(Number.isFinite)) {
      setError("Birth date or time is invalid.");
      return;
    }

    setCalculating(true);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 0);
    });

    try {
      // Local wall-clock time + place → UT via historical IANA/DST rules.
      const ut = toUT({
        year,
        month,
        day,
        hour,
        minute,
        lat: place.lat,
        lon: place.lon,
        zone: place.timezone,
      });

      let dstNote = "";
      if (ut.status === "ambiguous") {
        dstNote =
          "Clocks fell back that night, so this local time happened twice. The earlier instant was used.";
      } else if (ut.status === "nonexistent") {
        dstNote =
          "This local time fell in a spring-forward gap and never existed. It was shifted forward per timezone rules.";
      }

      const tropical: Chart = engine.chartAt(ut.jdUt, place.lat, place.lon, {
        zodiac: "tropical",
        houseSystem: "placidus",
      });
      const sidereal: Chart = engine.chartAt(ut.jdUt, place.lat, place.lon, {
        zodiac: "sidereal:lahiri",
        houseSystem: "placidus",
      });

      setResult({
        charts: { tropical, sidereal },
        place,
        date,
        time: usedTime,
        timeUnknown,
        conversion: ut,
        dstNote,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Calculation failed");
      setResult(null);
    } finally {
      setCalculating(false);
    }
  }

  const busy = calculating || searchingCity;

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-900 sm:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-10">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Birth Chart Tool</h1>
          <p className="max-w-2xl text-zinc-600">
            Enter the local birth date, time, and city. Western and Vedic charts are
            calculated together in your browser.
          </p>
        </header>

        <section
          aria-busy={busy}
          className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="space-y-7">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="birth-date" className="block text-sm font-medium text-zinc-800">
                  Birth date
                </label>
                <p className="mt-1 text-sm text-zinc-500">
                  The calendar date in the birth city.
                </p>
                <input
                  id="birth-date"
                  type="date"
                  value={date}
                  disabled={calculating}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-zinc-900 shadow-sm outline-none ring-indigo-500 focus:border-indigo-500 focus:ring-2 disabled:cursor-not-allowed disabled:bg-zinc-50"
                />
              </div>

              <div>
                <label htmlFor="birth-time" className="block text-sm font-medium text-zinc-800">
                  Local birth time
                </label>
                <p className="mt-1 text-sm text-zinc-500">
                  Wall-clock time at the birthplace, not UT.
                </p>
                <input
                  id="birth-time"
                  type="time"
                  value={timeUnknown ? NOON : time}
                  disabled={calculating || timeUnknown}
                  onChange={(e) => setTime(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-zinc-900 shadow-sm outline-none ring-indigo-500 focus:border-indigo-500 focus:ring-2 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
                checked={timeUnknown}
                disabled={calculating}
                onChange={(e) => setTimeUnknown(e.target.checked)}
              />
              <span>
                <span className="block text-sm font-medium text-zinc-800">
                  I don’t know my exact birth time
                </span>
                <span className="mt-1 block text-sm text-zinc-500">
                  We’ll use 12:00 noon. The Ascendant and houses will be approximate.
                </span>
              </span>
            </label>

            {timeUnknown ? (
              <p
                role="status"
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
              >
                Noon will be used in the birth city’s timezone. Treat the Ascendant
                and every house placement as approximate.
              </p>
            ) : null}

            <CitySearch
              selected={place}
              onSelect={setPlace}
              onSearchingChange={onSearchingChange}
              disabled={calculating}
            />

            <div className="space-y-3">
              <button
                type="button"
                onClick={calculate}
                disabled={calculating}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:bg-indigo-500"
              >
                {calculating ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    Calculating Western and Vedic charts…
                  </>
                ) : (
                  "Calculate Western and Vedic charts"
                )}
              </button>
              {searchingCity ? (
                <p className="flex items-center gap-2 text-sm text-zinc-500">
                  <Spinner className="h-3.5 w-3.5 text-indigo-600" />
                  Searching cities…
                </p>
              ) : (
                <p className="text-sm text-zinc-500">
                  One click builds both charts from the same birth data.
                </p>
              )}
            </div>
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        {result ? (
          <ChartResults
            charts={result.charts}
            place={result.place}
            date={result.date}
            time={result.time}
            timeUnknown={result.timeUnknown}
            conversion={result.conversion}
            dstNote={result.dstNote}
          />
        ) : null}

        <footer className="space-y-2 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
          <p>
            Calculations run in your browser for privacy. Birth date and time never
            leave this device. Charts are computed with the{" "}
            <a
              href="https://ephemengine.com"
              className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-700"
              target="_blank"
              rel="noreferrer"
            >
              Caelus
            </a>{" "}
            astronomical engine.
          </p>
          <p>
            City search uses the{" "}
            <a
              href="https://open-meteo.com/en/docs/geocoding-api"
              className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-700"
              target="_blank"
              rel="noreferrer"
            >
              Open-Meteo Geocoding API
            </a>{" "}
            (GeoNames, CC BY 4.0) — only the city name is sent.
          </p>
        </footer>
      </div>
    </main>
  );
}
