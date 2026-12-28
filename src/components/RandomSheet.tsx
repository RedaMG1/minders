"use client";

import { useState } from "react";
import { addDays, dayKey } from "@/lib/dates";
import { pickPool, pickRandom } from "@/lib/randomiser";
import { addTask, showMessage, useApp } from "@/lib/store";
import type { ChecklistItem } from "@/lib/types";
import { Icon, ModuleIcon } from "./Icon";
import { Sheet } from "./Sheet";

/** How many to pick from each module, by module id. Remembered on this device only. */
const COUNTS_KEY = "minders-random-counts";

function readCounts(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(COUNTS_KEY) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).filter(([, count]) => Number.isInteger(count) && count > 0));
  } catch {
    return {};
  }
}

type Pick = { moduleId: string; items: ChecklistItem[] };

/** Picks list items at random, with a chosen number from each module, and can plan them for a day. */
export function RandomSheet({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [counts, setCounts] = useState(readCounts);
  const [picks, setPicks] = useState<Pick[]>([]);
  if (!app) return null;
  const { state } = app;

  // Only modules with something to pick from, counting the list items of all their notes.
  const sources = [...state.modules]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((module) => {
      const items = state.notes.filter((note) => note.moduleId === module.id).flatMap((note) => note.items);
      const size = pickPool(items).length;
      return { module, items, size, count: Math.min(counts[module.id] ?? 0, size) };
    })
    .filter((source) => source.size > 0);
  const total = sources.reduce((sum, source) => sum + source.count, 0);

  function change(moduleId: string, count: number) {
    const next = { ...counts, [moduleId]: count };
    setCounts(next);
    setPicks([]);
    try {
      localStorage.setItem(COUNTS_KEY, JSON.stringify(next));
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
        {sources.map(({ module, size, count }) => (
          <div className={`pick-module t-${module.color}`} key={module.id}>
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
