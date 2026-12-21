import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, inputClass, primaryButton } from "@/components/auth-card";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { approveOAuthConsent, denyOAuthConsent } from "./actions";

export const dynamic = "force-dynamic";

type Search = {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
};

export default async function OAuthAuthorizePage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await getCurrentUser();
  const sp = await searchParams;
  const next = `/oauth/authorize?${new URLSearchParams(sp as Record<string, string>).toString()}`;
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);

  const clientId = sp.client_id ?? "";
  const redirectUri = sp.redirect_uri ?? "";
  if (!clientId || !redirectUri || sp.response_type !== "code" || !sp.code_challenge) {
    return (
      <AuthCard title="Invalid request" description="This OAuth authorization request is missing required parameters.">
        <Link href="/launchpad" className="text-[13.5px] text-[#4c32b7] hover:underline">
          Back to Launchpad
        </Link>
      </AuthCard>
    );
  }

  const client = await db.mcpOAuthClient.findUnique({ where: { id: clientId } });
  if (!client || !client.redirectUris.includes(redirectUri)) {
    return (
      <AuthCard title="Unknown client" description="The OAuth client or redirect URI is not registered.">
        <Link href="/launchpad" className="text-[13.5px] text-[#4c32b7] hover:underline">
          Back to Launchpad
        </Link>
      </AuthCard>
    );
  }

  const tenants =
    user.role === "PENGUIN_ADMIN"
      ? await db.tenant.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } })
      : user.tenantId
        ? await db.tenant.findMany({ where: { id: user.tenantId, status: "ACTIVE" } })
        : [];

  const defaultTenantId = user.tenantId ?? tenants[0]?.id ?? "";

  return (
    <AuthCard
      title="Connect an AI assistant"
      description={`Allow ${client.clientName} to access Penguin Context Layer (tenant-scoped SOPs and HubSpot playbooks) on your behalf.`}
    >
      <div className="mb-4 space-y-2 rounded-md border border-[#e4e2ee] bg-[#f6f5fb] p-4 text-[13px]">
        <p>
          <span className="font-medium">Signed in as:</span> {user.email}
        </p>
        <p>
          <span className="font-medium">Scopes:</span> {sp.scope || "context:read telemetry:write"}
        </p>
        <p className="text-[12.5px] text-[#5c5670]">
          Live HubSpot CRM reads/writes still use HubSpot&apos;s official MCP. Penguin supplies division playbooks, stage gates, and guardrails only.
        </p>
      </div>

      <form action={approveOAuthConsent} className="space-y-4">
        <input type="hidden" name="client_id" value={clientId} />
        <input type="hidden" name="redirect_uri" value={redirectUri} />
        <input type="hidden" name="response_type" value={sp.response_type} />
        <input type="hidden" name="scope" value={sp.scope ?? ""} />
        <input type="hidden" name="state" value={sp.state ?? ""} />
        <input type="hidden" name="code_challenge" value={sp.code_challenge} />
        <input type="hidden" name="code_challenge_method" value={sp.code_challenge_method ?? "S256"} />

        {user.role === "PENGUIN_ADMIN" && tenants.length > 1 ? (
          <label className="block space-y-1.5 text-[13.5px]">
            <span className="font-medium">Context tenant</span>
            <select name="tenant_id" defaultValue={defaultTenantId} className={inputClass} data-testid="oauth-tenant-select">
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <input type="hidden" name="tenant_id" value={defaultTenantId} />
        )}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton} data-testid="oauth-approve-btn">
            Approve access
          </button>
          <button
            type="submit"
            formAction={denyOAuthConsent}
            className="rounded-full border border-[#8a8a9a] px-4 py-2 text-[13.5px] font-medium text-[#333]"
            data-testid="oauth-deny-btn"
          >
            Deny
          </button>
        </div>
      </form>
    </AuthCard>
  );
}