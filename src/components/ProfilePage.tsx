import { useState } from "react";
import { AlertTriangle, Check, MessageCircle, Trash2, User } from "lucide-react";
import type { Profile } from "../lib/types";
import { deleteMyAccount } from "../lib/account";
import { normalizeWhatsapp } from "../lib/share";
import { supabase } from "../lib/supabase";
import ReminderSettings from "./ReminderSettings";
import { useLang } from "../hooks/useLang";

export default function ProfilePage({
  profile,
  email,
  onSaved,
}: {
  profile: Profile | null;
  email: string | null;
  onSaved: () => void;
}) {
  const { t, lang, setLang } = useLang();
  const [reportTo, setReportTo] = useState(profile?.report_whatsapp ?? "");
  const [savingNum, setSavingNum] = useState(false);
  const [numSaved, setNumSaved] = useState(false);
  const numInvalid = reportTo.trim() !== "" && !normalizeWhatsapp(reportTo);

  async function saveNumber() {
    if (!profile || numInvalid) return;
    setSavingNum(true);
    const value = reportTo.trim() ? normalizeWhatsapp(reportTo) : null;
    const { error } = await supabase
      .from("profiles")
      .update({ report_whatsapp: value })
      .eq("user_id", profile.user_id);
    setSavingNum(false);
    if (error) {
      alert(t("profile.numSaveError"));
      return;
    }
    setNumSaved(true);
    setTimeout(() => setNumSaved(false), 2000);
    onSaved();
  }
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = profile?.full_name ?? email ?? "Devotee";

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteMyAccount();
      // signOut() inside deleteMyAccount ends the session; App re-renders to
      // the landing page and this component unmounts.
    } catch (e) {
      setError(t("profile.deleteError"));
      console.error(e);
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4 px-4 pb-24 pt-4">
      {/* Profile card */}
      <div className="card">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-saffron-100 text-saffron-700">
            <User size={24} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-lg font-bold text-stone-900">{name}</div>
            <div className="truncate text-sm text-stone-400">{email}</div>
          </div>
        </div>
        <dl className="space-y-2 text-sm">
          <Row label={t("profile.role")} value={t(`role.${profile?.role ?? "devotee"}`)} />
          {profile?.group_name && <Row label={t("profile.group")} value={profile.group_name} />}
          {profile?.devotee_id && <Row label={t("profile.devoteeId")} value={profile.devotee_id} />}
        </dl>
      </div>

      {/* Language */}
      <div className="card">
        <div className="mb-2 font-semibold text-stone-800">{t("profile.language")}</div>
        <div className="flex gap-2">
          {(["en", "bn"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                lang === l
                  ? "border-saffron-300 bg-saffron-50 text-saffron-700"
                  : "border-stone-200 text-stone-600"
              }`}
            >
              {l === "en" ? "English" : "বাংলা"}
            </button>
          ))}
        </div>
      </div>

      {/* WhatsApp reporting */}
      <div className="card">
        <div className="mb-1 flex items-center gap-2 font-semibold text-stone-800">
          <MessageCircle size={18} className="text-[#25D366]" /> {t("profile.whatsappTitle")}
        </div>
        <p className="mb-3 text-sm text-stone-500">{t("profile.whatsappDesc")}</p>
        <div className="flex gap-2">
          <input
            className="field flex-1"
            type="tel"
            inputMode="tel"
            placeholder={t("profile.numberPlaceholder")}
            value={reportTo}
            onChange={(e) => setReportTo(e.target.value)}
          />
          <button className="btn-primary" onClick={saveNumber} disabled={savingNum || numInvalid}>
            {numSaved ? <Check size={18} /> : savingNum ? "…" : t("common.save")}
          </button>
        </div>
        {numInvalid && (
          <p className="mt-1 text-xs text-red-600">{t("profile.numInvalid")}</p>
        )}
      </div>

      {/* Reminders */}
      <ReminderSettings />

      {/* Danger zone */}
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
        <div className="mb-2 flex items-center gap-2 font-semibold text-red-700">
          <AlertTriangle size={18} /> {t("profile.deleteTitle")}
        </div>
        <p className="mb-3 text-sm text-red-700/80">{t("profile.deleteDesc")}</p>
        <button
          className="btn w-full bg-red-600 text-white hover:bg-red-700"
          onClick={() => {
            setTyped("");
            setError(null);
            setConfirmOpen(true);
          }}
        >
          <Trash2 size={18} /> {t("profile.deleteBtn")}
        </button>
      </div>

      {/* Confirmation modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-2 flex items-center gap-2 text-lg font-bold text-red-700">
              <AlertTriangle size={20} /> {t("profile.deleteConfirmTitle")}
            </div>
            <p className="mb-4 text-sm text-stone-600">{t("profile.deleteConfirmDesc")}</p>
            <input
              className="field mb-3"
              placeholder={t("profile.deletePlaceholder")}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
            />
            {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button
                className="btn-ghost flex-1"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
              >
                {t("common.cancel")}
              </button>
              <button
                className="btn flex-1 bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                onClick={handleDelete}
                disabled={deleting || typed.trim().toUpperCase() !== "DELETE"}
              >
                {deleting ? t("profile.deleting") : t("profile.deletePermanently")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-stone-400">{label}</dt>
      <dd className="font-medium capitalize text-stone-700">{value}</dd>
    </div>
  );
}
