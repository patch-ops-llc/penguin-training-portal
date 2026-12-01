## Open

- **Marketing visibility.** Open. Kara Dean or Ben Rapaport. Create a Marketing team with only Mike Nelson, then set Sales rep and Sales manager company and contact view to Team only, Unassigned unchecked. The API cannot create the team. About 78,500 contacts sit on Mike Nelson, on standalone marketing companies with no ERP, Pipedrive, or deal. Records stay. Reps lose them from search. Mike and admins still see them.
- **Oracle and Epicor SFTP.** Off. Not on a schedule. The app ingest cron stays off until fresh files exist.

## Decisions for 3:30 PM CST

1. **Security Mesh Shipping.** Hold the Shipping stage schema until this call chooses it.
2. **Legacy products.** Do not archive the 26,999 Oct 15 legacy $0 products until this call says so.
3. **Blank-city companies.** Leave the 92 blank-city company clusters on hold. Duplicate cleanup already ran.

## Resolved

- **Duplicate cleanup.** Same-company merges are done, extra copied deals were archived, and empty marketing shells were moved onto a company named for their domain. The blank-city clusters remain the hold for this call.
- **Pipedrive sync.** Hourly sync is on for all three Pipedrive portals, including tasks and deal emails. Open tasks the sync is meant to carry are in HubSpot.
- **Deal files.** 41,850 migrated deal files are in HubSpot, including the open-deal files that were checked. Some older files did not load.
- **Price books and custom line items.** US and Canadian customer price books are live, with the customer's contract price ahead of the base list. Open deals are linked to those books every five minutes, and fab, weld, cut, freight, and Epicor custom items are entered as custom line items.
- **Security Fence stages.** Security Fence stages, including the path after award, are mapped from Pipedrive and live. Deals that had been left on the wrong post-award stage were corrected.
- **Marketing contacts.** About 78,500 contacts on standalone marketing companies, with no ERP, Pipedrive, or deal, are owned by Mike Nelson.
- **Primary division.** 16,591 contacts were stamped, and the run had no failed writes. Mike Nelson's 78,504 contacts and unowned contacts were left blank. Six teams are still unmapped: Security - Fence, Industrial (US & Canada), Security Team, Security - Mesh, Project Management - Architecture, and Project Management - Security.
