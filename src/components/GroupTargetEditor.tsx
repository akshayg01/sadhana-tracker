import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useLang } from "../hooks/useLang";
import { localDateKey } from "../lib/date";
import { saveGroupTarget } from "../lib/groups";
import { fetchTargets } from "../lib/progress";
import { resolveTarget, type TargetValues } from "../lib/stats";
import type { Target } from "../lib/types";

const FIELDS = [
  { key: "japa_rounds", label: "record.japaRounds", minutes: false },
  { key: "reading_minutes", label: "record.reading", minutes: true },
  { key: "hearing_minutes", label: "record.hearing", minutes: true },
] as const;

/** Coordinator form for the group's own target. Takes effect from today. */
export default function GroupTargetEditor({ groupId, onSaved }: { groupId: string; onSaved: () => void }) {
  const { t } = useLang();
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [form, setForm] = useState<Record<keyof TargetValues, string> | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  function show(list: Target[]) {
    const v = resolveTarget(localDateKey(), list);
    setTargets(list);
    setForm({
      japa_rounds: String(v.japa_rounds),
      reading_minutes: String(v.reading_minutes),
      hearing_minutes: String(v.hearing_minutes),
    });
  }

  useEffect(() => {
    let active = true;
    setForm(null);
    // No user id: a coordinator's personal target must not show up as the group's.
    fetchTargets(null, groupId)
      .then((list) => active && show(list))
      .catch(() => active && setState("failed"));
    return () => {
      active = false;
    };
  }, [groupId]);

  async function save(values: TargetValues | null) {
    setState("saving");
    try {
      await saveGroupTarget(groupId, localDateKey(), values);
      show(await fetchTargets(null, groupId));
      setState("saved");
      setTimeout(() => setState("idle"), 2000);
      onSaved();
    } catch (e) {
      console.error(e);
      setState("failed");
    }
  }

  const today = localDateKey();
  const current = targets && resolveTarget(today, targets);
  const standard = targets && resolveTarget(today, targets.filter((x) => !x.group_id));
  const differs = current && standard && FIELDS.some((f) => current[f.key] !== standard[f.key]);
  const valid = form && FIELDS.every((f) => /^\d{1,4}$/.test(form[f.key].trim()));

  return (
    <div>
      <div className="text-sm font-semibold text-stone-700">🎯 {t("target.groupTitle")}</div>
      <p className="mb-2 mt-1 text-xs text-stone-400">{t("target.groupDesc")}</p>
      {form && (
        <>
          <div className="grid grid-cols-3 items-end gap-2">
            {FIELDS.map((f) => (
              <label key={f.key} className="text-xs text-stone-500">
                {t(f.label)}
                {f.minutes && ` (${t("record.minShort")})`}
                <input
                  className="field mt-1 !px-1 text-center"
                  inputMode="numeric"
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button
            className="btn-primary mt-2 w-full !py-2.5"
            disabled={!valid || state === "saving"}
            onClick={() =>
              save({
                japa_rounds: Number(form.japa_rounds),
                reading_minutes: Number(form.reading_minutes),
                hearing_minutes: Number(form.hearing_minutes),
              })
            }
          >
            {state === "saved" ? <Check size={18} /> : t("target.save")}
          </button>
          {differs && standard && (
            <button className="btn-ghost mt-2 w-full !py-2 text-sm" disabled={state === "saving"} onClick={() => save(null)}>
              {t("target.useDefault")} ({standard.japa_rounds} / {standard.reading_minutes} / {standard.hearing_minutes})
            </button>
          )}
        </>
      )}
      {state === "failed" && <p className="mt-2 text-sm text-red-600">{t("fields.saveError")}</p>}
    </div>
  );
}
