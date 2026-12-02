/** Default Resend `From` for invite, password-reset, and magic-link email. */
export const DEFAULT_INVITE_EMAIL_FROM = "Penguin Training Portal <training-portal@mailrouter.io>";

const PATCHOPS_DOMAIN_RE = /^(?:[\w.-]+\.)*patchops\.io$/i;

export function extractFromAddress(from: string): string {
  const angle = from.match(/<([^>]+)>/);
  return (angle ? angle[1] : from).trim();
}

export function extractFromDomain(from: string): string | null {
  const address = extractFromAddress(from);
  const at = address.lastIndexOf("@");
  if (at < 0) return null;
  return address.slice(at + 1).toLowerCase();
}

export function isPatchopsSenderDomain(domain: string): boolean {
  return PATCHOPS_DOMAIN_RE.test(domain.trim());
}

/**
 * Rewrites patchops.io (and `*.patchops.io`) mailbox domains to mailrouter.io, keeping display name and local-part.
 */
export function rewritePatchopsToMailrouter(from: string): string {
  const raw = from.trim();
  const wrapped = raw.match(/^(.*)<([^>]+)>\s*$/);
  const displayPrefix = wrapped ? wrapped[1].trim() : "";
  const address = (wrapped ? wrapped[2] : raw).trim();
  const at = address.lastIndexOf("@");
  if (at < 0) return raw;

  const localPart = address.slice(0, at);
  const domain = address.slice(at + 1);
  if (!isPatchopsSenderDomain(domain)) return raw;

  const mailrouterAddress = `${localPart}@mailrouter.io`;
  if (displayPrefix) {
    const needsSpace = displayPrefix.length > 0 && !displayPrefix.endsWith(" ");
    return `${displayPrefix}${needsSpace ? " " : ""}<${mailrouterAddress}>`;
  }
  return mailrouterAddress;
}

/**
 * Resolves EMAIL_FROM for outbound transactional mail.
 * Empty values use {@link DEFAULT_INVITE_EMAIL_FROM}; patchops.io senders are rewritten to mailrouter.io.
 */
export function resolveEmailFrom(envValue: string | undefined): string {
  const trimmed = envValue?.trim();
  if (!trimmed) return DEFAULT_INVITE_EMAIL_FROM;
  const domain = extractFromDomain(trimmed);
  if (domain && isPatchopsSenderDomain(domain)) return rewritePatchopsToMailrouter(trimmed);
  return trimmed;
}

/** True when the configured sender is acceptable for invite delivery (mailrouter.io only). */
export function isMailrouterInviteSender(from: string): boolean {
  return extractFromDomain(from) === "mailrouter.io";
}

/** From address passed to Resend for invites, resets, and magic links. */
export function resolveOutboundEmailFrom(envValue: string | undefined): string {
  const from = resolveEmailFrom(envValue);
  return isMailrouterInviteSender(from) ? from : DEFAULT_INVITE_EMAIL_FROM;
}