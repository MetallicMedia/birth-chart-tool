"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Spinner from "@/components/Spinner";
import { formatCoords, searchPlaces, type Place } from "@/lib/places";

type CitySearchProps = {
  selected: Place | null;
  onSelect: (place: Place | null) => void;
  onSearchingChange?: (searching: boolean) => void;
  disabled?: boolean;
};

export default function CitySearch({
  selected,
  onSelect,
  onSearchingChange,
  disabled = false,
}: CitySearchProps) {
  const listId = useId();
  const inputId = useId();
  const hintId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(selected?.name ?? "");
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const canSearch = query.trim().length >= 2 && !(selected && query === selected.name);
  const shownResults = canSearch ? results : [];
  const shownLoading = canSearch && loading;
  const shownError = canSearch ? searchError : "";

  useEffect(() => {
    if (!canSearch) return;

    const controller = new AbortController();
    const trimmed = query.trim();

    const timer = window.setTimeout(async () => {
      setLoading(true);
      onSearchingChange?.(true);
      setSearchError("");
      try {
        const places = await searchPlaces(trimmed, 8, controller.signal);
        if (controller.signal.aborted) return;
        setResults(places);
        setActiveIndex(places.length > 0 ? 0 : -1);
        setOpen(true);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setResults([]);
        setSearchError("Could not search cities. Check your connection and try again.");
        setOpen(true);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          onSearchingChange?.(false);
        }
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      onSearchingChange?.(false);
    };
  }, [canSearch, query, onSearchingChange]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function choose(place: Place) {
    setQuery(place.name);
    setResults([]);
    setOpen(false);
    setSearchError("");
    onSelect(place);
  }

  function onQueryChange(value: string) {
    setQuery(value);
    setResults([]);
    setSearchError("");
    if (selected && value !== selected.name) {
      onSelect(null);
    }
    if (value.trim().length >= 2) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp") && shownResults.length) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (shownResults.length === 0 ? -1 : (i + 1) % shownResults.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) =>
        shownResults.length === 0 ? -1 : (i - 1 + shownResults.length) % shownResults.length
      );
    } else if (event.key === "Enter") {
      if (activeIndex >= 0 && shownResults[activeIndex]) {
        event.preventDefault();
        choose(shownResults[activeIndex]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = Boolean(
    open && canSearch && (shownLoading || shownError || query.trim().length >= 2)
  );

  return (
    <div ref={rootRef} className="relative">
      <label htmlFor={inputId} className="block text-sm font-medium text-zinc-800">
        Birth city
      </label>
      <p id={hintId} className="mt-1 text-sm text-zinc-500">
        Type a city and pick the correct match from the list.
      </p>
      <div className="relative mt-2">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-describedby={hintId}
          aria-busy={shownLoading}
          aria-activedescendant={
            showList && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          placeholder="e.g. Tampa, Florida or New York, NY"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 pr-10 text-zinc-900 shadow-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500"
        />
        {shownLoading ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-indigo-600">
            <Spinner className="h-4 w-4" />
            <span className="sr-only">Searching cities</span>
          </span>
        ) : null}
      </div>

      {showList ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {shownLoading ? (
            <li className="flex items-center gap-2 px-3.5 py-2.5 text-sm text-zinc-500">
              <Spinner className="h-3.5 w-3.5" />
              Searching cities…
            </li>
          ) : null}
          {!shownLoading && shownError ? (
            <li className="px-3.5 py-2.5 text-sm text-red-600">{shownError}</li>
          ) : null}
          {!shownLoading && !shownError && shownResults.length === 0 ? (
            <li className="px-3.5 py-2.5 text-sm text-zinc-500">No matching cities</li>
          ) : null}
          {!shownLoading
            ? shownResults.map((place, index) => (
                <li
                  key={`${place.name}-${place.lat}-${place.lon}`}
                  id={`${listId}-opt-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`cursor-pointer px-3.5 py-2.5 text-sm ${
                    index === activeIndex ? "bg-indigo-50 text-indigo-900" : "text-zinc-800"
                  }`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(place);
                  }}
                >
                  <div className="font-medium">{place.name}</div>
                  <div className="text-xs text-zinc-500">
                    {formatCoords(place.lat, place.lon)}
                    {place.timezone ? ` · ${place.timezone}` : ""}
                  </div>
                </li>
              ))
            : null}
        </ul>
      ) : null}

      {selected ? (
        <p className="mt-2 text-sm text-zinc-600">
          Selected: {selected.name} · {formatCoords(selected.lat, selected.lon)}
          {selected.timezone ? ` · ${selected.timezone}` : ""}
        </p>
      ) : null}
    </div>
  );
}
