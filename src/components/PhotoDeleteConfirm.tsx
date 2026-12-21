"use client";

import { removeNotePhoto } from "@/lib/store";
import type { NotePhoto } from "@/lib/types";

/** Asks before a photo is deleted, since its file goes too. */
export function PhotoDeleteConfirm({ photo, onDone, dark }: { photo: NotePhoto; onDone: () => void; dark?: boolean }) {
  return (
    <div className={dark ? "confirm photo-confirm dark" : "confirm photo-confirm"} role="alertdialog" aria-label="Delete this photo?">
      <p>Delete this photo? You can&apos;t undo this.</p>
      <button
        className="danger solid"
        type="button"
        onClick={() => {
          removeNotePhoto(photo);
          onDone();
        }}
      >
        Delete photo
      </button>
      <button className="ghost" type="button" onClick={onDone}>
        Keep photo
      </button>
    </div>
  );
}
