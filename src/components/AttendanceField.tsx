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
      <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
        {ATTENDANCE.map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={value === a}
            onClick={() => onChange(value === a ? "" : a)}
            className={`btn-ghost !px-2 !py-2.5 text-sm leading-tight ${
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
