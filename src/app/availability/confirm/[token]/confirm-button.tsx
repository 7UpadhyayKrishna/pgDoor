"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmAvailabilityButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");

  async function confirm() {
    setState("saving");
    setError("");
    const res = await fetch("/api/availability/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not confirm availability");
      setState("idle");
      return;
    }
    setState("done");
  }

  if (state === "done") {
    return <p className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">Availability confirmed. Thank you.</p>;
  }

  return (
    <div className="mt-5">
      <Button type="button" size="lg" className="w-full" disabled={state === "saving"} onClick={() => void confirm()}>
        {state === "saving" ? "Confirming…" : "Yes, availability is up to date"}
      </Button>
      {error ? <p className="mt-2 text-sm text-error">{error}</p> : null}
    </div>
  );
}
