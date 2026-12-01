import type { ReactNode } from "react";

import { cn } from "@/components/panelo-ui/lib/utils";
import { AUTHOR, TOOLS } from "@/lib/site";

const link = "rounded-md px-2.5 py-1.5 text-[13.5px] leading-5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The header every page shares. The phone menu is a <details>, so it works with JavaScript off. */
export function SiteHeader({ current }: { current?: string }) {
  const items = [...TOOLS, { href: "/about", nav: "About" }];
  const list = (extra: string) =>
    items.map((t) => (
      <a key={t.href} href={t.href} aria-current={current === t.href ? "page" : undefined} className={cn(link, extra, current === t.href && "bg-muted text-foreground")}>
        {t.nav}
      </a>
    ));
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[66rem] items-center gap-4 px-4 sm:px-8">
        <a href="/" className="text-[15px] font-semibold tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          megawatt<span className="font-normal text-muted-foreground">.fun</span>
        </a>
        <nav aria-label="Main navigation" className="ml-2 hidden items-center gap-0.5 md:flex">{list("")}</nav>
        <details className="group relative ml-auto md:hidden">
          <summary className="flex size-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-muted [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true"><path fill="currentColor" d="M2 14.8h16V16H2zm0-5.4h16v1.2H2zM2 4h16v1.2H2z" /></svg>
          </summary>
          <nav aria-label="Main navigation" className="absolute right-0 top-12 flex w-56 flex-col gap-0.5 rounded-xl bg-card p-2 shadow-lg ring-1 ring-foreground/10">{list("py-3")}</nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[66rem] px-4 pb-10 pt-6 text-[12.5px] leading-5 text-muted-foreground sm:px-8">
      <nav aria-label="Site" className="flex flex-wrap gap-x-5 border-t border-border/70 pt-3">
        {[["/about", "About"], ["/sources", "Sources"], ["/contact", "Contact"], ["/privacy", "Privacy"]].map(([h, t]) => (
          <a key={h} href={h} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">{t}</a>
        ))}
      </nav>
      <p className="mt-1 max-w-[42rem]">
        megawatt.fun is an independent project by {AUTHOR.name}. It is not affiliated with or endorsed by Base Power or any company named on it. Figures are public data or labelled estimates.
      </p>
    </footer>
  );
}

export function Page({ current, children }: { current?: string; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-40 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring">Skip to the page</a>
      <SiteHeader current={current} />
      <main id="main" className="mx-auto w-full max-w-[66rem] flex-1 px-4 pb-8 pt-8 sm:px-8 sm:pt-12">{children}</main>
      <SiteFooter />
    </>
  );
}
