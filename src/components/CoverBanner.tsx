import { useEffect, useState } from "react";
import { getCoverUrl } from "../lib/branding";

/** Congregation banner across the top, YouTube style. Prefers the devotee's own
 *  group photo; falls back to the congregation-wide cover. Renders nothing until
 *  one is set. */
export default function CoverBanner({ groupCoverUrl }: { groupCoverUrl?: string | null }) {
  const [globalUrl, setGlobalUrl] = useState<string | null>(null);

  useEffect(() => {
    getCoverUrl().then(setGlobalUrl);
  }, []);

  const url = groupCoverUrl || globalUrl;
  if (!url) return null;
  return (
    <div className="mx-auto w-full max-w-2xl">
      <img
        src={url}
        alt="Our congregation"
        className="aspect-[16/5] w-full object-cover sm:rounded-b-2xl"
        loading="eager"
      />
    </div>
  );
}
