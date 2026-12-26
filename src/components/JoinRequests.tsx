import { useCallback, useEffect, useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { decideGroupJoin, fetchPendingJoins, type PendingJoin } from "../lib/groups";

/** Pending "join my group" requests the viewer can decide. Hidden when empty. */
export default function JoinRequests({ onDecided }: { onDecided?: () => void }) {
  const [requests, setRequests] = useState<PendingJoin[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchPendingJoins()
      .then(setRequests)
      .catch((e) => console.warn("Could not load join requests", e));
  }, []);

  useEffect(load, [load]);

  async function decide(r: PendingJoin, approve: boolean) {
    setBusy(r.id);
    try {
      await decideGroupJoin(r.id, approve);
      setRequests((list) => list.filter((x) => x.id !== r.id));
      onDecided?.();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not update the request.");
      load();
    } finally {
      setBusy(null);
    }
  }

  if (requests.length === 0) return null;

  return (
    <div className="card border-saffron-200 bg-saffron-50/50">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">
        <UserPlus size={18} className="text-saffron-600" /> Requests to join ({requests.length})
      </div>
      <div className="divide-y divide-saffron-100">
        {requests.map((r) => (
          <div key={r.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-stone-800">{r.full_name || r.email || "Devotee"}</div>
              <div className="truncate text-xs text-stone-500">
                → <b>{r.group_name}</b>
                {r.current_group ? ` · now in ${r.current_group}` : ""}
              </div>
            </div>
            <button
              className="btn-ghost !px-3 !py-2 text-stone-500"
              onClick={() => decide(r, false)}
              disabled={busy === r.id}
              aria-label={`Reject ${r.full_name ?? "request"}`}
            >
              <X size={18} />
            </button>
            <button
              className="btn-primary !px-3 !py-2"
              onClick={() => decide(r, true)}
              disabled={busy === r.id}
              aria-label={`Approve ${r.full_name ?? "request"}`}
            >
              <Check size={18} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
