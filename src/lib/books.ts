// The reading journey — Srila Prabhupada's books, grouped the way the congregation
// studies them: small books, the Bhagavatam teaching series, Bhakti-sastri, then
// the big works (Srimad-Bhagavatam, Caitanya-caritamrta) and everything else.
//
// Slugs are STABLE identifiers stored in book_progress.book_slug — never rename a
// slug once shipped (change titles freely). Status lives per-user in the DB;
// a devotee with no row for a book is "pending" (not started).

export type BookStatus = "pending" | "reading" | "read";

export interface Book {
  slug: string;
  title: string;
  subtitle?: string;
}

export interface BookStage {
  id: string;
  title: string;
  blurb: string;
  books: Book[];
}

export const JOURNEY: BookStage[] = [
  {
    id: "small-books",
    title: "Small Books",
    blurb: "Short, powerful reads to begin with.",
    books: [
      { slug: "easy-journey", title: "Easy Journey to Other Planets" },
      { slug: "beyond-birth-and-death", title: "Beyond Birth and Death" },
      { slug: "perfection-of-yoga", title: "The Perfection of Yoga" },
      { slug: "perfect-questions", title: "Perfect Questions, Perfect Answers" },
      { slug: "raja-vidya", title: "Raja-Vidya", subtitle: "The King of Knowledge" },
      { slug: "topmost-yoga", title: "Krsna Consciousness: The Topmost Yoga System" },
      { slug: "elevation-to-kc", title: "Elevation to Krsna Consciousness" },
      { slug: "on-the-way-to-krsna", title: "On the Way to Krsna" },
      { slug: "path-of-perfection", title: "The Path of Perfection" },
    ],
  },
  {
    id: "teachings",
    title: "Teachings from the Bhagavatam",
    blurb: "Timeless instructions drawn from the Bhagavatam.",
    books: [
      { slug: "second-chance", title: "The Second Chance" },
      { slug: "teachings-of-queen-kunti", title: "Teachings of Queen Kunti" },
      { slug: "teachings-of-lord-kapila", title: "Teachings of Lord Kapila" },
    ],
  },
  {
    id: "bhakti-sastri",
    title: "Bhakti-sastri",
    blurb: "The core study course.",
    books: [
      { slug: "bhagavad-gita", title: "Bhagavad-gita As It Is" },
      { slug: "nectar-of-devotion", title: "The Nectar of Devotion" },
      { slug: "nectar-of-instruction", title: "The Nectar of Instruction", subtitle: "Upadesamrta" },
      { slug: "isopanisad", title: "Sri Isopanisad" },
    ],
  },
  {
    id: "bhagavatam",
    title: "Srimad-Bhagavatam",
    blurb: "The ripened fruit of Vedic literature — all twelve cantos.",
    books: [
      { slug: "sb-01", title: "Canto 1", subtitle: "Creation" },
      { slug: "sb-02", title: "Canto 2", subtitle: "The Cosmic Manifestation" },
      { slug: "sb-03", title: "Canto 3", subtitle: "The Status Quo" },
      { slug: "sb-04", title: "Canto 4", subtitle: "The Creation of the Fourth Order" },
      { slug: "sb-05", title: "Canto 5", subtitle: "The Creative Impetus" },
      { slug: "sb-06", title: "Canto 6", subtitle: "Prescribed Duties for Mankind" },
      { slug: "sb-07", title: "Canto 7", subtitle: "The Science of God" },
      { slug: "sb-08", title: "Canto 8", subtitle: "Withdrawal of the Cosmic Creations" },
      { slug: "sb-09", title: "Canto 9", subtitle: "Liberation" },
      { slug: "sb-10", title: "Canto 10", subtitle: "The Summum Bonum" },
      { slug: "sb-11", title: "Canto 11", subtitle: "General History" },
      { slug: "sb-12", title: "Canto 12", subtitle: "The Age of Deterioration" },
    ],
  },
  {
    id: "caitanya-caritamrta",
    title: "Sri Caitanya-caritamrta",
    blurb: "The life and teachings of Lord Caitanya.",
    books: [
      { slug: "cc-adi", title: "Adi-lila" },
      { slug: "cc-madhya", title: "Madhya-lila" },
      { slug: "cc-antya", title: "Antya-lila" },
    ],
  },
  {
    id: "other-books",
    title: "Other Books",
    blurb: "The rest of Srila Prabhupada's library.",
    books: [
      { slug: "krsna-book", title: "KRSNA, the Supreme Personality of Godhead" },
      { slug: "teachings-of-lord-caitanya", title: "Teachings of Lord Caitanya" },
      { slug: "science-of-self-realization", title: "The Science of Self-Realization" },
    ],
  },
];

export const ALL_BOOKS: Book[] = JOURNEY.flatMap((s) => s.books);
export const TOTAL_BOOKS = ALL_BOOKS.length;
