/** Three dots in the agents' colours, and the name. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
      <span aria-hidden="true" className="flex -space-x-1">
        <span className="size-3.5 rounded-full bg-gold" />
        <span className="size-3.5 rounded-full bg-teal" />
        <span className="size-3.5 rounded-full bg-coral" />
      </span>
      <span translate="no">Agent Trio</span>
    </span>
  );
}

export function SiteHeader({ onHome }: { onHome: () => void }) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <button type="button" onClick={onHome} className="rounded-md transition-opacity hover:opacity-80" aria-label="Agent Trio, start a new plan">
          <Logo />
        </button>
        <a href="#how" onClick={onHome} className="rounded-md px-2 py-2 text-sm text-muted transition-colors hover:text-ink">
          How it works
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted sm:px-8">
        <span>© 2026 <span translate="no">Agent Trio</span>. Plans come from live Gemini calls on your inputs.</span>
        <span>Nothing is booked or paid.</span>
      </div>
    </footer>
  );
}
