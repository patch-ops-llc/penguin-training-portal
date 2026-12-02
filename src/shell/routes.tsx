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
import { FusionWorkspace } from "./pages/fusion-workspace";

export function Routes() {
  const { route, pack } = useShell();
  const [section, id] = route.segments;

  if (pack.tenantSlug === "fusion") {
    if (section === "profile") return <ProfilePage />;
    return <FusionWorkspace section={section} id={id} />;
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
