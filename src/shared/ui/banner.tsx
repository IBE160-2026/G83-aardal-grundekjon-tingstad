import type { ReactNode } from "react";

// banner from DESIGN.md (UX-DR12): surface, 2 px accent border, `lg` radius, text with an icon and
// no close button. It is a note with a name, so screen readers announce it (EXPERIENCE.md).

type BannerProps = {
  /** The accessible name of the note. */
  label: string;
  children: ReactNode;
};

export function Banner({ label, children }: BannerProps) {
  return (
    <section
      role="note"
      aria-label={label}
      className="flex items-start gap-3 rounded-lg border-2 border-accent bg-surface p-4"
    >
      <span aria-hidden="true" className="text-title text-accent">
        ✦
      </span>
      <p className="min-w-0 flex-1 text-body text-text">{children}</p>
    </section>
  );
}
