"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function ReviewReply({ reviewId, reply }: { reviewId: string; reply: string | null }) {
  const router = useRouter();
  const [text, setText] = useState(reply ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/reviews/${reviewId}/reply`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reply: text }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not save reply");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 space-y-2">
      <label className="block text-sm">
        <span className="font-medium">Your public reply</span>
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border px-3 py-2 text-sm"
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {error ? <p className="text-sm text-error">{error}</p> : null}
      <Button type="button" size="sm" disabled={saving || !text.trim()} onClick={() => void save()}>
        {saving ? "Saving…" : reply ? "Update reply" : "Post reply"}
      </Button>
    </div>
  );
}
