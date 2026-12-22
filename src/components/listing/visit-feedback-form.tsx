"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function VisitFeedbackForm({
  visitId,
  initial,
}: {
  visitId: string;
  initial?: { matchedListing: boolean; priceMatched: boolean; wouldStay: boolean } | null;
}) {
  const [matchedListing, setMatchedListing] = useState<boolean | null>(initial?.matchedListing ?? null);
  const [priceMatched, setPriceMatched] = useState<boolean | null>(initial?.priceMatched ?? null);
  const [wouldStay, setWouldStay] = useState<boolean | null>(initial?.wouldStay ?? null);
  const [message, setMessage] = useState(initial ? "Feedback saved. You can update it." : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (matchedListing == null || priceMatched == null || wouldStay == null) {
      setError("Answer all three questions");
      return;
    }
    setSaving(true);
    setError("");
    const res = await fetch(`/api/visits/${visitId}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ matchedListing, priceMatched, wouldStay }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save feedback");
      return;
    }
    setMessage("Thanks. Your feedback helps other people know if the listing is accurate.");
  }

  const question = (
    label: string,
    value: boolean | null,
    setValue: (value: boolean) => void,
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span>{label}</span>
      <div className="flex gap-1">
        {[true, false].map((option) => (
          <button
            key={String(option)}
            type="button"
            aria-pressed={value === option}
            onClick={() => setValue(option)}
            className={`min-h-9 rounded-lg border px-3 ${value === option ? "border-primary bg-primary-soft font-semibold" : "border-input"}`}
          >
            {option ? "Yes" : "No"}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mt-3 space-y-2 rounded-xl bg-canvas p-3">
      <p className="text-sm font-semibold">How was your visit?</p>
      {question("Did the place match the listing?", matchedListing, setMatchedListing)}
      {question("Was the price the same as listed?", priceMatched, setPriceMatched)}
      {question("Would you stay there?", wouldStay, setWouldStay)}
      {error ? <p className="text-sm text-error">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="button" size="sm" disabled={saving} onClick={() => void save()}>
        {saving ? "Saving…" : "Save feedback"}
      </Button>
    </div>
  );
}
