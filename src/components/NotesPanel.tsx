"use client";

import { useState } from "react";
import NoteEditor, { type EditingNote } from "@/components/NoteEditor";
import { NOTE_FORMAT_LABELS, type NoteFormat } from "@/lib/notes";
import { jDateTime } from "@/lib/jalali";
import { faNum } from "@/lib/fa";

type NoteRow = {
  id: string;
  format: string;
  sessionNo: number | null;
  summary: string;
  riskFlag: boolean;
  signed: boolean;
  signedAtISO: string | null;
  createdAtISO: string;
  updatedAtISO: string;
};

export default function NotesPanel({
  clientId,
  initialNotes,
  suggestedSessionNo,
}: {
  clientId: string;
  initialNotes: NoteRow[];
  /** پیش‌فرض هوشمند شمارهٔ جلسه = بزرگ‌ترین شمارهٔ ثبت‌شده + ۱ (توصیهٔ مرحله ۱: C-2) */
  suggestedSessionNo?: number;
}) {
  const [notes, setNotes] = useState<NoteRow[]>(initialNotes);
  const [editor, setEditor] = useState<{ mode: "new" } | { mode: "edit"; note: EditingNote } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function refreshList() {
    const res = await fetch(`/api/clients/${clientId}/notes`);
    const data = await res.json();
    if (res.ok && Array.isArray(data.notes)) setNotes(data.notes);
  }

  async function openNote(row: NoteRow) {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/clients/${clientId}/notes/${row.id}`);
      const data = await res.json();
      if (!res.ok) return;
      setEditor({
        mode: "edit",
        note: {
          id: data.note.id,
          format: data.note.format as NoteFormat,
          sessionNo: data.note.sessionNo,
          content: data.note.content,
          signed: data.note.signed,
        },
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* هدر و دکمهٔ یادداشت جدید */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {faNum(notes.length)} یادداشت ثبت شده — قالب‌های استاندارد: SOAP، DAP، CBT، طرحواره‌درمانی، روان‌تحلیلی، ACT
        </p>
        {!editor && (
          <button
            onClick={() => setEditor({ mode: "new" })}
            className="rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            + یادداشت جدید
          </button>
        )}
      </div>

      {toast && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{toast}</p>
      )}

      {/* ویرایشگر */}
      {editor && (
        <NoteEditor
          clientId={clientId}
          note={editor.mode === "edit" ? editor.note : null}
          suggestedSessionNo={suggestedSessionNo}
          onCancel={() => setEditor(null)}
          onSaved={async (msg) => {
            setToast(msg);
            await refreshList();
            setEditor(null);
          }}
          onDeleted={async () => {
            setToast("یادداشت حذف شد.");
            await refreshList();
            setEditor(null);
          }}
        />
      )}

      {/* فهرست یادداشت‌ها */}
      {!editor && (
        <div className="space-y-2">
          {notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
              <p className="font-bold text-slate-700">هنوز یادداشتی ثبت نشده است</p>
              <p className="mt-1 text-sm text-slate-500">
                برای هر جلسه، یادداشتی با قالب SOAP، DAP، CBT، طرحواره‌درمانی، روان‌تحلیلی یا ACT ثبت کنید.
              </p>
            </div>
          ) : (
            notes.map((n) => (
              <button
                key={n.id}
                onClick={() => openNote(n)}
                disabled={busyId === n.id}
                className={`block w-full rounded-2xl border p-4 text-start transition hover:border-cyan-400 hover:bg-cyan-50/30 ${
                  n.riskFlag ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800">
                    {NOTE_FORMAT_LABELS[n.format] ?? n.format}
                  </span>
                  {n.sessionNo !== null && (
                    <span className="text-xs font-bold text-slate-500">جلسهٔ {faNum(n.sessionNo)}</span>
                  )}
                  {n.riskFlag && (
                    <span className="rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                      نکتهٔ پرخطر
                    </span>
                  )}
                  {n.signed && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      امضاشده
                    </span>
                  )}
                  <span className="ms-auto text-[11px] text-slate-400">{jDateTime(new Date(n.createdAtISO))}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{n.summary || "—"}</p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
