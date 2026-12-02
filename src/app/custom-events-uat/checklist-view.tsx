"use client";

import Link from "next/link";
import { CustomEventsNavLink } from "@/components/custom-events-nav-link";
import { TenantLockup } from "@/components/brand";
import { buildToc, KnowledgeMarkdown } from "@/components/knowledge-markdown";
import type { OpenLine } from "@/lib/go-live-uat";
import { signFusionUatLine } from "./actions";

export type UatSignoff = {
  itemKey: string;
  result: string;
  notes: string;
  actorName: string;
  signedAtLabel: string;
};

const PASS_FAIL = [
  { id: "pass", label: "Pass" },
  { id: "fail", label: "Fail" },
] as const;

const CONFIRMED = [
  { id: "confirmed", label: "Confirmed" },
  { id: "not-confirmed", label: "Not confirmed" },
] as const;

export function ChecklistView({
  user,
  tenant,
  markdown,
  body,
  openLines,
  signoffs,
}: {
  user: { email: string; name: string | null; role: "PENGUIN_ADMIN" | "CLIENT_ADMIN" | "TRAINEE" };
  tenant: { slug: string; name: string; accentColor: string };
  markdown: string;
  body: string;
  openLines: OpenLine[];
  signoffs: UatSignoff[];
}) {
  const isAdmin = user.role === "PENGUIN_ADMIN" || user.role === "CLIENT_ADMIN";
  const toc = buildToc(markdown).filter((entry) => entry.level === 2);

  return (
    <div className="min-h-screen bg-surface-subtle text-ink" data-testid="custom-events-uat">
      <header className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-8 py-4">
          <TenantLockup tenantSlug={tenant.slug} tenantName={tenant.name} accentColor={tenant.accentColor} height={28} />
          <nav className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Main">
            <Link href="/launchpad" className="rounded-md border border-line px-2.5 py-1 font-medium text-ink-soft hover:bg-surface-subtle">
              Launchpad
            </Link>
            <CustomEventsNavLink current className="rounded-md bg-penguin-soft px-2.5 py-1 font-penguin font-semibold text-penguin" />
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
          <p className="font-penguin text-[12px] font-semibold uppercase tracking-[0.08em] text-penguin">2–4 Dec 2026 · America/Chicago</p>
          <h1 className="mt-1 font-display text-[26px] font-bold text-ink" data-testid="custom-events-uat-title">
            Custom events UAT
          </h1>
          <p className="mt-2 max-w-[40rem] text-[15px] leading-relaxed text-ink-soft">
            Production sign-off for Fusion custom events on fusionmedstaff.com, HubSpot portal 2305717. The training track is separate and stays on the launchpad.
          </p>
        </section>

        <nav className="mt-5 flex flex-wrap gap-2 print:hidden" aria-label="On this page" data-testid="custom-events-uat-toc">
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

        <article className="knowledge-prose mt-6 min-w-0 rounded-[14px] border border-line bg-surface px-6 py-8 shadow-sm sm:px-8" data-testid="custom-events-uat-article">
          <h2 id="open" className="scroll-mt-24 font-display text-[20px] font-semibold text-ink">
            Open
          </h2>
          <ul className="mt-3 list-disc space-y-5 pl-5 text-[14.5px] text-ink-soft" data-testid="custom-events-open-items">
            {openLines.map((line) => {
              const signed = signoffs.find((row) => row.itemKey === line.key);
              const choices = line.key === "snowflake-sync-limitation-confirmation" ? CONFIRMED : PASS_FAIL;
              return (
                <li key={line.key} className="leading-relaxed">
                  <strong className="font-semibold text-ink">{line.title}.</strong> {line.detail}
                  {signed ? (
                    <p className="mt-2 text-[13px] font-semibold text-ink" data-testid={`uat-signed-${line.key}`}>
                      {choiceLabel(signed.result)} — {signed.actorName} — {signed.signedAtLabel}
                      {signed.notes ? ` — ${signed.notes}` : ""}
                    </p>
                  ) : (
                    <form action={signFusionUatLine} className="mt-2 flex max-w-[36rem] flex-wrap items-end gap-2">
                      <input type="hidden" name="itemKey" value={line.key} />
                      <label className="min-w-[12rem] flex-1 text-[12px] text-ink-muted">
                        Notes
                        <input
                          name="notes"
                          className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[13px] text-ink"
                        />
                      </label>
                      {choices.map((choice) => (
                        <button
                          key={choice.id}
                          type="submit"
                          name="result"
                          value={choice.id}
                          data-testid={`uat-sign-${line.key}-${choice.id}`}
                          className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink hover:bg-surface-subtle"
                        >
                          {choice.label}
                        </button>
                      ))}
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          <KnowledgeMarkdown markdown={body} />
        </article>
      </main>
    </div>
  );
}

function choiceLabel(result: string): string {
  if (result === "pass") return "Pass";
  if (result === "fail") return "Fail";
  if (result === "confirmed") return "Confirmed";
  if (result === "not-confirmed") return "Not confirmed";
  return result;
}
