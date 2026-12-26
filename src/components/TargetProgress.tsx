import { Check } from "lucide-react";
import { useLang } from "../hooks/useLang";
import type { TargetValues } from "../lib/stats";

/** The day's target next to what's filled so far. Items without a target are left out. */
export default function TargetProgress({ target, done }: { target: TargetValues; done: TargetValues }) {
  const { t } = useLang();
  const items = [
    { key: "japa_rounds", icon: "🪷", label: t("progress.rounds") },
    { key: "reading_minutes", icon: "📖", label: `${t("record.reading")} (${t("record.minShort")})` },
    { key: "hearing_minutes", icon: "🎧", label: `${t("record.hearing")} (${t("record.minShort")})` },
  ] as const;
  const shown = items.filter((i) => target[i.key] > 0);
  if (shown.length === 0) return null;

  return (
    <div className="card !p-3">
      <div className="mb-2 text-sm font-semibold text-stone-800">🎯 {t("target.title")}</div>
      <div className="flex gap-2">
        {shown.map((i) => {
          const met = done[i.key] >= target[i.key];
          return (
            <div key={i.key} className={`min-w-0 flex-1 rounded-xl px-1 py-2 text-center ${met ? "bg-emerald-50" : "bg-stone-50"}`}>
              <div className={`flex items-center justify-center gap-1 font-bold tabular-nums ${met ? "text-emerald-700" : "text-stone-800"}`}>
                <span className="text-sm">{i.icon}</span>
                {done[i.key]}/{target[i.key]}
                {met && <Check size={14} />}
              </div>
              <div className="text-xs text-stone-500">{i.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
