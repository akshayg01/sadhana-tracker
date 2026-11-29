import { useEffect, useState } from "react";
import { getCoverUrl } from "../lib/branding";

/** Congregation group photo across the top, YouTube-banner style.
 *  Renders nothing until an admin has set a cover. */
export default function CoverBanner() {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    getCoverUrl().then(setUrl);
  }, []);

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
