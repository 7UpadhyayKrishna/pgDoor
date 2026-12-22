"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Bed = {
  id: string;
  label: string;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED";
  availableFrom: string | null;
};

type Room = {
  id: string;
  name: string;
  sharing: string;
  beds: Bed[];
};

const STATUS_LABEL = {
  AVAILABLE: "Free",
  OCCUPIED: "Occupied",
  RESERVED: "Reserved",
} as const;

export function BedAvailability({
  propertyId,
  rooms,
  confirmLink,
  whatsappText,
}: {
  propertyId: string;
  rooms: Room[];
  confirmLink: string;
  whatsappText: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function post(body: Record<string, unknown>, key: string) {
    setBusy(key);
    setError("");
    const res = await fetch("/api/owners/availability", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not update availability");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      {error ? <p className="mb-3 text-sm text-error">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy === "confirm"}
          onClick={() => void post({ propertyId, confirm: true }, "confirm")}
        >
          Still available
        </Button>
        <Button asChild variant="outline">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Send confirmation link on WhatsApp
          </a>
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(confirmLink);
            setCopied(true);
          }}
        >
          {copied ? "Link copied" : "Copy confirmation link"}
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        The confirmation link works for 14 days and updates availability in one tap, without logging in.
      </p>

      {rooms.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No rooms have been added to this PG yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rooms.map((room) => (
            <li key={room.id} className="rounded-xl bg-secondary p-3">
              <p className="text-sm font-semibold">
                {room.name} · {room.sharing}
              </p>
              <ul className="mt-2 space-y-2">
                {room.beds.map((bed) => (
                  <li key={bed.id} className="rounded-lg bg-white p-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">Bed {bed.label}</span>
                      <div className="flex flex-wrap gap-1">
                        {(["AVAILABLE", "OCCUPIED", "RESERVED"] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            disabled={busy === bed.id}
                            aria-pressed={bed.status === status}
                            onClick={() => void post({ bedId: bed.id, status }, bed.id)}
                            className={`min-h-10 rounded-lg border px-3 text-xs font-medium ${
                              bed.status === status ? "border-primary bg-primary-soft" : "border-input bg-white"
                            }`}
                          >
                            {STATUS_LABEL[status]}
                          </button>
                        ))}
                      </div>
                    </div>
                    {bed.status !== "AVAILABLE" ? (
                      <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        Free from
                        <input
                          type="date"
                          className="h-10 rounded-lg border px-2 text-sm text-ink"
                          defaultValue={bed.availableFrom ?? ""}
                          onChange={(e) =>
                            void post({ bedId: bed.id, availableFrom: e.target.value || null }, bed.id)
                          }
                        />
                      </label>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
