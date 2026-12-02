import { FUSION_TRACKS } from "@/curriculum/fusion/tracks";
import type { Pack } from "@/tenants/types";

/**
 * Fusion training pack. Staffing records live in fusion/records.ts.
 * This pack does not carry deals, Epicor quotes, pipelines, or projects.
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
    defaultPersonaId: track.modules[0]?.defaultPersonaId ?? "recruiter",
    personas: [
      {
        id: "recruiter",
        name: "Jordan Hale",
        title: "Recruiter",
        email: "jordan.hale@fusionmedstaff.com",
        viewAs: "Recruiter",
        color: "#0b6e6e",
        division: "Recruiting",
        team: "Recruiting",
        permissionSet: "sales-rep",
      },
      {
        id: "sync-operator",
        name: "Morgan Ellis",
        title: "Sync operator",
        email: "morgan.ellis@fusionmedstaff.com",
        viewAs: "Sync operator",
        color: "#33475b",
        division: "Data sync",
        team: "Data sync",
        permissionSet: "sales-manager",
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
      outlookEmail: "jordan.hale@fusionmedstaff.com",
      outlookAddInInstalled: false,
    },
    pipelines: [],
    savedDealViews: [],
    projectPipelines: [],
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
