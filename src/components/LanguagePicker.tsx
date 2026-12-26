import { useLang } from "../hooks/useLang";
import { LANGS } from "../lib/i18n";

/** Language buttons, each labelled in its own script so anyone can find theirs. */
export default function LanguagePicker() {
  const { t, lang, setLang } = useLang();
  return (
    <div className="flex gap-2" role="group" aria-label={t("profile.language")}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          aria-pressed={lang === l.id}
          onClick={() => setLang(l.id)}
          className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
            lang === l.id
              ? "border-saffron-300 bg-saffron-50 text-saffron-700"
              : "border-stone-200 bg-white text-stone-600"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
