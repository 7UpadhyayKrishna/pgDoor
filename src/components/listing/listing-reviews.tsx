"use client";

import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MIN_VERIFIED_REVIEWS } from "@/lib/reviews";

type Review = {
  id: string;
  overall: number;
  comment: string | null;
  verifiedStay: boolean;
  visitedOnly: boolean;
  depositReturned: boolean | null;
  ownerReply: string | null;
  createdAt: string;
  author: string | null;
  scores: Record<string, number> | null;
};

export function ListingReviews({ propertyId, reviews }: { propertyId: string; reviews: Review[] }) {
  const [order, setOrder] = useState<"newest" | "lowest">("newest");
  const [openForm, setOpenForm] = useState(false);
  const verified = reviews.filter((review) => review.verifiedStay);
  const showRating = verified.length >= MIN_VERIFIED_REVIEWS;
  const average = verified.length
    ? verified.reduce((sum, review) => sum + review.overall, 0) / verified.length
    : 0;
  const refundAnswers = verified.filter((review) => review.depositReturned != null);
  const refunded = refundAnswers.filter((review) => review.depositReturned).length;

  const sorted = useMemo(() => {
    const copy = [...reviews];
    if (order === "lowest") copy.sort((a, b) => a.overall - b.overall || +new Date(b.createdAt) - +new Date(a.createdAt));
    else copy.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return copy;
  }, [reviews, order]);

  const scoreAverages = useMemo(() => {
    const source = verified.filter((review) => review.scores);
    if (!showRating || !source.length) return [];
    const keys = Object.keys(source[0].scores ?? {});
    return keys.map((key) => ({
      label: key,
      value: source.reduce((sum, review) => sum + (review.scores?.[key] ?? 0), 0) / source.length,
    }));
  }, [verified, showRating]);

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Reviews</h2>
          {showRating ? (
            <p className="mt-1 flex items-center gap-1 text-2xl font-bold">
              <Star className="h-5 w-5 fill-ink" />
              {average.toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground">
                from {verified.length} people who stayed here
              </span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Rating shown after {MIN_VERIFIED_REVIEWS} reviews from people who stayed here.{" "}
              {verified.length} so far.
            </p>
          )}
          {refundAnswers.length ? (
            <p className="mt-1 text-sm text-muted-foreground">
              Deposit returned as agreed: {refunded} of {refundAnswers.length} former residents said yes.
            </p>
          ) : null}
        </div>
        {reviews.length > 1 ? (
          <div className="flex gap-2 text-sm">
            <button
              type="button"
              onClick={() => setOrder("newest")}
              className={`min-h-10 rounded-full border px-3 ${order === "newest" ? "border-primary bg-primary-soft font-semibold" : "border-input"}`}
            >
              Newest
            </button>
            <button
              type="button"
              onClick={() => setOrder("lowest")}
              className={`min-h-10 rounded-full border px-3 ${order === "lowest" ? "border-primary bg-primary-soft font-semibold" : "border-input"}`}
            >
              Lowest rated
            </button>
          </div>
        ) : null}
      </div>

      {scoreAverages.length ? (
        <ul className="mt-4 space-y-2 text-sm">
          {scoreAverages.map(({ label, value }) => (
            <li key={label} className="flex items-center gap-3">
              <span className="w-24 shrink-0 sm:w-28">{label}</span>
              <div className="h-1.5 min-w-0 flex-1 rounded-full bg-canvas">
                <div className="h-1.5 rounded-full bg-ink" style={{ width: `${(value / 5) * 100}%` }} />
              </div>
              <span className="w-8 shrink-0 text-right">{value.toFixed(1)}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {sorted.length ? (
        <ul className="mt-4 space-y-3">
          {sorted.map((review) => (
            <li key={review.id} className="rounded-[18px] bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="font-semibold">
                  {review.author || "pgDoor user"} · {review.overall.toFixed(1)}/5
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    review.verifiedStay ? "bg-green-50 text-green-800" : "bg-canvas text-muted-foreground"
                  }`}
                >
                  {review.verifiedStay ? "Stayed here" : review.visitedOnly ? "Visited" : "Unverified"}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </p>
              {review.comment ? <p className="mt-2 whitespace-pre-line text-sm text-ink/85">{review.comment}</p> : null}
              {review.depositReturned != null ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Deposit returned as agreed: {review.depositReturned ? "Yes" : "No"}
                </p>
              ) : null}
              {review.ownerReply ? (
                <div className="mt-3 rounded-xl bg-canvas p-3 text-sm">
                  <p className="font-semibold">Reply from owner</p>
                  <p className="mt-1 whitespace-pre-line text-ink/85">{review.ownerReply}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No reviews yet.</p>
      )}

      <div className="mt-4">
        {openForm ? (
          <ReviewForm propertyId={propertyId} onDone={() => setOpenForm(false)} />
        ) : (
          <Button type="button" variant="outline" onClick={() => setOpenForm(true)}>
            Write a review
          </Button>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Reviews from people who stayed here count toward the rating. Feedback after a visit is labelled “Visited”.
          Owners can reply, and cannot edit or delete reviews.
        </p>
      </div>
    </section>
  );
}

function ReviewForm({ propertyId, onDone }: { propertyId: string; onDone: () => void }) {
  const [overall, setOverall] = useState(5);
  const [comment, setComment] = useState("");
  const [depositReturned, setDepositReturned] = useState<"" | "yes" | "no">("");
  const [scores, setScores] = useState({ cleanliness: 5, food: 5, location: 5, management: 5, value: 5 });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    setError("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId,
        overall,
        comment: comment || undefined,
        ...scores,
        depositReturned: depositReturned === "" ? null : depositReturned === "yes",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save your review. Log in and try again.");
      return;
    }
    setMessage(data.verifiedStay ? "Thanks. Your review is marked as from someone who stayed here." : "Thanks. Your feedback is labelled as from a visit.");
  }

  if (message) {
    return (
      <div className="rounded-[18px] bg-white p-4 text-sm shadow-card">
        <p>{message}</p>
        <Button type="button" variant="outline" className="mt-3" onClick={() => window.location.reload()}>
          Refresh reviews
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-3 rounded-[18px] bg-white p-4 shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="block text-sm">
        Overall rating
        <select className="mt-1 h-11 w-full rounded-xl border px-3" value={overall} onChange={(e) => setOverall(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(scores) as (keyof typeof scores)[]).map((key) => (
          <label key={key} className="text-sm capitalize">
            {key}
            <select
              className="mt-1 h-10 w-full rounded-xl border px-2"
              value={scores[key]}
              onChange={(e) => setScores((curr) => ({ ...curr, [key]: Number(e.target.value) }))}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <label className="block text-sm">
        Your review
        <textarea
          className="mt-1 min-h-24 w-full rounded-xl border px-3 py-2"
          maxLength={2000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        Was your deposit returned as agreed?
        <select
          className="mt-1 h-11 w-full rounded-xl border px-3"
          value={depositReturned}
          onChange={(e) => setDepositReturned(e.target.value as "" | "yes" | "no")}
        >
          <option value="">Prefer not to say / not applicable</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>
      {error ? <p className="text-sm text-error">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Submit review"}</Button>
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
