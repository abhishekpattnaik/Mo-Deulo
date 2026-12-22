import React from "react";
import { TodayScreen } from "@/features/today";
import { quickActions, todayWidgets } from "@/registry";

export default function TodayRoute() {
  return <TodayScreen quickActions={quickActions} widgets={todayWidgets} />;
}
