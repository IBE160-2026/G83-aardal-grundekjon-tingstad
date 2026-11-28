import Link from "next/link";

import { buttonClass } from "@/shared/ui/button";

// The same page for a session that does not exist, is not finished or belongs to someone else.
export default function HistoryNotFound() {
  return (
    <>
      <h1 className="text-display text-text">Fant ikke økta</h1>
      <p className="text-body text-text-muted">
        Denne økta finnes ikke i historikken din. Gå tilbake for å se øktene du har fullført.
      </p>
      <Link href="/historikk" className={buttonClass("secondary")}>
        Tilbake til historikken
      </Link>
    </>
  );
}
