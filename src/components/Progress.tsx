import { useEffect, useMemo, useState } from "react";
import { BookOpen, Flame, Headphones, MessageCircle, Target as TargetIcon, Trophy } from "lucide-react";
import { addDays, dayLabel, localDateKey } from "../lib/date";
import { buildWeeklyMessage, whatsappUrl } from "../lib/share";
import { fetchTargets, fetchTotals } from "../lib/progress";
import {
  computeStreaks,
  type DayTotals,
  metJapaTarget,
  resolveTarget,
  summarizeDays,
  weekDays,
} from "../lib/stats";
import type { Target } from "../lib/types";
import MonthCalendar from "./MonthCalendar";
import { useLang } from "../hooks/useLang";

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export default function Progress({
  userId,
  groupId,
  name,
  reportTo,
}: {
  userId: string;
  groupId: string | null;
  name: string;
  reportTo: string | null;
}) {
  const today = localDateKey();
  const [totals, setTotals] = useState<Map<string, DayTotals>>(new Map());
  const [targets, setTargets] = useState<Target[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const { t } = useLang();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const from = addDays(today, -400);
    Promise.all([fetchTotals(userId, from, today), fetchTargets(userId, groupId)])
      .then(([t, tg]) => {
        if (active) {
          setTotals(t);
          setTargets(tg);
          setLoading(false);
        }
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [userId, groupId, today]);

  const streaks = useMemo(() => computeStreaks(totals, targets, today), [totals, targets, today]);
  const week = useMemo(() => weekDays(today), [today]);
  const weekSummary = useMemo(() => summarizeDays(week, totals, targets), [week, totals, targets]);
  const weekTarget = resolveTarget(today, targets);

  if (loading) {
    return <div className="py-20 text-center text-stone-400">{t("progress.loading")}</div>;
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4 px-4 pb-24 pt-4">
      {/* Streak stats */}
      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<Flame size={18} className="text-orange-600" />} value={streaks.current} label={t("progress.dayStreak")} />
        <Stat icon={<Trophy size={18} className="text-amber-600" />} value={streaks.longest} label={t("progress.bestStreak")} />
        <Stat icon={<TargetIcon size={18} className="text-emerald-600" />} value={`${weekSummary.daysMet}/7`} label={t("progress.thisWeek")} />
      </div>

      {/* Weekly summary */}
      <div className="card">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-semibold text-stone-800">{t("progress.thisWeek")}</span>
          <span className="text-xs text-stone-400">{t("progress.targetPerDay", { n: weekTarget.japa_rounds })}</span>
        </div>

        <div className="mb-4 grid grid-cols-7 gap-1.5">
          {week.map((d, i) => {
            const t = totals.get(d);
            const met = t && metJapaTarget(t.rounds, resolveTarget(d, targets).japa_rounds);
            const pct = Math.min(100, t ? (t.rounds / Math.max(1, weekTarget.japa_rounds)) * 100 : 0);
            const isFuture = d > today;
            return (
              <div key={d} className="flex flex-col items-center gap-1">
                <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-stone-100">
                  {!isFuture && (
                    <div
                      className={`w-full rounded-lg transition-all ${met ? "bg-orange-500" : "bg-orange-200"}`}
                      style={{ height: `${pct}%` }}
                    />
                  )}
                </div>
                <span className={`text-xs ${d === today ? "font-bold text-orange-600" : "text-stone-400"}`}>
                  {WEEKDAY_LABELS[i]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-stone-100 pt-3 text-center">
          <Mini icon={<Flame size={14} />} value={weekSummary.rounds} label={t("progress.rounds")} />
          <Mini icon={<BookOpen size={14} />} value={`${weekSummary.readingMinutes}m`} label={t("progress.reading")} />
          <Mini icon={<Headphones size={14} />} value={`${weekSummary.hearingMinutes}m`} label={t("progress.hearing")} />
        </div>

        <a
          className="btn mt-3 w-full bg-[#25D366] text-white hover:bg-[#1ebe5b]"
          href={whatsappUrl(
            reportTo ?? "",
            buildWeeklyMessage(name, week[0], week[6], weekSummary, weekTarget.japa_rounds)
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} /> {t("progress.shareWeek")}
        </a>
      </div>

      {/* Calendar history */}
      <MonthCalendar
        totalsByDate={totals}
        targets={targets}
        selectedDate={selected}
        onSelectDay={setSelected}
      />

      {/* Selected-day detail */}
      {selected && (
        <div className="card">
          <div className="mb-2 font-semibold text-stone-800">{dayLabel(selected)}</div>
          {totals.get(selected) ? (
            <DayDetail day={totals.get(selected)!} target={resolveTarget(selected, targets)} />
          ) : (
            <p className="text-sm text-stone-400">{t("progress.noEntry")}</p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="card flex flex-col items-center gap-1 !p-3 text-center">
      {icon}
      <span className="text-2xl font-bold tabular-nums text-stone-900">{value}</span>
      <span className="text-xs text-stone-400">{label}</span>
    </div>
  );
}

function Mini({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="flex items-center gap-1 text-base font-bold text-stone-800">
        <span className="text-stone-400">{icon}</span>
        {value}
      </span>
      <span className="text-xs text-stone-400">{label}</span>
    </div>
  );
}

/** "✓" when met, "/ 30m" when not, nothing without a target. */
function minuteMark(done: number, target: number): string {
  if (target <= 0) return "";
  return done >= target ? "✓" : `/ ${target}m`;
}

function DayDetail({ day, target }: { day: DayTotals; target: ReturnType<typeof resolveTarget> }) {
  const met = metJapaTarget(day.rounds, target.japa_rounds);
  return (
    <div className="grid grid-cols-3 gap-3 text-center">
      <div>
        <div className="text-xl font-bold text-orange-700">{day.rounds}</div>
        <div className={`text-xs ${met ? "text-emerald-600" : "text-stone-400"}`}>
          rounds {met ? "✓" : `/ ${target.japa_rounds}`}
        </div>
      </div>
      <div>
        <div className="text-xl font-bold text-stone-800">{day.reading_minutes}m</div>
        <div className={`text-xs ${target.reading_minutes > 0 && day.reading_minutes >= target.reading_minutes ? "text-emerald-600" : "text-stone-400"}`}>
          reading {minuteMark(day.reading_minutes, target.reading_minutes)}
        </div>
      </div>
      <div>
        <div className="text-xl font-bold text-stone-800">{day.hearing_minutes}m</div>
        <div className={`text-xs ${target.hearing_minutes > 0 && day.hearing_minutes >= target.hearing_minutes ? "text-emerald-600" : "text-stone-400"}`}>
          hearing {minuteMark(day.hearing_minutes, target.hearing_minutes)}
        </div>
      </div>
    </div>
  );
}
