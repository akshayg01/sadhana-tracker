import { useSyncExternalStore } from "react";
import { getLang, setLang, translate, type Lang } from "../lib/i18n";

function subscribe(cb: () => void) {
  window.addEventListener("lang-changed", cb);
  return () => window.removeEventListener("lang-changed", cb);
}

/** Current language + a `t(key, params?)` translator. Re-renders on language
 *  change (the "lang-changed" event dispatched by setLang). */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  const t = (key: string, params?: Record<string, string | number>) =>
    translate(key, lang, params);
  return { lang, setLang, t };
}
