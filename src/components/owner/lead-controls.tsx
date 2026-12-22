"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const STATUSES = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "VISIT_SCHEDULED", label: "Visit scheduled" },
  { value: "JOINED", label: "Joined" },
  { value: "CLOSED", label: "Closed" },
] as const;

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [error, setError] = useState("");

  async function change(next: string) {
    const previous = value;
    setValue(next);
    setError("");
    const res = await fetch(`/api/owners/leads/${leadId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      setValue(previous);
      setError("Could not update status");
      return;
    }
    router.refresh();
  }

  return (
    <label className="block text-xs text-muted-foreground">
      Status
      <select
        className="mt-1 h-10 w-full rounded-lg border bg-white px-2 text-sm text-ink"
        value={value}
        onChange={(e) => void change(e.target.value)}
      >
        {STATUSES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      {value === "JOINED" ? <span className="mt-1 block">Marked as joined, so this tenant&apos;s review counts as a stay.</span> : null}
      {error ? <span className="mt-1 block text-error">{error}</span> : null}
    </label>
  );
}

export function SavedReplies({
  replies,
  defaults,
}: {
  replies: { id: string; title: string; body: string }[];
  defaults: { title: string; body: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const all = [
    ...defaults.map((reply) => ({ ...reply, id: "" })),
    ...replies,
  ];

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
  }

  async function save() {
    setError("");
    const res = await fetch("/api/owners/replies", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, body }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Add a title and reply");
      return;
    }
    setTitle("");
    setBody("");
    router.refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/owners/replies?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <section className="rounded-[18px] bg-white p-4 shadow-card">
      <h2 className="font-semibold">Saved replies</h2>
      <p className="mt-1 text-sm text-muted-foreground">Copy a reply into WhatsApp or chat.</p>
      <ul className="mt-3 space-y-2">
        {all.map((reply, index) => {
          const key = reply.id || `default-${index}`;
          return (
            <li key={key} className="rounded-xl bg-canvas p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{reply.title}</p>
                <div className="flex gap-2">
                  <button type="button" className="text-primary" onClick={() => void copy(reply.body, key)}>
                    {copied === key ? "Copied" : "Copy"}
                  </button>
                  {reply.id ? (
                    <button type="button" className="text-muted-foreground" onClick={() => void remove(reply.id)}>
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
              <p className="mt-1 whitespace-pre-line text-ink/80">{reply.body}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 space-y-2">
        <input
          aria-label="Reply title"
          placeholder="Title"
          className="h-10 w-full rounded-lg border px-3 text-sm"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          aria-label="Reply text"
          placeholder="Reply text"
          className="min-h-20 w-full rounded-lg border px-3 py-2 text-sm"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {error ? <p className="text-sm text-error">{error}</p> : null}
        <Button type="button" size="sm" onClick={() => void save()}>
          Save reply
        </Button>
      </div>
    </section>
  );
}
