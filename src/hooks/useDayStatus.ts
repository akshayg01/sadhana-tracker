import { useCallback, useEffect, useState } from "react";
import { localDateKey } from "../lib/date";
import { saveDayStatus, targetForForm } from "../lib/dayStatus";
import { fetchTotals } from "../lib/progress";
import type { FieldVisibility } from "../lib/recordFields";
import { resolveTarget } from "../lib/stats";
import type { Target } from "../lib/types";

/** Keeps the on-device day status (used by reminders) in step with the server.
 *  Call the returned function after saving a day. */
export function useDayStatus(userId: string | undefined, targets: Target[] | null, fields: FieldVisibility) {
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const { reading, hearing } = fields;

  useEffect(() => {
    if (!userId || !targets) return;
    let active = true;
    const date = localDateKey();
    fetchTotals(userId, date, date)
      .then((totals) => {
        if (!active) return;
        const day = totals.get(date);
        saveDayStatus({
          date,
          target: targetForForm(resolveTarget(date, targets), { ...fields, reading, hearing }),
          done: day
            ? { japa_rounds: day.rounds, reading_minutes: day.reading_minutes, hearing_minutes: day.hearing_minutes }
            : null,
        });
      })
      .catch((e) => console.warn("Could not refresh reminder status", e));
    return () => {
      active = false;
    };
    // `fields` is rebuilt each render; only these two parts of it matter here.
  }, [userId, targets, reading, hearing, version]);

  return refresh;
}
