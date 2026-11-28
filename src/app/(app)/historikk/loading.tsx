// Loading state for Historikk (Story 3.7, UX-DR25): a static skeleton. The pulse runs only when the
// phone allows motion, so there is no movement with reduced motion.
export default function Loading() {
  return (
    <div role="status" aria-label="Laster historikken" className="flex flex-col gap-gap-card">
      <h1 className="text-display text-text">Historikk</h1>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-20 rounded-md border border-border bg-surface motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}
