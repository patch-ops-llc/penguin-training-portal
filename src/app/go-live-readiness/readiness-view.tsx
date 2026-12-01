"use client";

import Link from "next/link";
import { GoLiveNavLink } from "@/components/go-live-nav-link";
import { TenantLockup } from "@/components/brand";
import { buildToc, KnowledgeMarkdown } from "@/components/knowledge-markdown";
import { UAT_SIGNERS, canSign, type OpenLine, type SignerId } from "@/lib/go-live-uat";
import { approveGoLiveLine } from "./actions";

export function ReadinessView({
  user,
  tenant,
  markdown,
  body,
  openLines,
  approvals,
  actor,
}: {
  user: { email: string; name: string | null; role: "PENGUIN_ADMIN" | "CLIENT_ADMIN" | "TRAINEE" };
  tenant: { slug: string; name: string; accentColor: string };
  markdown: string;
  body: string;
  openLines: OpenLine[];
  approvals: { itemKey: string; approver: SignerId }[];
  actor: SignerId | null;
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
          <p className="font-penguin text-[12px] font-semibold uppercase tracking-[0.08em] text-penguin">Tuesday, December 1, 2026</p>
          <h1 className="mt-1 font-display text-[26px] font-bold text-ink" data-testid="golive-readiness-title">
            Go-live readiness
          </h1>
          <p className="mt-2 max-w-[40rem] text-[15px] leading-relaxed text-ink-soft">
            Executive brief for the 3:30 PM CST go/no-go.
          </p>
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
          className="knowledge-prose mt-6 min-w-0 rounded-[14px] border border-line bg-surface px-6 py-8 shadow-sm sm:px-8"
          data-testid="golive-readiness-article"
          data-signer={actor ?? "none"}
        >
          <h2 id="open" className="scroll-mt-24 font-display text-[20px] font-semibold text-ink">
            Open
          </h2>
          <ul className="mt-3 list-disc space-y-4 pl-5 text-[14.5px] text-ink-soft" data-testid="golive-open-items">
            {openLines.map((line) => (
              <li key={line.key} className="leading-relaxed">
                <strong className="font-semibold text-ink">{line.title}.</strong> {line.detail}
                <div className="mt-2 grid max-w-[22rem] grid-cols-3 gap-2" role="group" aria-label={`${line.title} sign-off`}>
                  {UAT_SIGNERS.map((signer) => {
                    const approved = approvals.some((row) => row.itemKey === line.key && row.approver === signer.id);
                    const enabled = canSign(actor, signer.id) && !approved;
                    const state = approved ? "Approved" : "Not yet";
                    return (
                      <form key={signer.id} action={approveGoLiveLine}>
                        <input type="hidden" name="itemKey" value={line.key} />
                        <input type="hidden" name="approver" value={signer.id} />
                        <button
                          type="submit"
                          disabled={!enabled}
                          aria-pressed={approved}
                          aria-label={`${signer.name} on ${line.title}, ${state}`}
                          data-testid={`golive-uat-${line.key}-${signer.id}`}
                          data-state={approved ? "approved" : "open"}
                          className={
                            approved
                              ? "w-full rounded-md bg-success-soft px-2 py-1.5 text-center leading-tight text-success"
                              : enabled
                                ? "w-full rounded-md border border-line bg-surface px-2 py-1.5 text-center leading-tight text-ink hover:bg-surface-subtle"
                                : "w-full cursor-not-allowed rounded-md border border-line bg-surface-sunken px-2 py-1.5 text-center leading-tight text-ink-muted"
                          }
                        >
                          <span className="block text-[12.5px] font-semibold">{signer.label}</span>
                          <span className="block text-[11px] font-medium">{state}</span>
                        </button>
                      </form>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
          <KnowledgeMarkdown markdown={body} />
        </article>
      </main>
    </div>
  );
}
