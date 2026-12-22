/** Shared reference data for the portal. Sample data until Phase 2. */
import type { FulfilmentStatus } from "@modeula/shared-types";
import { FORMAT } from "@/config";

export const temples = [
  { id: "lingaraj", name: "Lingaraj Temple", city: "Bhubaneswar" },
  { id: "cuttack-chandi", name: "Cuttack Chandi Temple", city: "Cuttack" },
] as const;
export type TempleId = (typeof temples)[number]["id"];
export const templeName = (id: string) => temples.find((t) => t.id === id)?.name ?? id;

export const pandits = [
  { id: "pandit-1", temple_id: "lingaraj", name: "Pandit R. Mishra (sample)" },
  { id: "pandit-3", temple_id: "lingaraj", name: "Pandit B. Dash (sample)" },
  { id: "pandit-2", temple_id: "cuttack-chandi", name: "Pandit S. Panda (sample)" },
  { id: "pandit-4", temple_id: "cuttack-chandi", name: "Pandit A. Rath (sample)" },
];

/** ISO timestamp for a sample day and "HH:MM" clock time in India time. */
export const at = (day: string, time: string) => `${day}T${time}:00${FORMAT.timeZoneSuffix}`;

export const FULFILMENT_LABEL: Record<FulfilmentStatus, string> = {
  awaiting_trust: "Awaiting trust",
  accepted: "Accepted",
  assigned_to_pandit: "Assigned to pandit",
  completed: "Completed",
  missed: "Missed",
};
