import Link from "next/link";

export const RUNBOOK_HREF = "/runbook";
export const RUNBOOK_LABEL = "Solution runbook";

export function RunbookNavLink({ className, current = false }: { className: string; current?: boolean }) {
  return (
    <Link href={RUNBOOK_HREF} data-testid="nav-runbook-link" aria-current={current ? "page" : undefined} className={className}>
      {RUNBOOK_LABEL}
    </Link>
  );
}
