"use client";

import { useState, type FormEvent } from "react";
import { dayKey } from "@/lib/dates";
import { moveTask, setTaskTitle } from "@/lib/store";
import type { Task } from "@/lib/types";
import { Sheet } from "./Sheet";

/** Renames a task, or moves it to another day, such as a date weeks ahead. */
export function TaskEditSheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [day, setDay] = useState(task.day);
  const today = dayKey(new Date());
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(day);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !validDay) return;
    setTaskTitle(task.id, title);
    if (day !== task.day) moveTask(task.id, day, false);
    onClose();
  }

  return (
    <Sheet title="Edit task" onClose={onClose} onSubmit={submit}>
      <label className="field">
        <span>Task</span>
        <input
          className="text-field"
          id="task-name"
          type="text"
          value={title}
          maxLength={160}
          autoFocus
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Day</span>
        <input
          className="text-field"
          id="task-day"
          type="date"
          value={day}
          min={task.day < today ? task.day : today}
          onChange={(event) => setDay(event.target.value)}
        />
        <small className="field-hint">Pick a later date and it shows up on that day.</small>
      </label>
      <button className="primary" type="submit" disabled={!title.trim() || !validDay}>
        Save
      </button>
    </Sheet>
  );
}
