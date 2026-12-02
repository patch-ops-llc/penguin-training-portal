import { FUSION_TRACKS } from "@/curriculum/fusion/scenarios";
import type { Pack } from "@/tenants/types";

/**
 * Checklist pack for the Fusion production UAT track.
 * No CRM records: scenarios run on fusionmedstaff.com, not in a practice sandbox.
 */
export function buildFusionPack(trackId: string): Pack {
  const track = FUSION_TRACKS.find((item) => item.id === trackId) ?? FUSION_TRACKS[0];
  return {
    tenantSlug: "fusion",
    tenantName: "Fusion Medical Staffing",
    track,
    portal: {
      company: "Fusion Medical Staffing",
      domain: "fusionmedstaff.com",
      hubId: "2305717",
      currency: "USD",
      address: ["fusionmedstaff.com", "HubSpot portal 2305717"],
    },
    terms: { backOffice: "Production HubSpot" },
    navConfig: {
      contacts: false,
      companies: false,
      deals: false,
      projects: false,
      epicorQuotes: false,
      segments: false,
      tasks: false,
      leads: false,
      quotes: false,
      workflows: false,
    },
    defaultPersonaId: "uat-tester",
    personas: [
      {
        id: "uat-tester",
        name: "UAT Tester",
        title: "Production UAT",
        email: "uat-tester@fusionmedstaff.com",
        viewAs: "UAT",
        color: "#0b6e6e",
        division: "Production UAT",
        team: "Production UAT",
        permissionSet: "sales-rep",
      },
    ],
    defaultProfile: {
      timezone: "America/Chicago (CST/CDT)",
      workingHoursStart: "08:00",
      workingHoursEnd: "17:00",
      taskReminders: false,
      mentionAlerts: false,
      noisyPropertyAlerts: false,
      outlookConnected: false,
      outlookEmail: "uat-tester@fusionmedstaff.com",
      outlookAddInInstalled: false,
    },
    // Empty of records. One unused pipeline keeps the shared shell from throwing if Create deal is opened.
    pipelines: [
      {
        id: "not-used",
        name: "Not used — test on fusionmedstaff.com",
        division: "Production UAT",
        archetype: "transactional",
        quotingRoute: "None",
        stages: [{ id: "not-used", label: "Not used", probability: 0 }],
      },
    ],
    savedDealViews: [],
    projectPipelines: [
      { id: "project-pipeline", name: "Not used", stages: [{ id: "not-used", label: "Not used" }] },
      { id: "delivery-board", name: "Not used", stages: [{ id: "not-used", label: "Not used" }] },
    ],
    companies: [],
    contacts: [],
    deals: [],
    products: [],
    quotes: [],
    epicorQuotes: [],
    projects: [],
    tasks: [],
    segments: [],
    leads: [],
    notifications: [],
    activities: [],
    workflows: [],
    extensions: { global: [] },
  };
}

export const FUSION_PACKS = Object.fromEntries(FUSION_TRACKS.map((track) => [track.id, buildFusionPack(track.id)])) as Record<
  string,
  Pack
>;
