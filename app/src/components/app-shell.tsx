import type { ReactNode } from "react";

export function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 9h10M7 13h6M7 17h4" />
    </svg>
  );
}

/** Minimal header band used on the loading / error / empty screens. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="band">
        <div className="band-inner">
          <div className="brand-row">
            <span className="brand">
              <BrandMark />
              Rent due board
            </span>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </>
  );
}
