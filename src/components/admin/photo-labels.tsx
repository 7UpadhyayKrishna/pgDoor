"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PHOTO_CATEGORIES } from "@/lib/photos";

type Photo = {
  id: string;
  url: string;
  category: string;
  sharingType: string | null;
  source: string;
};

export function PhotoLabels({ propertyId, photos }: { propertyId: string; photos: Photo[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function save(photoId: string, patch: Partial<Pick<Photo, "source" | "category" | "sharingType">>) {
    setBusy(photoId);
    setError("");
    const res = await fetch(`/api/admin/pgs/${propertyId}/photos`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ photoId, ...patch }),
    });
    setBusy(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not update photo");
      return;
    }
    router.refresh();
  }

  if (!photos.length) return null;

  return (
    <section className="rounded-[18px] bg-white p-4 shadow-card">
      <h2 className="font-semibold">Photo labels</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Label what each photo shows, and mark photos your team took during a visit as taken by pgDoor.
      </p>
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo) => (
          <li key={photo.id} className="rounded-xl border border-border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="" className="h-28 w-full rounded-lg object-cover" />
            <select
              aria-label="Photo category"
              className="mt-2 h-10 w-full rounded-lg border px-2 text-sm"
              value={photo.category}
              disabled={busy === photo.id}
              onChange={(e) => void save(photo.id, { category: e.target.value })}
            >
              {PHOTO_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
            {photo.category === "BEDROOM" ? (
              <select
                aria-label="Bedroom sharing type"
                className="mt-2 h-10 w-full rounded-lg border px-2 text-sm"
                value={photo.sharingType ?? ""}
                disabled={busy === photo.id}
                onChange={(e) => void save(photo.id, { sharingType: e.target.value || null })}
              >
                <option value="">Room type</option>
                <option value="SINGLE">Single room</option>
                <option value="DOUBLE">Double sharing</option>
                <option value="TRIPLE">Triple sharing</option>
                <option value="FOUR">Four sharing</option>
              </select>
            ) : null}
            <label className="mt-2 flex min-h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={photo.source === "PGDOOR"}
                disabled={busy === photo.id}
                onChange={(e) => void save(photo.id, { source: e.target.checked ? "PGDOOR" : "OWNER" })}
              />
              Taken by pgDoor
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
