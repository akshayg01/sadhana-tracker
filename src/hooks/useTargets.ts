import { useCallback, useEffect, useState } from "react";
import { fetchTargets } from "../lib/progress";
import type { Target } from "../lib/types";

/** The devotee's targets: personal, their group's and the recommended ones.
 *  Pass groupId undefined while the profile is still loading. */
export function useTargets(userId: string | undefined, groupId: string | null | undefined) {
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!userId || groupId === undefined) {
      setTargets(null);
      return;
    }
    let active = true;
    fetchTargets(userId, groupId)
      .then((t) => active && setTargets(t))
      .catch((e) => console.warn("Could not load targets", e));
    return () => {
      active = false;
    };
  }, [userId, groupId, version]);

  return { targets, reload };
}
