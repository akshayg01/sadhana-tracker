import { useCallback, useEffect, useState } from "react";
import { Clock, Send } from "lucide-react";
import {
  cancelGroupJoin,
  fetchGroups,
  fetchMyPendingJoin,
  requestGroupJoin,
  type GroupRow,
  type JoinRequest,
} from "../lib/groups";

/** List of groups a devotee can ask to join; a coordinator/admin approves. */
export default function JoinGroup({ userId, currentGroupId }: { userId: string; currentGroupId: string | null }) {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [pending, setPending] = useState<JoinRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [all, mine] = await Promise.all([fetchGroups(), fetchMyPendingJoin(userId)]);
    setGroups(all.filter((g) => !g.is_default && g.id !== currentGroupId));
    setPending(mine);
    setLoading(false);
  }, [userId, currentGroupId]);

  useEffect(() => {
    load();
  }, [load]);

  async function request(g: GroupRow) {
    setBusy(true);
    try {
      await requestGroupJoin(g.id);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not send the request.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!pending) return;
    setBusy(true);
    try {
      await cancelGroupJoin(pending.id);
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="py-6 text-center text-sm text-stone-400">Loading groups…</div>;
  if (groups.length === 0) return <p className="px-1 py-2 text-sm text-stone-400">No other groups yet.</p>;

  const pendingGroup = pending && groups.find((g) => g.id === pending.group_id);

  return (
    <div className="space-y-2">
      {pending && (
        <div className="card flex items-center gap-3 border-saffron-200 bg-saffron-50">
          <Clock size={20} className="shrink-0 text-saffron-600" />
          <div className="min-w-0 flex-1 text-sm text-stone-700">
            Request sent to <b>{pendingGroup?.name ?? "a group"}</b>. A coordinator will approve it soon.
          </div>
          <button className="btn-ghost !px-3 !py-2 text-sm" onClick={cancel} disabled={busy}>
            Cancel
          </button>
        </div>
      )}
      <div className="card !p-2">
        {groups.map((g) => {
          const isPending = pending?.group_id === g.id;
          return (
            <div key={g.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
              {g.cover_url ? (
                <img src={g.cover_url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-saffron-50 text-lg">
                  🙏
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-800">{g.name}</span>
              {isPending ? (
                <span className="text-xs font-medium text-saffron-600">Requested</span>
              ) : (
                <button className="btn-ghost !px-3 !py-2 text-sm" onClick={() => request(g)} disabled={busy}>
                  <Send size={14} /> {pending ? "Switch" : "Request"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
