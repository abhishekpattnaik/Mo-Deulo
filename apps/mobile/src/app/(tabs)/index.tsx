import React from "react";
import { TodayScreen } from "@/features/today";
import { dashboardFirst, dashboardMore, quickActions } from "@/registry";

/** The Dashboard: the first tab. Every card on it is contributed by a feature. */
export default function DashboardRoute() {
  return <TodayScreen first={dashboardFirst} more={dashboardMore} quickActions={quickActions} />;
}
