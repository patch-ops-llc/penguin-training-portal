import Link from "next/link";

export const GO_LIVE_HREF = "/go-live-readiness";
export const GO_LIVE_LABEL = "Go-live readiness";

export function GoLiveNavLink({ className, current = false }: { className: string; current?: boolean }) {
  return (
    <Link href={GO_LIVE_HREF} data-testid="nav-golive-readiness-link" aria-current={current ? "page" : undefined} className={className}>
      {GO_LIVE_LABEL}
    </Link>
  );
}
