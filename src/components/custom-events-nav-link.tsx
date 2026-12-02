import Link from "next/link";

export const CUSTOM_EVENTS_HREF = "/custom-events-uat";
export const CUSTOM_EVENTS_LABEL = "Custom events UAT";

export function CustomEventsNavLink({ className, current = false }: { className: string; current?: boolean }) {
  return (
    <Link href={CUSTOM_EVENTS_HREF} data-testid="nav-custom-events-uat-link" aria-current={current ? "page" : undefined} className={className}>
      {CUSTOM_EVENTS_LABEL}
    </Link>
  );
}
