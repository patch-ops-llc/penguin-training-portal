"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function withTenant(href: string, tenantSlug?: string | null, isPenguinAdmin?: boolean) {
  if (isPenguinAdmin && tenantSlug) return `${href}${href.includes("?") ? "&" : "?"}tenant=${encodeURIComponent(tenantSlug)}`;
  return href;
}

export function AdminNav({ isPenguinAdmin, tenantSlug }: { isPenguinAdmin: boolean; tenantSlug?: string | null }) {
  const pathname = usePathname();
  const fusion = tenantSlug === "fusion";
  const items: { href: string; label: string; exact: boolean; testId?: string }[] = [
    { href: "/admin", label: "Users & invites", exact: true },
    { href: "/admin/context", label: "Context Studio", exact: false, testId: "nav-context-studio" },
    ...(fusion ? [] : [{ href: "/knowledge", label: "Knowledge library", exact: false }]),
    fusion
      ? { href: "/custom-events-uat", label: "Custom events UAT", exact: false, testId: "nav-custom-events-uat-link" }
      : { href: "/go-live-readiness", label: "Go-live readiness", exact: false, testId: "nav-golive-readiness-link" },
    ...(fusion ? [{ href: "/runbook", label: "Solution runbook", exact: false, testId: "nav-runbook-link" }] : []),
    { href: "/admin/progress", label: "Completion matrix", exact: false },
    { href: "/admin/attempts", label: "Module attempts", exact: false },
    { href: "/admin/activity", label: "Access log", exact: false },
    { href: "/admin/audit", label: "Admin audit", exact: false },
    ...(isPenguinAdmin ? [{ href: "/admin/tenants", label: "Tenants", exact: false }] : []),
  ];

  return (
    <nav className="flex flex-wrap items-center gap-1" aria-label="Admin sections">
      {items.map((item) => {
        const href = withTenant(item.href, tenantSlug, isPenguinAdmin);
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={href}
            data-testid={item.testId}
            className={`rounded-md px-3 py-1.5 text-[13.5px] font-medium ${
              active ? "bg-penguin-soft text-penguin" : "text-[#4a4660] hover:bg-[#f2f0fa]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
