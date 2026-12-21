/** AMICO Context Graph + MCP prompt seeds (idempotent; respects adminEdited). */

export const AMICO_PIPELINE_SPECS = [
  {
    division: "Security Fence",
    pipelineName: "Security Fence Project",
    hubspotPipelineId: "933071366",
    stages: [
      "Planning",
      "Design (Project Specification)",
      "Engineering",
      "Budgeting / Budgetary Quote",
      "RFQ / Bidding",
      "Awarded",
      "Submittals",
      "In Production",
      "Shipping",
      "Installation",
      "Closed",
      "Closed - Lost",
    ],
    gates: ["Drawings Received at Design", "Engineering Required at Engineering", "Project / Handoff Required at Awarded", "Lost Reason at Closed - Lost"],
  },
  {
    division: "Architecture",
    pipelineName: "Architecture Project",
    hubspotPipelineId: "88256926",
    stages: ["Qualified", "Specification / Design Development", "Budget / ROM", "Quote Pending / In Progress", "Quote Submitted", "Award / PO Pending", "Awarded - Won", "Closed - Lost"],
    gates: ["Budget Amount + Budget Delivered Date at Budget / ROM", "Lost Reason at Closed - Lost"],
  },
  { division: "FRP", pipelineName: "FRP Project / Fabrication", hubspotPipelineId: "933071371", stages: ["Planning & Engineering", "Design", "RFQ Bidding", "Awarded - Won", "Closed - Lost"], gates: [] },
  { division: "Industrials", pipelineName: "Industrial", hubspotPipelineId: "949215359", stages: ["Qualified", "Quotes Pending", "In Progress", "Quoted", "Follow Up", "Awarded - Won", "Closed - Lost"], gates: [] },
  { division: "Security Mesh", pipelineName: "Security Mesh", hubspotPipelineId: "949238341", stages: ["Qualified", "Quote Pending", "Quoted", "Shipping", "Awarded - Won", "Closed - Lost"], gates: [] },
  { division: "Building Products", pipelineName: "Building Products", hubspotPipelineId: "949248690", stages: ["Qualified", "Quote Pending", "Quoted", "Awarded - Won", "Closed - Lost"], gates: [] },
  { division: "AMF", pipelineName: "AMF", hubspotPipelineId: "947275298", stages: ["Qualified", "Quote Pending Engineering", "Quote Pending", "Quoted", "Awarded - Won", "Closed - Lost"], gates: ["Estimator / Technical Owner before engineering stages"] },
  { division: "APC and Diamond", pipelineName: "Perforated", hubspotPipelineId: "949248689", stages: ["Qualified", "Quote Pending", "Quoted", "Awarded - Won", "Closed - Lost"], gates: [] },
  { division: null, pipelineName: "Global (shadow rollup)", hubspotPipelineId: "default", stages: ["Qualified", "Developing", "Quote Pending / In Progress", "Quote Submitted", "Closed Won", "Closed Lost"], gates: ["Shadow Deal association label to division deals"] },
  { division: null, pipelineName: "Project Pipeline", hubspotObjectType: "0-970", stages: ["Unassigned", "Planning", "Submittals", "In Production", "Shipping", "Installation", "On Hold", "Completed", "Cancelled"], gates: ["Project Plan phase checklists sync to linked Deal"] },
  { division: null, pipelineName: "Delivery Board", hubspotObjectType: "0-970", stages: ["Post-award delivery columns mirror Deal Awarded→Closed path"], gates: [] },
];

const QUOTING_DIVISIONS = [
  { division: "Security Fence", tool: "Estimating Workbook → Penguin Quote Ingestion Tool", epicor: true, nativeQuotes: false },
  { division: "Architecture", tool: "Estimating Workbook → Quote Ingestion Tool", epicor: false, nativeQuotes: true },
  { division: "FRP", tool: "Epicor read-only quote sync on Epicor Quotes object", epicor: true, nativeQuotes: false },
  { division: "Industrials", tool: "Epicor / Transactional Standard pipeline", epicor: true, nativeQuotes: false },
  { division: "Security Mesh", tool: "Division quoting guide workflow", epicor: false, nativeQuotes: true },
  { division: "Building Products", tool: "Transactional quoting in HubSpot", epicor: false, nativeQuotes: true },
  { division: "AMF", tool: "Paperless Parts → HubSpot AMF pipeline at Quoted", epicor: false, nativeQuotes: false },
  { division: "APC and Diamond", tool: "Access (APC) / Oracle routes per quoting guide", epicor: false, nativeQuotes: true },
];

function workspaceOverviewMd() {
  return `# AMICO HubSpot workspace + Penguin Context Layer

**Hub ID:** 44592643  
**Portal:** AMICO production Smart CRM (read-only schema sync into Penguin; no customer PII stored in Penguin).

## Dual-MCP pattern (recommended)

1. **HubSpot official MCP** — live CRM reads/writes (contacts, companies, deals, tasks, notes) against Hub ID 44592643.
2. **Penguin Context Layer MCP** (\`/api/mcp\`) — tenant SOPs, pipeline/stage gates, division quoting playbooks, custom object schemas, guardrails, and prompt templates seeded for AMICO.

Optional: connect a HubSpot private app in Penguin admin to refresh pipeline/property definitions into the Context Graph (\`HUBSPOT_SYNC\` source) without storing deal or contact records.

## AMICO-specific systems

- **Epicor Quotes** (\`2-68879865\`): read-only sync for many industrial divisions; do not edit quote economics in HubSpot.
- **Native HubSpot quotes**: Architecture, Security Mesh, Building Products, APC — send via Share/link/PDF.
- **Microsoft 365 Outlook add-in**: reps log email/calendar from Outlook; training covers Profile & inbox connection.
- **Pipedrive legacy properties**: historical migration fields — do not delete without Sales Ops approval.

## CRM bookmarks

Contacts, Companies, Deals, Projects, Epicor Quotes, Addresses, Segments (Lists), Tasks — hide unused objects (Orders, Tickets clutter).

## Cross-division companies

Use Parent/Child hierarchy and the **Cross-Division Activity Card** (Primary Division, Divisions Active, Most Recent Active Division). Division edit locks: view all AMICO companies; edit only your division unless elevated.
`;
}

function objectEntries() {
  return [
    {
      slug: "object-contacts",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Contacts (standard)",
      hubspotObjectType: "0-1",
      summary: "Standard contacts with AMICO division and association labels.",
      contentMarkdown: `Standard HubSpot Contact (\`0-1\`). Log calls/emails from record quick actions. Use association labels **GC Contact**, **Quote Recipient**, **A/E Firm Contact** on linked deals.`,
      structuredData: { objectTypeId: "0-1", primaryDisplay: "email" },
    },
    {
      slug: "object-companies",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Companies with Parent/Child hierarchy",
      hubspotObjectType: "0-2",
      summary: "Parent/Child companies + Cross-Division Activity Card + division edit locks.",
      contentMarkdown: `Companies (\`0-2\`) support **Parent Company** / **Child Company** associations. Cross-Division Activity Card surfaces Primary Division, Divisions Active, and Last Division Activity before outreach.`,
      structuredData: { associationLabels: ["Parent Company", "Child Company"] },
    },
    {
      slug: "object-deals",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Deals — multi-pipeline",
      hubspotObjectType: "0-3",
      summary: "Ten division pipelines + Global shadow deals; multi-owner cards.",
      contentMarkdown: `Deals (\`0-3\`) use division pipelines (Security Fence Project, Architecture, FRP, Industrial, Security Mesh, Building Products, AMF, Perforated, Global). Owners: Deal owner, Outside Sales, Inside Sales, Estimator / Technical Owner.`,
    },
    {
      slug: "object-projects",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Projects post-award workspace",
      hubspotObjectType: "0-970",
      summary: "Project Pipeline + Delivery Board; phase checklists and deal sync.",
      contentMarkdown: `Projects (\`0-970\`) follow **Project Pipeline** stages. Project Plan phases: Kick-off, Planning/Reviewing, In Production. Status tags: On Track / Blocked. Won handoff from Security Fence **Awarded** creates PM project.`,
    },
    {
      slug: "object-epicor-quotes",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Epicor Quotes (read-only)",
      hubspotObjectType: "2-68879865",
      hubspotInternalId: "epicor_quote",
      summary: "Read-only Epicor-synced quotes — never edit totals or status in HubSpot.",
      contentMarkdown: `**Epicor Quote** custom object. Primary: quote_number. Properties: quote_total, quote_status, customer_po_number, division, Epicor IDs. Quote status picklist: Draft, Sent, Accepted, Rejected, Expired, Converted to Order.`,
    },
    {
      slug: "object-addresses",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Addresses (ERP)",
      hubspotObjectType: "2-71369421",
      hubspotInternalId: "erp_address",
      summary: "ERP-synced ship/bill addresses.",
      contentMarkdown: `Address object (\`erp_address\`). Required: address_name. Secondary: address_type, city.`,
    },
    {
      slug: "object-segments",
      category: "CUSTOM_OBJECT_SCHEMA",
      title: "Segments (Lists)",
      hubspotObjectType: "objectLists",
      summary: "Active and static lists for campaigns and rep queues.",
      contentMarkdown: `CRM > Segments (Lists) for marketing and operational slices. Pair with task queues (Prepare quotes, Quote follow-ups, Stuck deal, Estimating).`,
    },
  ];
}

function pipelineEntries() {
  return AMICO_PIPELINE_SPECS.map((p) => ({
    slug: `pipeline-${p.pipelineName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    category: "PIPELINE_STAGE_RULE",
    title: `${p.pipelineName} — stages & gates`,
    division: p.division,
    hubspotObjectType: p.hubspotObjectType ?? "0-3",
    summary: `Stages: ${p.stages.join(" → ")}`,
    contentMarkdown: `# ${p.pipelineName}

**HubSpot pipeline ID:** ${p.hubspotPipelineId ?? "n/a"}

## Stages (order)
${p.stages.map((s, i) => `${i + 1}. ${s}`).join("\n")}

## Stage gates & prompts
${(p.gates ?? []).map((g) => `- ${g}`).join("\n") || "- Follow division quoting playbook for required fields before stage advance."}

## Stale-deal / task automation
- Use **Stuck deal** tasks when deals sit in estimating/quoted stages beyond division thresholds.
- Log every customer touch on the deal timeline before moving stage.`,
    structuredData: { pipelineId: p.hubspotPipelineId, stages: p.stages, gates: p.gates ?? [] },
    tags: ["pipeline", "stage-gate", p.pipelineName],
  }));
}

function quotingEntries() {
  return QUOTING_DIVISIONS.map((q) => ({
    slug: `quoting-${q.division.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    category: "QUOTING_PLAYBOOK",
    title: `${q.division} quoting playbook`,
    division: q.division,
    summary: `${q.tool}; Epicor sync: ${q.epicor ? "yes" : "no"}; Native HubSpot quotes: ${q.nativeQuotes ? "yes" : "no"}`,
    contentMarkdown: `# ${q.division} — Quoting playbook

**Quoting tool / flow:** ${q.tool}

## Before you quote
- Confirm customer company exists in CRM (search Companies first).
- Verify buyer contact email matches the quote recipient.
- Set Estimator / Technical Owner on engineering-heavy deals.

## Create & send
- Follow division-specific source system (Epicor, Paperless Parts, workbook ingestion, or native HubSpot quote).
- Do not edit synced Epicor quote economics inside HubSpot.

## After quote
- Set Follow-up Date on Quoting card (default +3 business days at Quoted).
- Log calls/emails on the deal timeline.
- On win/loss: ensure Lost Reason and competitor fields for losses.

## Approvals & checklists
- NSM / Sales Ops approval per division guide before discount exceptions.
- Use Prepare quotes / Quote follow-ups / Estimating task queues.`,
    structuredData: q,
    tags: ["quoting", q.division],
  }));
}

function guardrailEntries() {
  return [
    {
      slug: "guardrails-golden-dos-donts",
      category: "GUARDRAIL_RULE",
      title: "AMICO golden guardrails (Do's & Don'ts)",
      summary: "Cross-division rules every rep must follow in HubSpot.",
      contentMarkdown: `## Do
- Check **Cross-Division Activity Card** before calling an account owned by another division.
- Log emails/calls on the deal or company timeline.
- Use division pipeline picker — do not move deals to the wrong pipeline.
- At Security Fence **Awarded**, complete Project / Handoff Required to spawn Projects.
- Add **Lost Reason** on every Closed - Lost deal.

## Don't
- Do not edit **Epicor Quote** amounts, status, or line items in HubSpot.
- Do not delete Pipedrive migration properties without Sales Ops sign-off.
- Do not create duplicate companies — search Parent/Child hierarchy first.
- Do not share training sandbox credentials for production HubSpot.`,
      tags: ["guardrails"],
    },
    {
      slug: "association-deal-company-labels",
      category: "ASSOCIATION_RULE",
      title: "Deal ↔ Company association labels",
      contentMarkdown: `**Deal → Company labels:** Primary, General Contractor, A/E Firm, Project Owner, Distributor, Installer / Customer.`,
    },
    {
      slug: "association-deal-contact-labels",
      category: "ASSOCIATION_RULE",
      title: "Deal ↔ Contact association labels",
      contentMarkdown: `**Deal → Contact labels:** GC Contact, Quote Recipient, A/E Firm Contact.`,
    },
    {
      slug: "association-deal-deal-shadow",
      category: "ASSOCIATION_RULE",
      title: "Shadow deals & Global rollup",
      contentMarkdown: `Use **Shadow Deal** association (deal_to_deal) for Global pipeline rollup. Properties: is_shadow_deal, source_deal_id, source_pipeline, global_stage (G1–G4, WON, LOST).`,
    },
  ];
}

function glossaryEntries() {
  return [
    { slug: "glossary-cross-division-activity-card", title: "Cross-Division Activity Card", summary: "Company card showing division participation before outreach." },
    { slug: "glossary-quote-ingestion", title: "Quote ingestion tool", summary: "Penguin tool pushing workbook quotes onto HubSpot deals." },
    { slug: "glossary-epicor-quote", title: "Epicor Quote", summary: "Read-only custom object mirroring Epicor quote headers." },
    { slug: "glossary-shadow-deal", title: "Shadow deal", summary: "Global pipeline mirror of a division deal for executive rollup." },
  ].map((g) => ({
    ...g,
    category: "GLOSSARY_TERM",
    contentMarkdown: `**${g.title}:** ${g.summary}`,
    tags: ["glossary"],
  }));
}

export const AMICO_CONTEXT_SEEDS = [
  {
    slug: "amico-workspace-overview",
    category: "WORKSPACE_OVERVIEW",
    title: "AMICO workspace overview",
    summary: "Hub 44592643 dual-MCP pairing, CRM objects, and Epicor vs native quotes.",
    contentMarkdown: workspaceOverviewMd(),
    tags: ["overview", "mcp", "hub-44592643"],
    structuredData: { hubId: "44592643", dualMcp: true },
  },
  ...objectEntries(),
  ...pipelineEntries(),
  ...quotingEntries(),
  ...guardrailEntries(),
  ...glossaryEntries(),
];

export const AMICO_MCP_PROMPT_SEEDS = [
  {
    slug: "hubspot-copilot-brief",
    title: "HubSpot copilot brief",
    description: "Prime an LLM with AMICO workspace + division context before CRM work.",
    argumentsSchema: {
      type: "object",
      properties: {
        division: { type: "string" },
        persona: { type: "string" },
        task: { type: "string" },
      },
      required: ["division", "task"],
    },
    templateBody: `You are assisting an AMICO {{division}} rep ({{persona}}). Task: {{task}}.

Use HubSpot MCP for live CRM records (Hub 44592643). Use Penguin Context Layer for AMICO stage gates, quoting playbooks, and guardrails. Never edit Epicor Quote economics in HubSpot.`,
  },
  {
    slug: "pre-quote-readiness-check",
    title: "Pre-quote readiness check",
    description: "Checklist before creating a division quote.",
    argumentsSchema: {
      type: "object",
      properties: { division: { type: "string" }, companyName: { type: "string" } },
      required: ["division", "companyName"],
    },
    templateBody: `Run a pre-quote readiness review for {{division}} customer {{companyName}}: confirm company/contact exists, division pipeline, Estimator owner, drawings/engineering flags, and quoting tool (Epicor vs native vs Paperless Parts).`,
  },
  {
    slug: "deal-stage-gate-audit",
    title: "Deal stage gate audit",
    description: "Verify required fields before stage move.",
    argumentsSchema: {
      type: "object",
      properties: { pipeline: { type: "string" }, stage: { type: "string" }, dealName: { type: "string" } },
      required: ["pipeline", "stage", "dealName"],
    },
    templateBody: `Audit stage gate compliance for deal "{{dealName}}" in pipeline {{pipeline}} moving to {{stage}}. List required prompts (drawings, engineering, handoff, lost reason) and missing CRM properties.`,
  },
  {
    slug: "post-award-project-handoff",
    title: "Post-award project handoff",
    description: "Security Fence Awarded → Project creation checklist.",
    argumentsSchema: {
      type: "object",
      properties: { dealName: { type: "string" } },
      required: ["dealName"],
    },
    templateBody: `For Security Fence deal "{{dealName}}" at Awarded: verify Project / Handoff Required, PO fields, linked company/contact, and create/verify CRM > Project with Project Plan phases.`,
  },
  {
    slug: "cross-division-account-check",
    title: "Cross-division account check",
    description: "Review Cross-Division Activity Card before outreach.",
    argumentsSchema: {
      type: "object",
      properties: { companyName: { type: "string" }, myDivision: { type: "string" } },
      required: ["companyName", "myDivision"],
    },
    templateBody: `Before contacting {{companyName}}, summarize Cross-Division Activity Card fields and whether division {{myDivision}} may edit the company or should coordinate with Primary Division owner.`,
  },
  {
    slug: "draft-customer-quote-email",
    title: "Draft customer quote email",
    description: "Draft follow-up email after quote sent.",
    argumentsSchema: {
      type: "object",
      properties: {
        contactName: { type: "string" },
        quoteNumber: { type: "string" },
        division: { type: "string" },
      },
      required: ["contactName", "quoteNumber", "division"],
    },
    templateBody: `Draft a concise follow-up email to {{contactName}} regarding quote {{quoteNumber}} for AMICO {{division}}. Reference HubSpot timeline logging and next steps from the division quoting playbook.`,
  },
];

export async function seedAmicoContext(prisma, tenantId) {
  for (const row of AMICO_CONTEXT_SEEDS) {
    const existing = await prisma.contextEntry.findUnique({
      where: { tenantId_slug: { tenantId, slug: row.slug } },
    });
    if (existing?.adminEdited) continue;
    await prisma.contextEntry.upsert({
      where: { tenantId_slug: { tenantId, slug: row.slug } },
      create: {
        tenantId,
        slug: row.slug,
        category: row.category,
        title: row.title,
        summary: row.summary ?? "",
        contentMarkdown: row.contentMarkdown ?? "",
        structuredData: row.structuredData ?? undefined,
        division: row.division ?? null,
        roleScope: row.roleScope ?? [],
        hubspotObjectType: row.hubspotObjectType ?? null,
        hubspotInternalId: row.hubspotInternalId ?? null,
        tags: row.tags ?? [],
        source: "SEEDED",
      },
      update: {
        category: row.category,
        title: row.title,
        summary: row.summary ?? "",
        contentMarkdown: row.contentMarkdown ?? "",
        structuredData: row.structuredData ?? undefined,
        division: row.division ?? null,
        hubspotObjectType: row.hubspotObjectType ?? null,
        hubspotInternalId: row.hubspotInternalId ?? null,
        tags: row.tags ?? [],
      },
    });
  }

  for (const p of AMICO_MCP_PROMPT_SEEDS) {
    const existing = await prisma.mcpPromptTemplate.findUnique({
      where: { tenantId_slug: { tenantId, slug: p.slug } },
    });
    if (existing?.adminEdited) continue;
    await prisma.mcpPromptTemplate.upsert({
      where: { tenantId_slug: { tenantId, slug: p.slug } },
      create: {
        tenantId,
        slug: p.slug,
        title: p.title,
        description: p.description,
        argumentsSchema: p.argumentsSchema,
        templateBody: p.templateBody,
      },
      update: {
        title: p.title,
        description: p.description,
        argumentsSchema: p.argumentsSchema,
        templateBody: p.templateBody,
      },
    });
  }
}