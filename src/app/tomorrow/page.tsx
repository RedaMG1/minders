"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ModulePeek } from "@/components/ModulePeek";
import { ModulePickerSheet } from "@/components/ModulePickerSheet";
import { QuickAdd } from "@/components/QuickAdd";
import { TaskEditSheet } from "@/components/TaskEditSheet";
import { TabBar } from "@/components/TabBar";
import { PeekButton, TaskRow, useTaskTitle } from "@/components/TaskRow";
import { addDays, dayKey, dayMonthLong, shortDate, weekdayLong } from "@/lib/dates";
import { moveTask, setFirstTask, tasksForLater, tasksForTomorrow, toggleTask, useApp } from "@/lib/store";
import type { Task } from "@/lib/types";

function FirstThing({ task }: { task: Task }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const title = useTaskTitle(task);
  return (
    <div className="first-wrap">
      <div className="first-thing">
        <div className="first-label">
          <label className="task-check">
            <input type="checkbox" id={`task-${task.id}`} aria-label={`Mark ${title} done`} checked={task.done} onChange={() => toggleTask(task.id)} />
          </label>
          <span>
            <span className="label">First thing</span>
            {/* Like other tasks, the name edits it; a module task shows its module instead. */}
            <button
              className="task-name first-name"
              type="button"
              aria-label={task.moduleId ? undefined : `Edit ${title}`}
              onClick={() => (task.moduleId ? setOpen(!open) : setEditing(true))}
            >
              <strong>{title}</strong>
            </button>
          </span>
        </div>
        {task.moduleId && <PeekButton title={title} open={open} onToggle={() => setOpen(!open)} />}
        <button
          className="row-btn"
          type="button"
          aria-label={`Remove ${title} as first thing`}
          onClick={() => setFirstTask(task.id)}
        >
          <Icon name="star" />
        </button>
      </div>
      {task.moduleId && open && <ModulePeek moduleId={task.moduleId} />}
      {editing && <TaskEditSheet task={task} onClose={() => setEditing(false)} />}
    </div>
  );
}

export default function TomorrowPage() {
  const app = useApp();
  const [picking, setPicking] = useState(false);
  if (!app) return <div className="screen night" />;

  const { state, now } = app;
  const tomorrow = addDays(now, 1);
  const tasks = tasksForTomorrow(state.tasks, now);
  const first = tasks.find((task) => task.first);
  const others = tasks.filter((task) => !task.first && !task.onHold);
  const onHold = tasks.filter((task) => task.onHold && !task.done);
  const later = tasksForLater(state.tasks, now);

  return (
    <div className="screen night">
      <div className="status" />
      <div className="tomorrow-head">
        <svg className="stars" viewBox="0 0 124 84" aria-hidden="true">
          <path d="M88 8a26 26 0 1 0 26 34A21 21 0 0 1 88 8z" fill="var(--moon)" />
          <g fill="var(--star)">
            <circle cx="20" cy="22" r="2" />
            <circle cx="44" cy="8" r="1.5" />
            <circle cx="50" cy="44" r="1.5" />
            <circle cx="8" cy="52" r="1.5" />
            <circle cx="118" cy="14" r="1.5" />
          </g>
        </svg>
        <p className="day-label">{weekdayLong(tomorrow)}</p>
        <h1 className="day-title">{dayMonthLong(tomorrow)}</h1>
      </div>

      <div className="scroll tomorrow-body">
        {first ? (
          <FirstThing task={first} />
        ) : (
          <p className="first-empty">
            <b>Pick your first thing</b>
            Add a task below, then tap its star to choose what matters most.
          </p>
        )}

        <p className="section-label">{first ? "Also tomorrow" : "Tomorrow"}</p>
        {others.length === 0 && <p className="empty">Nothing else planned yet.</p>}
        {others.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            tag={task.moved ? "From today" : undefined}
            actions={
              <>
                <button
                  className="row-btn"
                  type="button"
                  aria-label={`Make ${task.title} the first thing`}
                  onClick={() => setFirstTask(task.id)}
                >
                  <Icon name="star" />
                </button>
                <button
                  className="row-btn"
                  type="button"
                  aria-label={`Move ${task.title} to today`}
                  onClick={() => moveTask(task.id, dayKey(now), false)}
                >
                  <Icon name="sun" />
                </button>
              </>
            }
          />
        ))}

        {onHold.length > 0 && <p className="section-label">On hold</p>}
        {onHold.map((task) => (
          <TaskRow key={task.id} task={task} />
        ))}

        {later.length > 0 && <p className="section-label">Later</p>}
        {later.map((task) => (
          <TaskRow key={task.id} task={task} tag={shortDate(new Date(`${task.day}T12:00`))} />
        ))}

        <button className="move-all" type="button" onClick={() => setPicking(true)}>
          <Icon name="grid" small />
          Add a whole module
        </button>
      </div>

      <QuickAdd id="add-tomorrow" day={dayKey(tomorrow)} placeholder="What do you want to do tomorrow?" />
      <TabBar />
      {picking && <ModulePickerSheet day={dayKey(tomorrow)} onClose={() => setPicking(false)} />}
    </div>
  );
}
