import { useEffect, useRef, useState } from "react";
import { AlarmClockCheck, BookOpen, Check, ChevronLeft, ChevronRight, Copy, GraduationCap, HandHeart, Headphones, MessageCircle, Minus, Moon, Plus, Sunrise, Trash2 } from "lucide-react";
import { addDays, dayLabel, localDateKey } from "../lib/date";
import {
  type DayDraft,
  draftFromDay,
  emptyDraft,
  hearingMinutes,
  loadDay,
  readingMinutes,
  saveDay,
} from "../lib/records";
import { targetForForm } from "../lib/dayStatus";
import { resolveTarget } from "../lib/stats";
import type { Target } from "../lib/types";
import AttendanceField from "./AttendanceField";
import TargetProgress from "./TargetProgress";
import { visibleForDay, type FieldVisibility } from "../lib/recordFields";
import { buildSadhanaMessage, whatsappUrl } from "../lib/share";
import { useLang } from "../hooks/useLang";

export default function RecordSadhana({
  userId,
  name,
  reportTo,
  fields,
  targets,
  onSaved,
}: {
  userId: string;
  name: string;
  reportTo: string | null;
  fields: FieldVisibility;
  targets: Target[] | null; // null while loading
  onSaved: () => void;
}) {
  const [date, setDate] = useState(localDateKey());
  const [draft, setDraft] = useState<DayDraft>(emptyDraft());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  // Snapshot of what's in the DB for this day; null = no record yet.
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSavedAt(null);
    loadDay(userId, date).then((day) => {
      if (active) {
        const d = draftFromDay(day);
        setDraft(d);
        setSavedSnapshot(day.record ? JSON.stringify(d) : null);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [userId, date]);

  const isToday = date === localDateKey();

  async function save() {
    setSaving(true);
    try {
      await saveDay(userId, date, draft);
      setSavedAt(Date.now());
      setSavedSnapshot(JSON.stringify(draft));
      onSaved();
    } catch (e) {
      alert(t("record.saveError"));
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  // Share only what's actually saved, so the WhatsApp report matches the app.
  const canShare = savedSnapshot !== null && savedSnapshot === JSON.stringify(draft);
  // Based on what's saved, not the live draft, so clearing a field doesn't make it vanish.
  const show = visibleForDay(fields, savedSnapshot ? (JSON.parse(savedSnapshot) as DayDraft) : null);
  // The target that applied on this date, for the items on the form.
  const target = targets && targetForForm(resolveTarget(date, targets), show);
  const minutesLabel = (n: number, goal: number | undefined) =>
    goal ? t("target.ofMinutes", { n, target: goal }) : t("record.minUnit", { n });
  const message = buildSadhanaMessage(name, date, draft, show);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function setRounds(n: number) {
    setDraft((d) => ({ ...d, rounds: Math.max(0, n) }));
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-44 pt-4">
      {/* Date nav */}
      <div className="mb-4 flex items-center justify-between">
        <button className="btn-ghost !px-3" onClick={() => setDate(addDays(date, -1))} aria-label={t("record.prevDay")}>
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <div className="text-lg font-bold text-stone-900">{dayLabel(date)}</div>
          <div className="text-xs text-stone-400">{date}</div>
        </div>
        <button
          className="btn-ghost !px-3 disabled:opacity-30"
          onClick={() => setDate(addDays(date, 1))}
          disabled={isToday}
          aria-label={t("record.nextDay")}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-stone-400">{t("common.loading")}</div>
      ) : (
        <div className="space-y-4">
          {target && (
            <TargetProgress
              target={target}
              done={{
                japa_rounds: draft.rounds,
                reading_minutes: readingMinutes(draft),
                hearing_minutes: hearingMinutes(draft),
              }}
            />
          )}

          {/* Wake up time */}
          {show.wake && (
            <TimeField
              icon={<Sunrise size={18} className="text-saffron-600" />}
              label={t("record.wakeTime")}
              value={draft.wakeTime}
              presets={["04:30", "05:00", "05:30", "06:00"]}
              onChange={(v) => setDraft((d) => ({ ...d, wakeTime: v }))}
            />
          )}

          {/* Mangal Arati */}
          {show.mangalArati && (
            <AttendanceField
              icon="🪔"
              label={t("record.mangalArati")}
              value={draft.mangalArati}
              onChange={(v) => setDraft((d) => ({ ...d, mangalArati: v }))}
            />
          )}

          {/* Japa */}
          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-semibold text-stone-800">🪷 {t("record.japaRounds")}</span>
              <span className="text-2xl font-bold tabular-nums text-saffron-700">
                {draft.rounds}
                {!!target?.japa_rounds && (
                  <span className="text-base font-medium text-stone-400"> / {target.japa_rounds}</span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button className="btn-ghost h-14 flex-1" onClick={() => setRounds(draft.rounds - 1)}>
                <Minus size={22} />
              </button>
              <button className="btn-primary h-14 flex-1" onClick={() => setRounds(draft.rounds + 1)}>
                <Plus size={22} />
              </button>
            </div>
            <div className="mt-3 flex gap-2">
              {[16, 25, 32, 64].map((n) => (
                <button key={n} className="btn-ghost flex-1 !py-2 text-sm" onClick={() => setRounds(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* When the 16 rounds were finished */}
          {show.japaFinish && (
            <TimeField
              icon={<AlarmClockCheck size={18} className="text-saffron-600" />}
              label={t("record.japaFinish")}
              value={draft.japaFinishTime}
              presets={["07:30", "10:00", "12:00", "14:30"]}
              onChange={(v) => setDraft((d) => ({ ...d, japaFinishTime: v }))}
            />
          )}

          {/* Guru Puja */}
          {show.guruPuja && (
            <AttendanceField
              icon="🌸"
              label={t("record.guruPuja")}
              value={draft.guruPuja}
              onChange={(v) => setDraft((d) => ({ ...d, guruPuja: v }))}
            />
          )}

          {/* Reading */}
          {show.reading && (
            <SessionList
              icon={<BookOpen size={18} className="text-saffron-600" />}
              title={t("record.reading")}
              addLabel={t("record.addReading")}
              totalLabel={minutesLabel(readingMinutes(draft), target?.reading_minutes)}
              rows={draft.reading.map((r) => ({ name: r.book_title, minutes: r.minutes }))}
              placeholder={t("record.bookTitle")}
              onChange={(rows) =>
                setDraft((d) => ({
                  ...d,
                  reading: rows.map((x) => ({ book_title: x.name, minutes: x.minutes })),
                }))
              }
            />
          )}

          {/* Hearing */}
          {show.hearing && (
            <SessionList
              icon={<Headphones size={18} className="text-saffron-600" />}
              title={t("record.hearing")}
              addLabel={t("record.addHearing")}
              totalLabel={minutesLabel(hearingMinutes(draft), target?.hearing_minutes)}
              rows={draft.hearing.map((h) => ({ name: h.lecture_title, minutes: h.minutes }))}
              placeholder={t("record.lectureTitle")}
              onChange={(rows) =>
                setDraft((d) => ({
                  ...d,
                  hearing: rows.map((x) => ({ lecture_title: x.name, minutes: x.minutes })),
                }))
              }
            />
          )}

          {/* Services done */}
          {show.services && (
            <div className="card">
              <label className="label flex items-center gap-2">
                <HandHeart size={18} className="text-saffron-600" /> {t("record.services")}
              </label>
              <textarea
                className="field min-h-[56px] resize-y"
                placeholder={t("record.servicesPlaceholder")}
                value={draft.services}
                onChange={(e) => setDraft((d) => ({ ...d, services: e.target.value }))}
              />
            </div>
          )}

          {/* School / college studies */}
          {show.studies && (
            <div className="card">
              <label className="label flex items-center gap-2">
                <GraduationCap size={18} className="text-saffron-600" /> {t("record.studies")}
              </label>
              <textarea
                className="field min-h-[56px] resize-y"
                placeholder={t("record.studiesPlaceholder")}
                value={draft.studies}
                onChange={(e) => setDraft((d) => ({ ...d, studies: e.target.value }))}
              />
            </div>
          )}

          {/* Sleep time */}
          {show.sleep && (
            <TimeField
              icon={<Moon size={18} className="text-saffron-600" />}
              label={t("record.sleepTime")}
              value={draft.sleepTime}
              presets={["21:00", "21:30", "22:00", "22:30"]}
              onChange={(v) => setDraft((d) => ({ ...d, sleepTime: v }))}
            />
          )}

          {/* Reflection */}
          {show.reflection && (
            <div className="card">
              <label className="label">{t("record.reflection")}</label>
              <textarea
                className="field min-h-[72px] resize-y"
                placeholder={t("record.reflectionPlaceholder")}
                value={draft.reflection}
                onChange={(e) => setDraft((d) => ({ ...d, reflection: e.target.value }))}
              />
            </div>
          )}
        </div>
      )}

      {/* Sticky save bar */}
      {!loading && (
        <div className="fixed inset-x-0 bottom-[calc(3.75rem_+_env(safe-area-inset-bottom))] z-10 border-t border-stone-200 bg-white p-3">
          <div className="mx-auto max-w-md">
            {canShare ? (
              <div className="flex gap-2">
                <a
                  className="btn flex-1 bg-[#25D366] text-lg text-white hover:bg-[#1ebe5b]"
                  href={whatsappUrl(reportTo ?? "", message)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={20} /> {savedAt ? t("record.savedSend") : t("record.sendWhatsapp")}
                </a>
                <button className="btn-ghost !px-4" onClick={copyMessage} aria-label={t("record.copyReport")}>
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
            ) : (
              <button className="btn-primary w-full text-lg" onClick={save} disabled={saving}>
                {saving ? t("record.saving") : t("record.save")}
              </button>
            )}
            {canShare && !reportTo && (
              <a href="#/profile" className="mt-1 block text-center text-xs text-stone-400 underline">
                {t("record.addNumberHint")}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** "05:30" → "5:30 AM". Returns "" for blank/invalid so callers show a placeholder. */
function formatTime12(hhmm: string): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h < 12 ? "AM" : "PM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

/** Thumb-friendly time field: a big tappable display that opens the device's
 *  native time picker, plus a row of common quick-pick presets. The native
 *  <input type="time"> is overlaid invisibly so mobile gets its wheel picker;
 *  showPicker() covers desktop where a click alone wouldn't open the dropdown. */
function TimeField({
  icon,
  label,
  value,
  presets,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  presets: string[];
  onChange: (v: string) => void;
}) {
  const { t } = useLang();
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    const el = inputRef.current;
    if (!el) return;
    try {
      el.showPicker?.();
    } catch {
      el.focus();
    }
  }

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-semibold text-stone-800">
          {icon} {label}
        </span>
        <div className="relative" onClick={openPicker}>
          <div className="min-w-[6rem] rounded-xl bg-stone-100 px-4 py-2 text-center text-xl font-bold tabular-nums text-saffron-700">
            {value ? (
              formatTime12(value)
            ) : (
              <span className="text-base font-medium text-stone-400">{t("record.setTime")}</span>
            )}
          </div>
          <input
            ref={inputRef}
            type="time"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={label}
          />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`btn-ghost !py-2 !px-1 whitespace-nowrap text-sm ${
              value === p ? "!bg-saffron-100 !text-saffron-700" : ""
            }`}
          >
            {formatTime12(p)}
          </button>
        ))}
      </div>
    </div>
  );
}

interface Row {
  name: string;
  minutes: number;
}

function SessionList({
  icon,
  title,
  addLabel,
  totalLabel,
  rows,
  placeholder,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  addLabel: string;
  totalLabel: string;
  rows: Row[];
  placeholder: string;
  onChange: (rows: Row[]) => void;
}) {
  const { t } = useLang();
  function update(i: number, patch: Partial<Row>) {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 font-semibold text-stone-800">
          {icon} {title}
        </span>
        <span className="text-sm text-stone-400">{totalLabel}</span>
      </div>

      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex gap-2">
            <input
              className="field flex-1"
              placeholder={placeholder}
              value={r.name}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            <input
              className="field w-20 text-center"
              inputMode="numeric"
              placeholder={t("record.minShort")}
              value={r.minutes || ""}
              onChange={(e) => update(i, { minutes: parseInt(e.target.value) || 0 })}
            />
            <button
              className="btn-ghost !px-3"
              onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
              aria-label={t("common.remove")}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      <button
        className="btn-ghost mt-2 w-full !py-2 text-sm"
        onClick={() => onChange([...rows, { name: "", minutes: 0 }])}
      >
        <Plus size={16} /> {addLabel}
      </button>
    </div>
  );
}
