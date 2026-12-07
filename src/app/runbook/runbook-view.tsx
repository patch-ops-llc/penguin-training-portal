"use client";

import Link from "next/link";
import { CustomEventsNavLink } from "@/components/custom-events-nav-link";
import { RunbookNavLink } from "@/components/runbook-nav-link";
import { TenantLockup } from "@/components/brand";
import { KnowledgeMarkdown, buildToc } from "@/components/knowledge-markdown";

export function RunbookView({
  user,
  tenant,
  markdown,
}: {
  user: { email: string; name: string | null; role: "PENGUIN_ADMIN" | "CLIENT_ADMIN" | "TRAINEE" };
  tenant: { slug: string; name: string; accentColor: string };
  markdown: string;
}) {
  const isAdmin = user.role === "PENGUIN_ADMIN" || user.role === "CLIENT_ADMIN";
  const toc = buildToc(markdown).filter((entry) => entry.level === 2);

  return (
    <div className="min-h-screen bg-surface-subtle text-ink" data-testid="fusion-runbook">
      <header className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8 py-4">
          <TenantLockup tenantSlug={tenant.slug} tenantName={tenant.name} accentColor={tenant.accentColor} height={28} />
          <nav className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Main">
            <Link href="/launchpad" className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle">
              Launchpad
            </Link>
            <CustomEventsNavLink className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle" />
            <RunbookNavLink current className="rounded-md bg-penguin-soft px-2.5 py-1 font-penguin font-semibold text-penguin" />
            {isAdmin ? (
              <Link href="/admin" className="rounded-md border border-line px-2.5 py-1 text-ink-soft hover:bg-surface-subtle">
                Admin
              </Link>
            ) : null}
            <Link href="/account" className="text-ink-muted hover:text-ink hover:underline">
              {user.name ?? user.email}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1240px] gap-8 px-8 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="print:hidden lg:sticky lg:top-6 lg:self-start" data-testid="runbook-toc">
          <p className="font-penguin text-[11px] font-semibold uppercase tracking-[0.08em] text-penguin">On this page</p>
          <nav className="mt-3 text-[13px]" aria-label="Runbook sections">
            <ul className="space-y-1.5">
              {toc.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className="text-ink-soft hover:text-penguin hover:underline">
                    {entry.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <article
          className="rounded-[14px] border border-line bg-surface px-8 py-8 shadow-[0_1px_3px_rgba(45,62,80,0.05)] print:border-0 print:shadow-none"
          data-testid="runbook-article"
        >
          <p className="font-penguin text-[12px] font-semibold uppercase tracking-[0.08em] text-penguin">Fusion Medical Staffing</p>
          <div className="knowledge-prose mt-2 max-w-[760px]">
            <KnowledgeMarkdown markdown={markdown} />
          </div>
        </article>
      </main>
    </div>
  );
}
