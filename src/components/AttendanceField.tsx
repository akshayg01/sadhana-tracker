import { useLang } from "../hooks/useLang";
import { ATTENDANCE, type Attendance } from "../lib/types";

/** One-tap answer for a temple programme. Tapping the chosen answer clears it. */
export default function AttendanceField({
  icon,
  label,
  value,
  onChange,
}: {
  icon: string;
  label: string;
  value: Attendance | "";
  onChange: (v: Attendance | "") => void;
}) {
  const { t } = useLang();
  return (
    <div className="card" role="group" aria-label={label}>
      <div className="mb-3 font-semibold text-stone-800">
        {icon} {label}
      </div>
      {/* Yes / No take only the width they need; the long first answer gets the
          rest, so it stays on one line wherever the screen allows. */}
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        {ATTENDANCE.map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={value === a}
            onClick={() => onChange(value === a ? "" : a)}
            className={`btn-ghost !py-2.5 text-sm leading-tight ${
              a === "meditation" ? "!px-2" : "!px-5 whitespace-nowrap"
            } ${
              value === a ? "!bg-saffron-100 !text-saffron-700" : ""
            }`}
          >
            {t(`attendance.${a}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
