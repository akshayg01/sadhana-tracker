// Sharanagati brand marks. Assets live in /public/brand.
//  - LogoMark: the lotus mark on a transparent background (any surface).
//  - LogoFull: mark + "Sharanagati" wordmark (dark text — use on light surfaces).

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return <img src="/brand/logo-mark.png" alt="Sharanagati" className={className} loading="eager" />;
}

export function LogoFull({ className = "h-8" }: { className?: string }) {
  return <img src="/brand/logo-full.png" alt="Sharanagati" className={className} loading="eager" />;
}
