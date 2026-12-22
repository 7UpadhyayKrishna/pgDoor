"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function OwnerVisitActions({ visitId, status, scheduledAt }: { visitId: string; status: string; scheduledAt: string }) {
  const router = useRouter();
  const [reschedule, setReschedule] = useState(false);
  const [when, setWhen] = useState(scheduledAt.slice(0, 16));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function act(action: string, nextTime?: string) {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/owners/visits/${visitId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        scheduledAt: nextTime ? new Date(nextTime).toISOString() : undefined,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not update visit");
      return;
    }
    setReschedule(false);
    router.refresh();
  }

  const closed = status === "COMPLETED" || status === "CANCELLED" || status === "NO_SHOW";

  return (
    <div className="mt-3">
      {!closed ? (
        <div className="flex flex-wrap gap-2">
          {status === "REQUESTED" ? (
            <Button type="button" size="sm" disabled={busy} onClick={() => void act("CONFIRM")}>
              Confirm
            </Button>
          ) : null}
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setReschedule((v) => !v)}>
            Reschedule
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void act("COMPLETE")}>
            Mark completed
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void act("NO_SHOW")}>
            No-show
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void act("CANCEL")}>
            Cancel
          </Button>
        </div>
      ) : null}
      {reschedule ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="datetime-local"
            aria-label="New visit time"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="h-10 rounded-lg border px-2 text-sm"
          />
          <Button type="button" size="sm" disabled={busy || !when} onClick={() => void act("RESCHEDULE", when)}>
            Save new time
          </Button>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
    </div>
  );
}
