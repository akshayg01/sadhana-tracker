import { useEffect, useState } from "react";
import { useLang } from "../hooks/useLang";
import {
  FIELD_LABEL_KEYS,
  RECORD_FIELDS,
  resolveFields,
  setOverride,
  type FieldOverrides,
  type FieldVisibility,
} from "../lib/recordFields";
import Toggle from "./Toggle";

/** Switches for the daily-form items; each change saves straight away.
 *  `inherited` is what applies without `value`. `changedLabel` / `resetLabel` mark
 *  and undo the differences (used where a devotee overrides the group). */
export default function FieldSettings({
  inherited,
  value,
  onSave,
  changedLabel,
  resetLabel,
}: {
  inherited: FieldVisibility;
  value: FieldOverrides;
  onSave: (next: FieldOverrides) => Promise<void>;
  changedLabel?: string;
  resetLabel?: string;
}) {
  const { t } = useLang();
  const [overrides, setOverrides] = useState(value);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => setOverrides(value), [value]);

  const shown = resolveFields(inherited, overrides);

  async function save(next: FieldOverrides) {
    const previous = overrides;
    setOverrides(next);
    setSaving(true);
    setFailed(false);
    try {
      await onSave(next);
    } catch (e) {
      console.error(e);
      setOverrides(previous);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="divide-y divide-stone-100">
        {RECORD_FIELDS.map((f) => {
          const label = t(FIELD_LABEL_KEYS[f]);
          return (
            <div key={f} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1 text-sm font-medium text-stone-800">
                {label}
                {changedLabel && shown[f] !== inherited[f] && (
                  <span className="ml-2 text-xs font-normal text-saffron-600">{changedLabel}</span>
                )}
              </div>
              <Toggle
                checked={shown[f]}
                disabled={saving}
                label={label}
                onChange={(v) => save(setOverride(overrides, inherited, f, v))}
              />
            </div>
          );
        })}
      </div>
      {failed && <p className="mt-2 text-sm text-red-600">{t("fields.saveError")}</p>}
      {resetLabel && Object.keys(overrides).length > 0 && (
        <button className="btn-ghost mt-2 w-full !py-2 text-sm" disabled={saving} onClick={() => save({})}>
          {resetLabel}
        </button>
      )}
    </div>
  );
}
