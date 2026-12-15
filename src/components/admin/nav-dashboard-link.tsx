import type { Payload } from "payload";

import { DashboardLink } from "./nav-dashboard-link.client";

export function EmporiumDashboardLink({ payload }: { payload: Payload }) {
  return <DashboardLink href={payload.config.routes.admin} />;
}
