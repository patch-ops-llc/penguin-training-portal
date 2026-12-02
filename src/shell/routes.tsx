"use client";

import { useShell } from "@/store/store";
import { EpicorQuoteRecord, EpicorQuotesIndex } from "./pages/epicor-quotes";
import { LeadsPage } from "./pages/leads";
import {
  CompaniesIndex,
  ContactsIndex,
  DealsIndex,
  ProductsIndex,
  QuotesIndex,
  ReportingDashboardPage,
  TasksIndex,
  TicketsIndex,
  WorkflowsIndex,
} from "./pages/lists";
import { AddressesIndex, AddressRecord } from "./pages/addresses";
import { ProfilePage } from "./pages/profile";
import { ProjectRecord, ProjectsIndex } from "./pages/projects";
import { QuotePage } from "./pages/quote";
import { CompanyRecord, ContactRecord, DealRecord } from "./pages/records";
import { SegmentRecord, SegmentsIndex } from "./pages/segments";
import { MarketingEmailIndex } from "./pages/marketing-email";
import { WorkflowPage } from "./pages/workflow";
import {
  FusionApplicationRecord,
  FusionApplicationsIndex,
  FusionCompaniesIndex,
  FusionCompanyRecord,
  FusionContactRecord,
  FusionContactsIndex,
  FusionJobRecord,
  FusionJobsIndex,
  FusionPlacementRecord,
  FusionPlacementsIndex,
  FusionSubmissionRecord,
  FusionSubmissionsIndex,
} from "./pages/fusion-crm";
import { FusionEventDefinition, FusionEventsIndex } from "./pages/fusion-events";
import { FusionSyncApp } from "./pages/fusion-sync";

export function Routes() {
  const { route, pack } = useShell();
  const [section, id] = route.segments;

  if (pack.tenantSlug === "fusion") {
    if (section === "profile") return <ProfilePage />;
    if (section === "companies") return id ? <FusionCompanyRecord id={id} /> : <FusionCompaniesIndex />;
    if (section === "jobs") return id ? <FusionJobRecord id={id} /> : <FusionJobsIndex />;
    if (section === "job-applications") return id ? <FusionApplicationRecord id={id} /> : <FusionApplicationsIndex />;
    if (section === "submissions") return id ? <FusionSubmissionRecord id={id} /> : <FusionSubmissionsIndex />;
    if (section === "placements") return id ? <FusionPlacementRecord id={id} /> : <FusionPlacementsIndex />;
    if (section === "events") return id ? <FusionEventDefinition id={id} /> : <FusionEventsIndex />;
    if (section === "sync") return <FusionSyncApp tab={id} />;
    return id ? <FusionContactRecord id={id} /> : <FusionContactsIndex />;
  }

  switch (section) {
    case "profile":
      return <ProfilePage />;
    case "contacts":
      return id ? <ContactRecord id={id} /> : <ContactsIndex />;
    case "companies":
      return id ? <CompanyRecord id={id} /> : <CompaniesIndex />;
    case "deals":
      return id ? <DealRecord id={id} /> : <DealsIndex />;
    case "tickets":
      return <TicketsIndex />;
    case "projects":
      return id ? <ProjectRecord id={id} /> : <ProjectsIndex />;
    case "addresses":
      return id ? <AddressRecord id={id} /> : <AddressesIndex />;
    case "epicor-quotes":
      return id ? <EpicorQuoteRecord id={id} /> : <EpicorQuotesIndex />;
    case "segments":
      return id ? <SegmentRecord id={id} /> : <SegmentsIndex />;
    case "tasks":
      return <TasksIndex />;
    case "leads":
    case "sales-workspace":
      return <LeadsPage />;
    case "quotes":
      return id ? <QuotePage id={id} /> : <QuotesIndex />;
    case "products":
      return <ProductsIndex />;
    case "workflows":
      return id ? <WorkflowPage id={id} /> : <WorkflowsIndex />;
    case "reporting":
      return <ReportingDashboardPage />;
    case "marketing":
      return id === "email" ? <MarketingEmailIndex /> : <MarketingEmailIndex />;
    default:
      return <DealsIndex />;
  }
}
