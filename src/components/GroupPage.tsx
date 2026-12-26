import { useEffect, useState } from "react";
import { Check, ImagePlus, MessageCircle, ShieldCheck, Users } from "lucide-react";
import {
  fetchGroup,
  fetchGroupDirectory,
  updateGroup,
  uploadGroupCover,
  type GroupMember,
  type GroupRow,
} from "../lib/groups";
import { normalizeWhatsapp } from "../lib/share";
import { DEFAULT_FIELDS, type FieldOverrides } from "../lib/recordFields";
import { useLang } from "../hooks/useLang";
import FieldSettings from "./FieldSettings";
import GroupTargetEditor from "./GroupTargetEditor";
import JoinGroup from "./JoinGroup";
import { LogoMark } from "./Logo";

export default function GroupPage({
  userId,
  groupId,
  canEdit,
  onChanged,
}: {
  userId: string;
  groupId: string | null;
  canEdit: boolean;
  onChanged: () => void;
}) {
  const [group, setGroup] = useState<GroupRow | null>(null);
  const [showJoin, setShowJoin] = useState(false);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([fetchGroup(groupId), fetchGroupDirectory(groupId)]).then(([g, d]) => {
      if (active) {
        setGroup(g);
        setMembers(d);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [groupId]);

  function reload() {
    if (!groupId) return;
    fetchGroup(groupId).then(setGroup);
    onChanged();
  }

  // Not yet in a real group (no group, or the default "General" one): the main
  // thing to do here is pick your group and ask to join.
  if (!groupId || group?.is_default) {
    return (
      <div className="mx-auto w-full max-w-md px-4 pb-24 pt-6">
        <div className="mb-5 text-center">
          <Users size={40} className="mx-auto mb-3 text-saffron-300" />
          <h1 className="text-xl font-bold text-stone-900">Join your group</h1>
          <p className="mt-1 text-sm text-stone-500">
            {group ? <>You're in <b>{group.name}</b> for now. </> : null}
            Choose your group and send a request — its coordinator will approve it.
          </p>
        </div>
        <JoinGroup userId={userId} currentGroupId={groupId} />
        {canEdit && group && (
          <div className="mt-5">
            <Editor group={group} onSaved={reload} />
          </div>
        )}
      </div>
    );
  }

  const coordinators = members.filter((m) => m.is_coordinator);
  const devotees = members.filter((m) => !m.is_coordinator);

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-24">
      {/* Cover */}
      {group?.cover_url ? (
        <img
          src={group.cover_url}
          alt={group.name}
          className="-mx-4 aspect-[16/7] w-[calc(100%+2rem)] object-cover sm:mx-0 sm:w-full sm:rounded-2xl"
        />
      ) : (
        <div className="-mx-4 flex aspect-[16/7] w-[calc(100%+2rem)] items-center justify-center bg-saffron-50 sm:mx-0 sm:w-full sm:rounded-2xl">
          <LogoMark className="h-16 w-16 opacity-60" />
        </div>
      )}

      <h1 className="mb-1 mt-4 text-2xl font-bold text-stone-900">{group?.name ?? "My group"}</h1>
      <p className="mb-5 text-sm text-stone-400">
        {coordinators.length} coordinator{coordinators.length === 1 ? "" : "s"} · {devotees.length} devotee
        {devotees.length === 1 ? "" : "s"}
      </p>

      {loading ? (
        <div className="py-10 text-center text-stone-400">Loading…</div>
      ) : (
        <div className="space-y-5">
          {coordinators.length > 0 && (
            <Section title="Coordinators">
              {coordinators.map((m) => (
                <PersonRow key={m.user_id} name={m.full_name} coordinator />
              ))}
            </Section>
          )}
          <Section title={`Members (${devotees.length})`}>
            {devotees.length === 0 ? (
              <p className="px-1 py-2 text-sm text-stone-400">No devotees added yet.</p>
            ) : (
              devotees.map((m) => <PersonRow key={m.user_id} name={m.full_name} />)
            )}
          </Section>

          {canEdit && group && <Editor group={group} onSaved={reload} />}

          <div>
            {showJoin ? (
              <>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Change group</h2>
                <JoinGroup userId={userId} currentGroupId={groupId} />
              </>
            ) : (
              <button className="w-full py-2 text-center text-sm text-stone-400 underline" onClick={() => setShowJoin(true)}>
                Ask to move to another group
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-400">{title}</h2>
      <div className="card !p-2">{children}</div>
    </div>
  );
}

function PersonRow({ name, coordinator = false }: { name: string | null; coordinator?: boolean }) {
  const label = name?.trim() || "Devotee";
  const initials = label
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-2">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          coordinator ? "bg-saffron-100 text-saffron-700" : "bg-stone-100 text-stone-500"
        }`}
      >
        {initials || "🙏"}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-800">{label}</span>
      {coordinator && (
        <span className="flex items-center gap-1 text-xs font-medium text-saffron-600">
          <ShieldCheck size={14} /> Coordinator
        </span>
      )}
    </div>
  );
}

const NO_OVERRIDES: FieldOverrides = {};

/** A group's settings (photo, reporting number, target, daily items). Used on the
 *  group page by its coordinators and in Admin → Groups for any group. */
export function GroupSettings({ group, onSaved }: { group: GroupRow; onSaved: () => void }) {
  return <Editor group={group} onSaved={onSaved} />;
}

function Editor({ group, onSaved }: { group: GroupRow; onSaved: () => void }) {
  const { t } = useLang();
  const [num, setNum] = useState(group.report_whatsapp ?? "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const invalid = num.trim() !== "" && !normalizeWhatsapp(num);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return alert("Please choose an image under 5 MB.");
    setBusy(true);
    try {
      await uploadGroupCover(group.id, file);
      onSaved();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Upload failed. You may not be a coordinator of this group.");
    } finally {
      setBusy(false);
    }
  }

  async function saveNumber() {
    if (invalid) return;
    setBusy(true);
    try {
      await updateGroup(group.id, { report_whatsapp: num.trim() ? normalizeWhatsapp(num) : null });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSaved();
    } catch {
      alert("Could not save. You may not be a coordinator of this group.");
    } finally {
      setBusy(false);
    }
  }

  async function saveFields(next: FieldOverrides) {
    await updateGroup(group.id, { record_fields: next });
    onSaved();
  }

  return (
    <div className="card border-dashed border-saffron-200 bg-saffron-50/40">
      <div className="mb-3 text-sm font-semibold text-stone-700">Coordinator settings</div>

      <label className={`btn-ghost mb-3 w-full cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
        <ImagePlus size={18} /> {busy ? "Working…" : group.cover_url ? "Replace group photo" : "Add group photo"}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      <label className="label flex items-center gap-1.5">
        <MessageCircle size={14} className="text-[#25D366]" /> Group reporting WhatsApp number
      </label>
      <p className="mb-2 text-xs text-stone-400">
        Devotees in this group send their daily sadhana here (unless they set their own number).
      </p>
      <div className="flex gap-2">
        <input
          className="field flex-1"
          type="tel"
          inputMode="tel"
          placeholder="e.g. 98765 43210"
          value={num}
          onChange={(e) => setNum(e.target.value)}
        />
        <button className="btn-primary" onClick={saveNumber} disabled={busy || invalid}>
          {saved ? <Check size={18} /> : "Save"}
        </button>
      </div>
      {invalid && <p className="mt-1 text-xs text-red-600">Enter a 10-digit mobile number or include the country code.</p>}

      <div className="mt-5 border-t border-saffron-200 pt-4">
        <GroupTargetEditor groupId={group.id} onSaved={onSaved} />
      </div>

      <div className="mt-5 border-t border-saffron-200 pt-4">
        <div className="text-sm font-semibold text-stone-700">{t("fields.groupTitle")}</div>
        <p className="mb-1 mt-1 text-xs text-stone-400">{t("fields.groupDesc")}</p>
        <FieldSettings
          inherited={DEFAULT_FIELDS}
          value={group.record_fields ?? NO_OVERRIDES}
          onSave={saveFields}
        />
      </div>
    </div>
  );
}
