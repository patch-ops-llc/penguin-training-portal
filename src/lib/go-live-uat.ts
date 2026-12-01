export const UAT_SIGNERS = [
  {
    id: "zach",
    label: "Zach",
    name: "Zach West",
    emails: ["zach.west@penguinstrategies.com", "zach@patchops.io"],
  },
  { id: "phil", label: "Phil", name: "Phil Shevchenko", emails: ["pshevchenko@amicoglobal.com"] },
  { id: "adolfo", label: "Adolfo", name: "Adolfo Guerra", emails: ["aguerra@pacificavenuecapital.com"] },
] as const;

export type SignerId = (typeof UAT_SIGNERS)[number]["id"];

export type OpenLine = {
  key: string;
  title: string;
  detail: string;
};

const STORED_APPROVER: Record<SignerId, "ZACH" | "PHIL" | "ADOLFO"> = {
  zach: "ZACH",
  phil: "PHIL",
  adolfo: "ADOLFO",
};

export function isSignerId(value: string): value is SignerId {
  return UAT_SIGNERS.some((signer) => signer.id === value);
}

export function storedApprover(id: SignerId): "ZACH" | "PHIL" | "ADOLFO" {
  return STORED_APPROVER[id];
}

export function signerIdFromStored(value: string): SignerId | null {
  if (value === "ZACH") return "zach";
  if (value === "PHIL") return "phil";
  if (value === "ADOLFO") return "adolfo";
  return null;
}

function normalizeName(name: string | null | undefined): string {
  return (name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function nameMatches(userName: string | null | undefined, fullName: string): boolean {
  const name = normalizeName(userName);
  const target = fullName.toLowerCase();
  return name === target || name.startsWith(`${target} `) || name.startsWith(`${target}(`) || name.startsWith(`${target},`);
}

/** Signed-in portal account. Work email wins, then the account name. */
export function signerForUser(user: { name: string | null; email: string }): SignerId | null {
  const email = user.email.trim().toLowerCase();
  const byEmail = UAT_SIGNERS.find((signer) => (signer.emails as readonly string[]).includes(email));
  if (byEmail) return byEmail.id;
  const byName = UAT_SIGNERS.find((signer) => nameMatches(user.name, signer.name));
  return byName?.id ?? null;
}

/** Zach can sign every column. Phil and Adolfo can sign only their own. */
export function canSign(actor: SignerId | null, column: SignerId): boolean {
  if (actor === "zach") return true;
  return actor !== null && actor === column;
}

export function lineKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function openLinesFromMarkdown(markdown: string): OpenLine[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let inOpen = false;
  const items: OpenLine[] = [];
  for (const line of lines) {
    const heading = /^##\s+(.+)$/.exec(line.trim());
    if (heading) {
      inOpen = heading[1].trim().toLowerCase() === "open";
      continue;
    }
    if (!inOpen) continue;
    const bullet = /^-\s+(.+)$/.exec(line.trim());
    if (!bullet) continue;
    const body = bullet[1].trim();
    const titled = /^\*\*(.+?)\*\*(.*)$/.exec(body);
    const rawTitle = (titled?.[1] ?? body).trim();
    const title = rawTitle.replace(/\.\s*$/, "").trim();
    const detail = (titled?.[2] ?? "").replace(/^\.\s*/, "").trim();
    if (!title) continue;
    items.push({ key: lineKey(title), title, detail });
  }
  return items;
}

export function markdownWithoutOpen(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const kept: string[] = [];
  let skipping = false;
  for (const line of lines) {
    const heading = /^##\s+(.+)$/.exec(line.trim());
    if (heading) {
      skipping = heading[1].trim().toLowerCase() === "open";
      if (skipping) continue;
    }
    if (skipping) continue;
    kept.push(line);
  }
  return kept.join("\n").replace(/^\n+/, "").trim();
}
