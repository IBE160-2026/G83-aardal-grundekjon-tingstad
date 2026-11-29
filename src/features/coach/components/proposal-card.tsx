import type { ChatProposal } from "../chat";

// proposal-card (Story 4.2, FR11, FR15, UX-DR23): «Forslag: endringer» with only the changed
// lines, each «før → etter» in text. «Avvis» and «Godkjenn» arrive in Story 4.3.

export function ProposalCard({ proposal }: { proposal: ChatProposal }) {
  const headingId = `proposal-${proposal.id}`;
  return (
    <section
      aria-labelledby={headingId}
      className="flex w-full max-w-[85%] flex-col gap-2 self-start rounded-lg border-2 border-accent bg-surface px-4 py-3 text-text"
    >
      <h2 id={headingId} className="text-label text-text">
        Forslag: endringer
      </h2>
      <ul className="flex flex-col gap-1">
        {proposal.lines.map((line) => (
          <li key={line} className="text-body [overflow-wrap:anywhere]">
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
