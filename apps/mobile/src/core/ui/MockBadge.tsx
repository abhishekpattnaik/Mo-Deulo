import React from "react";
import { useTranslation } from "react-i18next";
import { StatusPill } from "./StatusPill";

/** Shown wherever placeholder data is rendered. */
export const MockBadge = React.memo(function MockBadge() {
  const { t } = useTranslation();
  return <StatusPill label={t("common.mockData")} tone="warning" />;
});
