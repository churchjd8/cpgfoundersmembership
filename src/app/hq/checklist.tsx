"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { addItem, logMetric, removeItem, syncNotes, toggleItem } from "./actions";

export type HqItem = { id: string; text: string; owner: string; link: string | null; done: boolean };

export function Checklist({ items, owner, placeholder }: { items: HqItem[]; owner: "jeff" | "joshua"; placeholder: string }) {
  const [optimistic, setOptimistic] = useOptimistic(items, (state, change: { id: string; done: boolean }) =>
    state.map((i) => (i.id === change.id ? { ...i, done: change.done } : i)),
  );
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const open = optimistic.filter((i) => !i.done);
  const done = optimistic.filter((i) => i.done);

  const row = (i: HqItem) => (
    <li key={i.id} className="group flex items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={i.done}
        onChange={(e) => {
          const next = e.target.checked;
          startTransition(async () => {
            setOptimistic({ id: i.id, done: next });
            await toggleItem(i.id, next);
          });
        }}
        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
        aria-label={i.text}
      />
      <span className={`flex-1 text-sm leading-snug ${i.done ? "text-muted line-through" : ""}`}>
        {i.text}
        {i.link ? (
          <a href={i.link} target="_blank" rel="noreferrer" className="ml-2 text-accent underline">
            open
          </a>
        ) : null}
      </span>
      <button
        onClick={() => startTransition(() => removeItem(i.id))}
        className="text-xs text-muted opacity-0 transition group-hover:opacity-100 hover:text-red-600"
        aria-label="Remove item"
      >
        remove
      </button>
    </li>
  );

  return (
    <div>
      {open.length === 0 ? <p className="py-2 text-sm text-muted">Nothing open. You are all caught up.</p> : null}
      <ul className="divide-y divide-border">{open.map(row)}</ul>
      <form
        ref={formRef}
        action={async (fd) => {
          await addItem(fd);
          formRef.current?.reset();
        }}
        className="mt-3 flex gap-2"
      >
        <input type="hidden" name="owner" value={owner} />
        <input
          name="text"
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button className="rounded-lg bg-foreground px-3 py-2 text-sm font-medium text-white">Add</button>
      </form>
      {done.length ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-muted">Done ({done.length})</summary>
          <ul className="divide-y divide-border">{done.map(row)}</ul>
        </details>
      ) : null}
    </div>
  );
}

export function SyncButton() {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-3">
      <button
        onClick={() => startTransition(async () => setMsg(await syncNotes()))}
        disabled={pending}
        className="rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {pending ? "Syncing…" : "Sync call notes"}
      </button>
      {msg ? <span className="text-xs text-muted">{msg}</span> : null}
    </span>
  );
}

/** Small "update the number" control on a marketing card. */
export function MetricUpdate({ metric, current }: { metric: string; current: number | null }) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-muted underline hover:text-accent">
        Update number
      </button>
    );
  }
  return (
    <form
      ref={formRef}
      action={async (fd) => {
        await logMetric(fd);
        setOpen(false);
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="metric" value={metric} />
      <input
        name="value"
        inputMode="numeric"
        autoFocus
        placeholder={current ? String(current) : "Today's number"}
        className="w-28 rounded-lg border border-border bg-white px-2 py-1 text-sm outline-none focus:border-accent"
      />
      <button className="rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium text-white">Save</button>
      <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted">
        Cancel
      </button>
    </form>
  );
}
