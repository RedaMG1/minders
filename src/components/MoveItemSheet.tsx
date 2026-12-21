"use client";

import { moveChecklistItem, showMessage, useApp } from "@/lib/store";
import type { ChecklistItem, Note } from "@/lib/types";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

/** Moves a checklist item to another note in the same module. */
export function MoveItemSheet({ note, item, onClose }: { note: Note; item: ChecklistItem; onClose: () => void }) {
  const app = useApp();
  if (!app) return null;
  const { state } = app;
  const color = state.modules.find((module) => module.id === note.moduleId)?.color ?? "sky";
  const others = state.notes
    .filter((other) => other.moduleId === note.moduleId && other.id !== note.id)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  const name = (other: Note) => other.title.trim() || "Untitled note";

  return (
    <Sheet title="Move to another note" onClose={onClose} onSubmit={(event) => event.preventDefault()}>
      <p className="field-hint">“{item.text.trim() || "List item"}” moves to the end of the note you pick.</p>
      <div className="pick-modules">
        {others.map((other) => (
          <button
            key={other.id}
            type="button"
            className={`pick-module t-${color}`}
            onClick={() => {
              moveChecklistItem(note.id, item.id, other.id);
              showMessage(`Moved to ${name(other)}`, item.text.trim() || "List item");
              onClose();
            }}
          >
            <span className="tile">
              <Icon name="note" />
            </span>
            <span className="pick-name">
              <b>{name(other)}</b>
              <small>
                {other.items.length} {other.items.length === 1 ? "item" : "items"}
              </small>
            </span>
            <Icon name="forward" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}
