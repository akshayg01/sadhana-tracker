// Lightweight i18n. On-device language choice (localStorage), English + Bengali.
// Mirrors the reminders pattern: a getter/setter + a "lang-changed" event that
// useLang() subscribes to. Translations that interpolate use {name}-style slots.
//
// NOTE: Bengali below is a first pass — a native devotee should proofread it,
// especially the devotional phrasing. Proper nouns (book titles, tone names) are
// intentionally left untranslated.

export type Lang = "en" | "bn";

const KEY = "lang";

export function getLang(): Lang {
  try {
    return localStorage.getItem(KEY) === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}

export function setLang(l: Lang): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event("lang-changed"));
}

type Dict = Record<string, string>;

const en: Dict = {
  // Common
  "common.loading": "Loading…",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.add": "Add",
  "common.remove": "Remove",
  // Nav
  "nav.record": "Record",
  "nav.progress": "Progress",
  "nav.books": "Books",
  "nav.reports": "Reports",
  "nav.admin": "Admin",
  // App header
  "header.greeting": "Hare Krishna, {name} 🙏",
  "header.subtitle": "Sharanagati · Sadhana Tracker",
  "aria.myGroup": "My group",
  "aria.profile": "Profile",
  "aria.signOut": "Sign out",
  // Record
  "record.prevDay": "Previous day",
  "record.nextDay": "Next day",
  "record.japaRounds": "Japa rounds",
  "record.reading": "Reading",
  "record.hearing": "Hearing",
  "record.bookTitle": "Book title",
  "record.lectureTitle": "Lecture title",
  "record.minShort": "min",
  "record.minUnit": "{n} min",
  "record.addReading": "Add reading",
  "record.addHearing": "Add hearing",
  "record.reflection": "Reflections (if any)",
  "record.reflectionPlaceholder": "A thought from today's practice…",
  "record.wakeTime": "Wake up time",
  "record.sleepTime": "Sleep time",
  "record.setTime": "Tap to set",
  "record.services": "Services done (if any)",
  "record.servicesPlaceholder": "Any devotional service today…",
  "record.studies": "School / college studies",
  "record.studiesPlaceholder": "What you studied today…",
  "record.save": "Save sadhana",
  "record.saving": "Saving…",
  "record.sendWhatsapp": "Send on WhatsApp",
  "record.savedSend": "Saved · Send",
  "record.copyReport": "Copy report",
  "record.addNumberHint": "Add your reporting person's number in Profile to send directly",
  "record.saveError": "Could not save. Please check your connection and try again.",
  // Reminders
  "reminders.title": "Reminders",
  "reminders.desc": "Gentle nudges to do your sadhana and fill your card. The reminder can play Srila Prabhupada's voice when you open it.",
  "reminders.turnOn": "Turn on notifications",
  "reminders.blockedNative": "Notifications blocked — allow them in phone Settings",
  "reminders.blockedWeb": "Notifications blocked in browser settings",
  "reminders.allowExact": "Allow exact alarms so reminders ring on time",
  "reminders.test": "Send a test notification",
  "reminders.testSent": "Sent — watch for it in a few seconds 🔔",
  "reminders.morning": "Morning sadhana",
  "reminders.morningHint": "Rise and shine for japa",
  "reminders.evening": "Evening reminder",
  "reminders.eveningHint": "Fill your sadhana card",
  "reminders.final": "Final reminder",
  "reminders.finalHint": "Last nudge before bed",
  "reminders.previewSound": "Preview sound",
  "reminders.noteNative": "Reminders ring with the tone you choose, even when the app is closed. If your phone is on silent, they show quietly.",
  "reminders.noteWeb": "Note: while the app is closed, your phone can only show a reminder with its own sound. Install the Android app for reminders that ring with Srila Prabhupada's voice.",
  // Profile
  "profile.role": "Role",
  "profile.group": "Group",
  "profile.devoteeId": "Devotee ID",
  "profile.language": "Language",
  "profile.whatsappTitle": "Daily report on WhatsApp",
  "profile.whatsappDesc": "By default your report goes to your group's coordinator. Set a number here only if you report to someone else — it overrides the group number.",
  "profile.numberPlaceholder": "e.g. 98765 43210",
  "profile.numInvalid": "Enter a 10-digit mobile number, or include the country code.",
  "profile.numSaveError": "Could not save the number. Please try again.",
  "profile.deleteTitle": "Delete account",
  "profile.deleteDesc": "Permanently delete your account and all your sadhana records. This cannot be undone.",
  "profile.deleteBtn": "Delete my account",
  "profile.deleteConfirmTitle": "Delete account?",
  "profile.deleteConfirmDesc": "This permanently deletes your profile and every sadhana record you have saved. It cannot be undone. Type DELETE to confirm.",
  "profile.deletePlaceholder": "Type DELETE",
  "profile.deleting": "Deleting…",
  "profile.deletePermanently": "Delete permanently",
  "profile.deleteError": "Could not delete your account. Please try again, or contact support.",
  "role.devotee": "Devotee",
  "role.coordinator": "Coordinator",
  "role.admin": "Admin",
  // Progress
  "progress.loading": "Loading your progress…",
  "progress.dayStreak": "Day streak",
  "progress.bestStreak": "Best streak",
  "progress.thisWeek": "This week",
  "progress.targetPerDay": "Target {n} rounds/day",
  "progress.rounds": "rounds",
  "progress.reading": "reading",
  "progress.hearing": "hearing",
  "progress.shareWeek": "Share this week",
  "progress.noEntry": "No entry recorded this day.",
  // Books
  "books.title": "My reading journey",
  "books.desc": "Srila Prabhupada's books, one milestone at a time. Tap a book to mark it reading → read.",
  "books.percentComplete": "{pct}% complete",
  "books.inProgress": "📖 {n} in progress right now",
  "books.allRead": "🎉 You've read the entire canon. Hare Krishna!",
  "books.read": "Read ✓",
  "books.readingNow": "Reading now",
  // Landing (hero / nav / CTA)
  "landing.signIn": "Sign in",
  "landing.getStarted": "Get Started",
  "landing.badge": "For Sharanagati devotees",
  "landing.heroTitle1": "Your daily sadhana,",
  "landing.heroTitle2": "recorded in seconds.",
  "landing.heroSubtitle": "Log japa rounds, reading, and hearing from your phone — gently build consistency with targets, streaks, and weekly progress.",
  "landing.continueGoogle": "Continue with Google",
  "landing.opening": "Opening Google…",
  "landing.seeHow": "See how it works",
  "landing.chipPrivate": "Private to you",
  "landing.chipFast": "Under 2 minutes",
  "landing.chipJapa": "Japa · Reading · Hearing",
  "landing.chipPhone": "Works on any phone",
};

const bn: Dict = {
  // Common
  "common.loading": "লোড হচ্ছে…",
  "common.save": "সংরক্ষণ",
  "common.cancel": "বাতিল",
  "common.add": "যোগ করুন",
  "common.remove": "সরান",
  // Nav
  "nav.record": "রেকর্ড",
  "nav.progress": "অগ্রগতি",
  "nav.books": "বই",
  "nav.reports": "রিপোর্ট",
  "nav.admin": "অ্যাডমিন",
  // App header
  "header.greeting": "হরে কৃষ্ণ, {name} 🙏",
  "header.subtitle": "শরণাগতি · সাধনা ট্র্যাকার",
  "aria.myGroup": "আমার গ্রুপ",
  "aria.profile": "প্রোফাইল",
  "aria.signOut": "সাইন আউট",
  // Record
  "record.prevDay": "আগের দিন",
  "record.nextDay": "পরের দিন",
  "record.japaRounds": "জপ রাউন্ড",
  "record.reading": "পাঠ",
  "record.hearing": "শ্রবণ",
  "record.bookTitle": "বইয়ের নাম",
  "record.lectureTitle": "প্রবচনের নাম",
  "record.minShort": "মিনিট",
  "record.minUnit": "{n} মিনিট",
  "record.addReading": "পাঠ যোগ করুন",
  "record.addHearing": "শ্রবণ যোগ করুন",
  "record.reflection": "প্রতিফলন (যদি থাকে)",
  "record.reflectionPlaceholder": "আজকের সাধনার একটি ভাবনা…",
  "record.wakeTime": "ঘুম থেকে ওঠার সময়",
  "record.sleepTime": "ঘুমাতে যাওয়ার সময়",
  "record.setTime": "ট্যাপ করে দিন",
  "record.services": "সেবা করেছেন (যদি থাকে)",
  "record.servicesPlaceholder": "আজ কোনো ভক্তিসেবা…",
  "record.studies": "স্কুল / কলেজের পড়াশোনা",
  "record.studiesPlaceholder": "আজ যা পড়েছেন…",
  "record.save": "সাধনা সংরক্ষণ করুন",
  "record.saving": "সংরক্ষণ হচ্ছে…",
  "record.sendWhatsapp": "হোয়াটসঅ্যাপে পাঠান",
  "record.savedSend": "সংরক্ষিত · পাঠান",
  "record.copyReport": "রিপোর্ট কপি করুন",
  "record.addNumberHint": "সরাসরি পাঠাতে প্রোফাইলে আপনার রিপোর্টিং ব্যক্তির নম্বর যোগ করুন",
  "record.saveError": "সংরক্ষণ করা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
  // Reminders
  "reminders.title": "অনুস্মারক",
  "reminders.desc": "সাধনা করতে ও কার্ড পূরণ করতে মৃদু অনুস্মারক। অনুস্মারক খুললে শ্রীল প্রভুপাদের কণ্ঠস্বর বাজতে পারে।",
  "reminders.turnOn": "নোটিফিকেশন চালু করুন",
  "reminders.blockedNative": "নোটিফিকেশন বন্ধ — ফোন সেটিংসে অনুমতি দিন",
  "reminders.blockedWeb": "ব্রাউজার সেটিংসে নোটিফিকেশন বন্ধ",
  "reminders.allowExact": "সঠিক সময়ে বাজাতে সঠিক অ্যালার্মের অনুমতি দিন",
  "reminders.test": "একটি পরীক্ষামূলক নোটিফিকেশন পাঠান",
  "reminders.testSent": "পাঠানো হয়েছে — কয়েক সেকেন্ডের মধ্যে দেখুন 🔔",
  "reminders.morning": "প্রাতঃ সাধনা",
  "reminders.morningHint": "জপের জন্য প্রত্যূষে উঠুন",
  "reminders.evening": "সান্ধ্য অনুস্মারক",
  "reminders.eveningHint": "আপনার সাধনা কার্ড পূরণ করুন",
  "reminders.final": "শেষ অনুস্মারক",
  "reminders.finalHint": "ঘুমানোর আগে শেষ মনে করিয়ে দেওয়া",
  "reminders.previewSound": "শব্দ প্রিভিউ",
  "reminders.noteNative": "অ্যাপ বন্ধ থাকলেও আপনার বেছে নেওয়া সুরে অনুস্মারক বাজবে। ফোন সাইলেন্ট থাকলে নীরবে দেখাবে।",
  "reminders.noteWeb": "নোট: অ্যাপ বন্ধ থাকলে আপনার ফোন কেবল নিজের শব্দে অনুস্মারক দেখাতে পারে। শ্রীল প্রভুপাদের কণ্ঠে বাজে এমন অনুস্মারকের জন্য অ্যান্ড্রয়েড অ্যাপ ইনস্টল করুন।",
  // Profile
  "profile.role": "ভূমিকা",
  "profile.group": "গ্রুপ",
  "profile.devoteeId": "ভক্ত আইডি",
  "profile.language": "ভাষা",
  "profile.whatsappTitle": "হোয়াটসঅ্যাপে দৈনিক রিপোর্ট",
  "profile.whatsappDesc": "ডিফল্টরূপে আপনার রিপোর্ট আপনার গ্রুপের সমন্বয়কের কাছে যায়। অন্য কাউকে রিপোর্ট করলে কেবল তখনই এখানে নম্বর দিন — এটি গ্রুপ নম্বরকে অগ্রাহ্য করবে।",
  "profile.numberPlaceholder": "যেমন 98765 43210",
  "profile.numInvalid": "১০-সংখ্যার মোবাইল নম্বর দিন, অথবা দেশের কোড সহ দিন।",
  "profile.numSaveError": "নম্বরটি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
  "profile.deleteTitle": "অ্যাকাউন্ট মুছুন",
  "profile.deleteDesc": "স্থায়ীভাবে আপনার অ্যাকাউন্ট ও সব সাধনা রেকর্ড মুছে ফেলুন। এটি ফেরানো যাবে না।",
  "profile.deleteBtn": "আমার অ্যাকাউন্ট মুছুন",
  "profile.deleteConfirmTitle": "অ্যাকাউন্ট মুছবেন?",
  "profile.deleteConfirmDesc": "এটি স্থায়ীভাবে আপনার প্রোফাইল ও প্রতিটি সংরক্ষিত সাধনা রেকর্ড মুছে ফেলে। এটি ফেরানো যাবে না। নিশ্চিত করতে DELETE টাইপ করুন।",
  "profile.deletePlaceholder": "DELETE টাইপ করুন",
  "profile.deleting": "মুছে ফেলা হচ্ছে…",
  "profile.deletePermanently": "স্থায়ীভাবে মুছুন",
  "profile.deleteError": "আপনার অ্যাকাউন্ট মুছতে পারা যায়নি। আবার চেষ্টা করুন, বা সাপোর্টে যোগাযোগ করুন।",
  "role.devotee": "ভক্ত",
  "role.coordinator": "সমন্বয়ক",
  "role.admin": "অ্যাডমিন",
  // Progress
  "progress.loading": "আপনার অগ্রগতি লোড হচ্ছে…",
  "progress.dayStreak": "দিনের ধারা",
  "progress.bestStreak": "সেরা ধারা",
  "progress.thisWeek": "এই সপ্তাহ",
  "progress.targetPerDay": "লক্ষ্য {n} রাউন্ড/দিন",
  "progress.rounds": "রাউন্ড",
  "progress.reading": "পাঠ",
  "progress.hearing": "শ্রবণ",
  "progress.shareWeek": "এই সপ্তাহ শেয়ার করুন",
  "progress.noEntry": "এই দিনে কোনো এন্ট্রি নেই।",
  // Books
  "books.title": "আমার পাঠ-যাত্রা",
  "books.desc": "শ্রীল প্রভুপাদের বই, এক-একটি ধাপে। একটি বই ট্যাপ করে চিহ্নিত করুন পাঠ করছি → পঠিত।",
  "books.percentComplete": "{pct}% সম্পূর্ণ",
  "books.inProgress": "📖 {n}টি এখন চলছে",
  "books.allRead": "🎉 আপনি সম্পূর্ণ গ্রন্থমালা পড়েছেন। হরে কৃষ্ণ!",
  "books.read": "পঠিত ✓",
  "books.readingNow": "এখন পড়ছি",
  // Landing (hero / nav / CTA)
  "landing.signIn": "সাইন ইন",
  "landing.getStarted": "শুরু করুন",
  "landing.badge": "শরণাগতি ভক্তদের জন্য",
  "landing.heroTitle1": "আপনার দৈনিক সাধনা,",
  "landing.heroTitle2": "কয়েক সেকেন্ডে রেকর্ড।",
  "landing.heroSubtitle": "ফোন থেকে জপ রাউন্ড, পাঠ ও শ্রবণ লিপিবদ্ধ করুন — লক্ষ্য, ধারা ও সাপ্তাহিক অগ্রগতির সাথে ধীরে ধীরে নিয়মিততা গড়ুন।",
  "landing.continueGoogle": "Google দিয়ে চালিয়ে যান",
  "landing.opening": "Google খোলা হচ্ছে…",
  "landing.seeHow": "কীভাবে কাজ করে দেখুন",
  "landing.chipPrivate": "কেবল আপনার জন্য গোপন",
  "landing.chipFast": "২ মিনিটের কম",
  "landing.chipJapa": "জপ · পাঠ · শ্রবণ",
  "landing.chipPhone": "যেকোনো ফোনে চলে",
};

const dicts: Record<Lang, Dict> = { en, bn };

/** Translate a key in the given language, filling {slot} params. Falls back to
 *  English, then to the key itself, so a missing Bengali string never breaks UI. */
export function translate(
  key: string,
  lang: Lang,
  params?: Record<string, string | number>
): string {
  let s = dicts[lang][key] ?? dicts.en[key] ?? key;
  if (params) {
    for (const k of Object.keys(params)) {
      s = s.replace(new RegExp(`\\{${k}\\}`, "g"), String(params[k]));
    }
  }
  return s;
}
