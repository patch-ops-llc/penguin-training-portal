"use client";

import Link from "next/link";
import { GoLiveNavLink } from "@/components/go-live-nav-link";
import { TenantLockup } from "@/components/brand";
import { buildToc, KnowledgeMarkdown } from "@/components/knowledge-markdown";

export function ReadinessView({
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
    <div className="min-h-screen bg-surface-subtle text-ink" data-testid="golive-readiness">
      <header className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8 py-4">
          <TenantLockup tenantSlug={tenant.slug} tenantName={tenant.name} accentColor={tenant.accentColor} height={28} />
          <nav className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Main">
            <Link href="/launchpad" className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle">
              Launchpad
            </Link>
            <Link
              href="/knowledge"
              data-testid="nav-knowledge-link"
              className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle"
            >
              Knowledge Library
            </Link>
            <GoLiveNavLink current className="rounded-md bg-penguin-soft px-2.5 py-1 font-penguin font-semibold text-penguin" />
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

      <main className="mx-auto max-w-[1240px] px-8 py-8">
        <section className="rounded-[14px] border border-line bg-surface px-7 py-6 shadow-[0_1px_3px_rgba(45,62,80,0.05)]">
          <p className="font-penguin text-[12px] font-semibold uppercase tracking-[0.08em] text-penguin">AMICO HubSpot Portal 44592643</p>
          <h1 className="mt-1 font-display text-[26px] font-bold text-ink" data-testid="golive-readiness-title">
            Go-live readiness
          </h1>
        </section>

        <nav className="mt-5 flex flex-wrap gap-2 print:hidden" aria-label="On this page" data-testid="golive-readiness-toc">
          {toc.map((entry) => (
            <a
              key={entry.id}
              href={`#${entry.id}`}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink-soft hover:bg-surface-sunken"
            >
              {entry.text.replaceAll("`", "")}
            </a>
          ))}
        </nav>

        <article
          className="knowledge-prose mt-6 min-w-0 rounded-[14px] border border-line bg-surface px-6 py-8 shadow-sm sm:px-8 [&_.knowledge-table]:w-full [&_.knowledge-table]:table-fixed [&_th]:align-top [&_td]:align-top [&_td]:break-words [&_code]:break-words [&_th:nth-child(1)]:w-[22%] [&_th:nth-child(2)]:w-[15%] [&_th:nth-child(3)]:w-[16%] [&_th:nth-child(4)]:w-[14%] [&_th:nth-child(5)]:w-[33%]"
          data-testid="golive-readiness-article"
        >
          <KnowledgeMarkdown markdown={markdown} />
        </article>
      </main>
    </div>
  );
}
