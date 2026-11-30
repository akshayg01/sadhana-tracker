import { useCallback, useEffect, useState } from "react";
import { fetchGroup, type GroupRow } from "../lib/groups";

/** Loads the current user's group row (cover + reporting number). */
export function useGroup(groupId: string | null | undefined) {
  const [group, setGroup] = useState<GroupRow | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!groupId) {
      setGroup(null);
      return;
    }
    let active = true;
    fetchGroup(groupId).then((g) => {
      if (active) setGroup(g);
    });
    return () => {
      active = false;
    };
  }, [groupId, version]);

  return { group, reload };
}
