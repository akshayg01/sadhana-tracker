import { BarChart3, BookMarked, BookOpen, ClipboardList, LogOut, Shield, User, Users } from "lucide-react";
import { useSession } from "./hooks/useSession";
import { useProfile } from "./hooks/useProfile";
import { useGroup } from "./hooks/useGroup";
import { useReminders } from "./hooks/useReminders";
import { useTargets } from "./hooks/useTargets";
import { useDayStatus } from "./hooks/useDayStatus";
import { useLang } from "./hooks/useLang";
import { useHashSegments } from "./lib/hashRoute";
import { resolveFields } from "./lib/recordFields";
import { supabase } from "./lib/supabase";
import LandingPage from "./components/LandingPage";
import { LogoMark } from "./components/Logo";
import RecordSadhana from "./components/RecordSadhana";
import Progress from "./components/Progress";
import CoordinatorDashboard from "./components/CoordinatorDashboard";
import AdminPanel from "./components/AdminPanel";
import ProfilePage from "./components/ProfilePage";
import CoverBanner from "./components/CoverBanner";
import BookJourney from "./components/BookJourney";
import GroupPage from "./components/GroupPage";

export default function App() {
  const { session, loading } = useSession();
  const userId = session?.user.id;
  const { profile, reload: reloadProfile } = useProfile(userId);
  const { group, reload: reloadGroup } = useGroup(profile?.group_id);
  const [segments, navigate] = useHashSegments();
  useReminders(!!userId);
  const { t } = useLang();

  const isAdmin = profile?.role === "admin";
  const isCoordinator = profile?.role === "coordinator" || isAdmin;
  // Devotees report to their own number if set, otherwise their group's number.
  const reportTo = profile?.report_whatsapp ?? group?.report_whatsapp ?? null;

  // Daily-form items: app defaults → group's defaults → the devotee's own choices.
  const groupFields = resolveFields(group?.record_fields);
  const fields = resolveFields(groupFields, profile?.record_fields);
  const { targets, reload: reloadTargets } = useTargets(userId, profile ? profile.group_id : undefined);
  const refreshDayStatus = useDayStatus(userId, targets, fields);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 text-stone-400">
        <LogoMark className="h-14 w-14 animate-pulse" />
        <span className="text-sm">{t("common.loading")}</span>
      </div>
    );
  }
  if (!session || !userId) return <LandingPage />;

  const allowed = new Set([
    "record",
    "progress",
    "journey",
    "group",
    "profile",
    ...(isCoordinator ? ["coordinator"] : []),
    ...(isAdmin ? ["admin"] : []),
  ]);
  const page = allowed.has(segments[0]) ? segments[0] : "record";

  const name = profile?.full_name ?? session.user.email ?? "Devotee";

  const navItems = [
    { id: "record", label: t("nav.record"), icon: BookOpen },
    { id: "progress", label: t("nav.progress"), icon: BarChart3 },
    { id: "journey", label: t("nav.books"), icon: BookMarked },
    ...(isCoordinator ? [{ id: "coordinator", label: t("nav.reports"), icon: ClipboardList }] : []),
    ...(isAdmin ? [{ id: "admin", label: t("nav.admin"), icon: Shield }] : []),
  ];

  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-saffron-50 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <LogoMark className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-stone-900">
                {t("header.greeting", { name: name.split(" ")[0] })}
              </div>
              <div className="truncate text-xs text-stone-400">{t("header.subtitle")}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn-ghost !px-3 !py-2"
              onClick={() => navigate(["group"])}
              aria-label={t("aria.myGroup")}
            >
              <Users size={18} />
            </button>
            <button
              className="btn-ghost !px-3 !py-2"
              onClick={() => navigate(["profile"])}
              aria-label={t("aria.profile")}
            >
              <User size={18} />
            </button>
            <button className="btn-ghost !px-3 !py-2" onClick={() => supabase.auth.signOut()} aria-label={t("aria.signOut")}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main>
        {(page === "record" || page === "progress" || page === "journey") && (
          <CoverBanner groupCoverUrl={group?.cover_url ?? null} />
        )}
        {page === "record" && (
          <RecordSadhana
            userId={userId}
            name={name}
            reportTo={reportTo}
            fields={fields}
            targets={targets}
            onSaved={refreshDayStatus}
          />
        )}
        {page === "progress" && <Progress userId={userId} groupId={profile?.group_id ?? null} name={name} reportTo={reportTo} />}
        {page === "journey" && <BookJourney userId={userId} />}
        {page === "group" && (
          <GroupPage userId={userId} groupId={profile?.group_id ?? null} canEdit={isCoordinator} onChanged={() => {
              reloadGroup();
              reloadTargets();
            }} />
        )}
        {page === "coordinator" && isCoordinator && <CoordinatorDashboard userId={userId} isAdmin={!!isAdmin} />}
        {page === "admin" && isAdmin && <AdminPanel userId={userId} />}
        {page === "profile" && (
          <ProfilePage
            profile={profile}
            email={session.user.email ?? null}
            groupFields={groupFields}
            onSaved={reloadProfile}
          />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate([item.id])}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition ${
                  active ? "text-orange-600" : "text-stone-400"
                }`}
              >
                <Icon size={22} />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
