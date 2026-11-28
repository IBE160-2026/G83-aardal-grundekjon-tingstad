// A small, purely decorative confetti layer behind the finished-session popup (Story 3.8, UX-DR29,
// should-have). CSS only, it plays once, it is hidden from screen readers, it never takes pointer
// events, and it sits behind the content, so it never covers or delays the result or «Ferdig».
// With reduced motion it is not rendered at all; a calm static marker shows instead.

const COLORS = ["bg-primary", "bg-accent", "bg-success"] as const;

// Fixed positions and delays, so the layer is the same on the server and in the browser.
const PIECES = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 7) % 10) / 20,
  size: i % 3 === 0 ? "size-2" : "h-3 w-1.5",
  color: COLORS[i % COLORS.length],
}));

export function Confetti() {
  return (
    <>
      <div
        aria-hidden="true"
        data-testid="confetti"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden motion-reduce:hidden"
      >
        {PIECES.map((piece, i) => (
          <span
            key={i}
            className={`absolute top-0 rounded-sm ${piece.size} ${piece.color}`}
            style={{
              left: `${piece.left}%`,
              animation: `confetti-fall 1.6s ease-out ${piece.delay}s both`,
            }}
          />
        ))}
      </div>
      {/* With reduced motion: a calm, static marker instead of movement. */}
      <span
        aria-hidden="true"
        data-testid="confetti-static"
        className="hidden text-title text-accent motion-reduce:block"
      >
        ✦
      </span>
    </>
  );
}
