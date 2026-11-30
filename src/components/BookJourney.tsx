import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { ALL_BOOKS, JOURNEY, TOTAL_BOOKS, type BookStatus } from "../lib/books";
import { loadProgress, nextStatus, setBookStatus, statusOf, type ProgressMap } from "../lib/journey";

export default function BookJourney({ userId }: { userId: string }) {
  const [progress, setProgress] = useState<ProgressMap>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadProgress(userId).then((p) => {
      if (active) {
        setProgress(p);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const counts = useMemo(() => {
    let read = 0;
    let reading = 0;
    for (const b of ALL_BOOKS) {
      if (progress[b.slug] === "read") read++;
      else if (progress[b.slug] === "reading") reading++;
    }
    return { read, reading, pending: TOTAL_BOOKS - read - reading };
  }, [progress]);

  const pct = Math.round((counts.read / TOTAL_BOOKS) * 100);

  async function advance(slug: string) {
    const current = statusOf(progress, slug);
    const next = nextStatus(current);
    // Optimistic update
    setProgress((p) => {
      const copy = { ...p };
      if (next === "pending") delete copy[slug];
      else copy[slug] = next;
      return copy;
    });
    try {
      await setBookStatus(userId, slug, next);
    } catch (e) {
      console.error(e);
      // Revert on failure
      setProgress((p) => {
        const copy = { ...p };
        if (current === "pending") delete copy[slug];
        else copy[slug] = current;
        return copy;
      });
      alert("Could not update. Please check your connection and try again.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-24 pt-4">
      {/* Summary */}
      <div className="card mb-5">
        <div className="mb-1 flex items-center gap-2 font-semibold text-stone-800">
          <BookOpen size={18} className="text-saffron-600" /> My reading journey
        </div>
        <p className="mb-3 text-sm text-stone-500">
          Srila Prabhupada's books, one milestone at a time. Tap a book to mark it
          <span className="whitespace-nowrap"> reading → read</span>.
        </p>
        <div className="mb-2 flex items-end justify-between">
          <span className="text-3xl font-black tabular-nums text-saffron-700">
            {counts.read}
            <span className="text-lg font-bold text-stone-300"> / {TOTAL_BOOKS}</span>
          </span>
          <span className="text-sm font-medium text-stone-500">{pct}% complete</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        {counts.reading > 0 && (
          <p className="mt-2 text-xs font-medium text-amber-600">
            📖 {counts.reading} in progress right now
          </p>
        )}
        {counts.read === TOTAL_BOOKS && (
          <p className="mt-2 text-sm font-semibold text-emerald-600">
            🎉 You've read the entire canon. Hare Krishna!
          </p>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-stone-400">Loading…</div>
      ) : (
        <div className="space-y-7">
          {JOURNEY.map((stage) => {
            const stageRead = stage.books.filter((b) => progress[b.slug] === "read").length;
            return (
              <section key={stage.id}>
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-base font-bold text-stone-900">{stage.title}</h2>
                  <span className="text-xs font-medium tabular-nums text-stone-400">
                    {stageRead}/{stage.books.length}
                  </span>
                </div>
                <p className="mb-3 -mt-2 text-xs text-stone-400">{stage.blurb}</p>
                <ol className="relative">
                  {stage.books.map((book, i) => {
                    const status = statusOf(progress, book.slug);
                    const last = i === stage.books.length - 1;
                    return (
                      <li key={book.slug} className="relative flex gap-3 pb-3 last:pb-0">
                        {/* Rail: node + connector line */}
                        <div className="relative flex flex-col items-center">
                          <Node status={status} />
                          {!last && <span className="w-0.5 flex-1 bg-stone-200" />}
                        </div>
                        {/* Station */}
                        <button
                          onClick={() => advance(book.slug)}
                          className={`-mt-0.5 flex-1 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.99] ${
                            status === "read"
                              ? "border-emerald-200 bg-emerald-50"
                              : status === "reading"
                                ? "border-amber-200 bg-amber-50"
                                : "border-stone-200 bg-white hover:border-saffron-200"
                          }`}
                        >
                          <div
                            className={`text-sm font-semibold ${
                              status === "read" ? "text-emerald-800" : "text-stone-800"
                            }`}
                          >
                            {book.title}
                          </div>
                          {book.subtitle && (
                            <div className="text-xs text-stone-400">{book.subtitle}</div>
                          )}
                          {status !== "pending" && (
                            <div
                              className={`mt-0.5 text-[11px] font-medium ${
                                status === "read" ? "text-emerald-600" : "text-amber-600"
                              }`}
                            >
                              {status === "read" ? "Read ✓" : "Reading now"}
                            </div>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Node({ status }: { status: BookStatus }) {
  if (status === "read") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
        <Check size={16} strokeWidth={3} />
      </span>
    );
  }
  if (status === "reading") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-100">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
      </span>
    );
  }
  return <span className="h-7 w-7 shrink-0 rounded-full border-2 border-stone-300 bg-white" />;
}
