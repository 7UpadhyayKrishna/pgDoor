"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/format";
import { haversineKm } from "@/lib/utils";

type Pg = {
  id: string;
  name: string;
  slug: string;
  address: string;
  latitude: number;
  longitude: number;
  availableBeds: number;
  minRent: number;
};

const START_TIMES = ["10:00", "11:30", "13:00", "15:00", "17:00"];

function tomorrow() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

function orderStops(items: Pg[]) {
  if (items.length <= 2) return items;
  const remaining = [...items];
  const ordered = [remaining.shift()!];
  while (remaining.length) {
    const last = ordered[ordered.length - 1];
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    remaining.forEach((item, index) => {
      const distance = haversineKm(last.latitude, last.longitude, item.latitude, item.longitude);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    ordered.push(remaining.splice(best, 1)[0]);
  }
  return ordered;
}

function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function routeUrl(stops: Pg[]) {
  const params = new URLSearchParams({ api: "1", travelmode: "driving" });
  const first = stops[0];
  const last = stops[stops.length - 1];
  params.set("origin", `${first.latitude},${first.longitude}`);
  params.set("destination", `${last.latitude},${last.longitude}`);
  if (stops.length > 2) {
    params.set(
      "waypoints",
      stops
        .slice(1, -1)
        .map((stop) => `${stop.latitude},${stop.longitude}`)
        .join("|"),
    );
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function VisitPlan({ properties }: { properties: Pg[] }) {
  const [selected, setSelected] = useState<string[]>(properties.slice(0, 3).map((pg) => pg.id));
  const [date, setDate] = useState(tomorrow);
  const [start, setStart] = useState("11:30");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  const stops = useMemo(
    () => orderStops(properties.filter((pg) => selected.includes(pg.id))),
    [properties, selected],
  );

  async function requestVisits() {
    setSaving(true);
    setStatus("");
    let ok = 0;
    const errors: string[] = [];
    for (let index = 0; index < stops.length; index += 1) {
      const time = addMinutes(start, index * 90);
      const scheduledAt = new Date(`${date}T${time}:00`);
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ propertyId: stops[index].id, scheduledAt: scheduledAt.toISOString() }),
      });
      if (res.ok) ok += 1;
      else {
        const data = await res.json().catch(() => ({}));
        errors.push(`${stops[index].name}: ${data.error ?? "could not request visit"}`);
      }
    }
    setSaving(false);
    setStatus(
      [`Requested ${ok} of ${stops.length} visits.`, ...errors].join(" "),
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <section className="rounded-[18px] bg-white p-4 shadow-card">
        <h2 className="font-semibold">Saved PGs</h2>
        <ul className="mt-3 space-y-2">
          {properties.map((pg) => (
            <li key={pg.id}>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={selected.includes(pg.id)}
                  onChange={() =>
                    setSelected((curr) =>
                      curr.includes(pg.id) ? curr.filter((id) => id !== pg.id) : [...curr, pg.id],
                    )
                  }
                />
                <span>
                  <span className="font-medium">{pg.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {formatInr(pg.minRent)} · {pg.availableBeds > 0 ? `${pg.availableBeds} beds free` : "full"}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            Visit day
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border px-3"
            />
          </label>
          <label className="text-sm">
            First visit
            <select
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border px-3"
            >
              {START_TIMES.map((time) => (
                <option key={time}>{time}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="rounded-[18px] bg-white p-4 shadow-card">
        <h2 className="font-semibold">Visit order</h2>
        {stops.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Select at least one PG.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {stops.map((stop, index) => {
              const previous = stops[index - 1];
              const km = previous
                ? haversineKm(previous.latitude, previous.longitude, stop.latitude, stop.longitude)
                : null;
              return (
                <li key={stop.id} className="rounded-xl bg-canvas p-3 text-sm">
                  <p className="font-semibold">
                    {index + 1}. {addMinutes(start, index * 90)} ·{" "}
                    <Link href={`/pg/${stop.slug}`} className="hover:underline">
                      {stop.name}
                    </Link>
                  </p>
                  <p className="text-muted-foreground">{stop.address}</p>
                  {km != null ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`} from the previous stop
                    </p>
                  ) : null}
                  {previous ? (
                    <a
                      className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary"
                      href={`https://www.google.com/maps/dir/?api=1&origin=${previous.latitude},${previous.longitude}&destination=${stop.latitude},${stop.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="h-4 w-4" />
                      Directions from previous stop
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {stops.length > 1 ? (
            <Button asChild variant="outline">
              <a href={routeUrl(stops)} target="_blank" rel="noopener noreferrer">
                Open route in Google Maps
              </a>
            </Button>
          ) : null}
          <Button type="button" disabled={!stops.length || !date || saving} onClick={() => void requestVisits()}>
            {saving ? "Requesting…" : "Request these visits"}
          </Button>
        </div>
        {status ? <p className="mt-3 text-sm">{status}</p> : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Visits are spaced 90 minutes apart. Each owner confirms the requested time.
        </p>
      </section>
    </div>
  );
}
