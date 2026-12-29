"use client";

import { useState } from "react";
import { addDays, dayKey } from "@/lib/dates";
import { pickPool, pickRandom } from "@/lib/randomiser";
import { addTask, showMessage, useApp } from "@/lib/store";
import type { ChecklistItem, Note } from "@/lib/types";
import { Icon, ModuleIcon } from "./Icon";
import { Sheet } from "./Sheet";

/** How many to pick from each module, by module id. Remembered on this device only. */
const COUNTS_KEY = "minders-random-counts";
/** Ids of the notes left out, so a new note takes part by default. Remembered on this device only. */
const SKIPPED_KEY = "minders-random-skipped";

function readCounts(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(COUNTS_KEY) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).filter(([, count]) => Number.isInteger(count) && count > 0));
  } catch {
    return {};
  }
}

function readSkipped(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SKIPPED_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

const hasItems = (note: Note) => note.items.some((item) => item.text.trim());

type Pick = { moduleId: string; items: ChecklistItem[] };

/** Picks list items at random, with a chosen number from each module and from the notes chosen in it, and can plan them for a day. */
export function RandomSheet({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [counts, setCounts] = useState(readCounts);
  const [skipped, setSkipped] = useState(readSkipped);
  const [openId, setOpenId] = useState<string | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);
  if (!app) return null;
  const { state } = app;

  // Only modules with something to pick from. Items come from the notes that aren't left out.
  const sources = [...state.modules]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((module) => {
      const notes = state.notes
        .filter((note) => note.moduleId === module.id && hasItems(note))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
      const chosen = notes.filter((note) => !skipped.includes(note.id));
      const items = chosen.flatMap((note) => note.items);
      const size = pickPool(items).length;
      return { module, notes, chosen, items, size, count: Math.min(counts[module.id] ?? 0, size) };
    })
    .filter((source) => source.notes.length > 0);
  const total = sources.reduce((sum, source) => sum + source.count, 0);

  function change(moduleId: string, count: number) {
    const next = { ...counts, [moduleId]: count };
    setCounts(next);
    setPicks([]);
    try {
      localStorage.setItem(COUNTS_KEY, JSON.stringify(next));
    } catch {}
  }

  function toggleNote(noteId: string) {
    const next = skipped.includes(noteId) ? skipped.filter((id) => id !== noteId) : [...skipped, noteId];
    setSkipped(next);
    setPicks([]);
    try {
      localStorage.setItem(SKIPPED_KEY, JSON.stringify(next));
    } catch {}
  }

  function pick() {
    setPicks(
      sources
        .filter((source) => source.count > 0)
        .map(({ module, items, count }) => {
          const previous = picks.find((entry) => entry.moduleId === module.id)?.items.map((item) => item.id);
          const ids = pickRandom(items, previous, count);
          return { moduleId: module.id, items: items.filter((item) => ids.includes(item.id)) };
        }),
    );
  }

  function plan(offset: 0 | 1) {
    const items = picks.flatMap((entry) => entry.items);
    const day = dayKey(addDays(new Date(), offset));
    items.forEach((item) => addTask(item.text.trim(), day));
    showMessage(offset ? "Added to tomorrow" : "Added to today", `${items.length} ${items.length === 1 ? "task" : "tasks"}`);
    onClose();
  }

  return (
    <Sheet
      title="Random pick"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        if (total) pick();
      }}
    >
      {sources.length === 0 ? (
        <p className="empty">
          <b>Nothing to pick from yet</b>
          Add list items to a note first.
        </p>
      ) : (
        <p className="field-hint">Choose how many to pick from each module.</p>
      )}
      <div className="pick-modules">
        {sources.map(({ module, notes, chosen, size, count }) => (
          <div className={`pick-module random-source t-${module.color}`} key={module.id}>
            <span className="tile">
              <ModuleIcon name={module.icon} />
            </span>
            <span className="pick-name">
              <b>{module.name}</b>
              <small>
                {size} to pick from
              </small>
            </span>
            <span className="stepper">
              <button type="button" aria-label={`Fewer from ${module.name}`} disabled={count === 0} onClick={() => change(module.id, count - 1)}>
                −
              </button>
              <output className="random-count" data-module={module.name}>
                {count}
              </output>
              <button type="button" aria-label={`More from ${module.name}`} disabled={count === size} onClick={() => change(module.id, count + 1)}>
                +
              </button>
            </span>
            {notes.length > 1 && (
              <button
                className="random-notes-btn"
                type="button"
                aria-label={`Choose notes in ${module.name}`}
                aria-expanded={openId === module.id}
                onClick={() => setOpenId(openId === module.id ? null : module.id)}
              >
                <Icon name="note" small />
                {chosen.length === notes.length ? `All ${notes.length} notes` : `${chosen.length} of ${notes.length} notes`}
                <Icon name="forward" small />
              </button>
            )}
            {notes.length > 1 && openId === module.id && (
              <div className="random-notes">
                {notes.map((note) => {
                  const title = note.title.trim() || "Untitled note";
                  return (
                    <label key={note.id}>
                      <input type="checkbox" aria-label={`Pick from ${title}`} checked={!skipped.includes(note.id)} onChange={() => toggleNote(note.id)} />
                      <span>{title}</span>
                      <small>{note.items.filter((item) => item.text.trim() && !item.done).length} left</small>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {picks.length > 0 && (
        <div className="random-result" role="status">
          {picks.map((entry) => (
            <div key={entry.moduleId}>
              <p className="section-label">{state.modules.find((module) => module.id === entry.moduleId)?.name}</p>
              <ul>
                {entry.items.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="random-plan">
            <button className="randomiser-btn" type="button" onClick={() => plan(0)}>
              <Icon name="sun" small />
              Add to today
            </button>
            <button className="randomiser-btn" type="button" onClick={() => plan(1)}>
              <Icon name="moon" small />
              Add to tomorrow
            </button>
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <button className="primary" type="submit" disabled={!total}>
          {picks.length > 0 ? "Pick again" : total ? `Pick ${total} at random` : "Pick at random"}
        </button>
      )}
    </Sheet>
  );
}
