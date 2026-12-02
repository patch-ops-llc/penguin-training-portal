export type FusionUatScenario = {
  key: string;
  title: string;
  setup: string;
  steps: string[];
  expected: string;
  signoff: "confirm" | "pass";
};

export type FusionUatDoc = {
  intro: string;
  sharedSetup: string[];
  scenarios: FusionUatScenario[];
  closing: string;
};

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function sectionBody(block: string, heading: string): string {
  const match = block.match(new RegExp(`\\*\\*${heading}\\*\\*\\s*([\\s\\S]*?)(?=\\n\\*\\*|$)`));
  return match?.[1]?.trim() ?? "";
}

function stepsFrom(body: string): string[] {
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s+/.test(line))
    .map((line) => line.replace(/^\d+\.\s+/, ""));
}

/** Client-facing checklist. Scenario cards are `##` sections with Setup, Steps, and Expected. */
export function parseFusionUat(markdown: string): FusionUatDoc {
  const chunks = markdown.split(/^## /m);
  const intro = chunks[0].replace(/^# .+\n+/, "").trim();
  const sharedSetup: string[] = [];
  const scenarios: FusionUatScenario[] = [];
  let closing = "";

  for (const chunk of chunks.slice(1)) {
    const newline = chunk.indexOf("\n");
    const title = (newline === -1 ? chunk : chunk.slice(0, newline)).trim();
    const body = newline === -1 ? "" : chunk.slice(newline + 1).trim();
    if (title === "Shared setup") {
      for (const line of body.split("\n")) {
        const item = line.replace(/^- /, "").trim();
        if (item) sharedSetup.push(item);
      }
      continue;
    }
    if (title === "Clear the set") {
      closing = body;
      continue;
    }
    const setup = sectionBody(body, "Setup");
    const expected = sectionBody(body, "Expected");
    const steps = stepsFrom(sectionBody(body, "Steps"));
    if (!setup || !expected || steps.length === 0) continue;
    scenarios.push({
      key: slug(title),
      title,
      setup,
      steps,
      expected,
      signoff: title.toLowerCase().includes("snowflake") ? "confirm" : "pass",
    });
  }

  return { intro, sharedSetup, scenarios, closing };
}
