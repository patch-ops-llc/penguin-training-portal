"use client";

import Link from "next/link";
import { CustomEventsNavLink } from "@/components/custom-events-nav-link";
import { TenantLockup } from "@/components/brand";
import type { FusionUatDoc } from "@/lib/fusion-uat";
import { clearFusionUatLine, signFusionUatLine } from "./actions";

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

function choiceLabel(result: string): string {
  if (result === "pass") return "Pass";
  if (result === "fail") return "Fail";
  if (result === "confirmed") return "Confirmed";
  if (result === "not-confirmed") return "Not confirmed";
  return result;
}

export function ChecklistView({
  user,
  tenant,
  doc,
  signoffs,
}: {
  user: { email: string; name: string | null; role: "PENGUIN_ADMIN" | "CLIENT_ADMIN" | "TRAINEE" };
  tenant: { slug: string; name: string; accentColor: string };
  doc: FusionUatDoc;
  signoffs: UatSignoff[];
}) {
  const isAdmin = user.role === "PENGUIN_ADMIN" || user.role === "CLIENT_ADMIN";
  const toc = [
    { id: "shared-setup", text: "Shared setup" },
    ...doc.scenarios.map((scenario) => ({ id: scenario.key, text: scenario.title })),
  ];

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
          <p className="mt-2 max-w-[44rem] whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{doc.intro}</p>
        </section>

        <nav className="mt-5 flex flex-wrap gap-2 print:hidden" aria-label="On this page" data-testid="custom-events-uat-toc">
          {toc.map((entry) => (
            <a key={entry.id} href={`#${entry.id}`} className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink-soft hover:bg-surface-sunken">
              {entry.text}
            </a>
          ))}
        </nav>

        <article className="mt-6 space-y-5" data-testid="custom-events-uat-article">
          <section id="shared-setup" className="scroll-mt-24 rounded-[14px] border border-line bg-surface px-6 py-6 shadow-sm sm:px-8">
            <h2 className="font-display text-[20px] font-semibold text-ink">Shared setup</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[14.5px] leading-relaxed text-ink-soft">
              {doc.sharedSetup.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          {doc.scenarios.map((scenario) => {
            const signed = signoffs.find((row) => row.itemKey === scenario.key);
            const choices = scenario.signoff === "confirm" ? CONFIRMED : PASS_FAIL;
            return (
              <section key={scenario.key} id={scenario.key} className="scroll-mt-24 rounded-[14px] border border-line bg-surface px-6 py-6 shadow-sm sm:px-8" data-testid={`uat-scenario-${scenario.key}`}>
                <h2 className="font-display text-[20px] font-semibold text-ink">{scenario.title}</h2>
                <h3 className="mt-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-penguin">Setup</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">{scenario.setup}</p>
                <h3 className="mt-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-penguin">Steps</h3>
                <ol className="mt-1 list-decimal space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-ink-soft">
                  {scenario.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <h3 className="mt-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-penguin">Expected</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">{scenario.expected}</p>
                <div className="mt-4 border-t border-line pt-4">
                  {signed ? (
                    <p className="text-[13px] font-semibold text-ink" data-testid={`uat-signed-${scenario.key}`}>
                      {choiceLabel(signed.result)} — {signed.actorName} — {signed.signedAtLabel}
                      {signed.notes ? ` — ${signed.notes}` : ""}
                    </p>
                  ) : (
                    <p className="text-[13px] text-ink-muted">Not signed off yet.</p>
                  )}
                  <form action={signFusionUatLine} className="mt-2 flex max-w-[40rem] flex-wrap items-end gap-2">
                    <input type="hidden" name="itemKey" value={scenario.key} />
                    <label className="min-w-[14rem] flex-1 text-[12px] text-ink-muted">
                      Notes
                      <input name="notes" defaultValue={signed?.notes ?? ""} className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-[13px] text-ink" />
                    </label>
                    {choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="submit"
                        name="result"
                        value={choice.id}
                        data-testid={`uat-sign-${scenario.key}-${choice.id}`}
                        className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink hover:bg-surface-subtle"
                      >
                        {choice.label}
                      </button>
                    ))}
                  </form>
                  {signed ? (
                    <form action={clearFusionUatLine} className="mt-2">
                      <input type="hidden" name="itemKey" value={scenario.key} />
                      <button type="submit" data-testid={`uat-clear-${scenario.key}`} className="text-[12.5px] font-semibold text-ink-muted underline">
                        Clear sign-off
                      </button>
                    </form>
                  ) : null}
                </div>
              </section>
            );
          })}

          {doc.closing ? (
            <section id="clear-the-set" className="rounded-[14px] border border-line bg-surface px-6 py-6 shadow-sm sm:px-8">
              <h2 className="font-display text-[20px] font-semibold text-ink">Clear the set</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{doc.closing}</p>
            </section>
          ) : null}
        </article>
      </main>
    </div>
  );
}
