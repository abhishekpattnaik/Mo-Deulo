/** "7:00 pm" style clock time from an ISO timestamp. */
export const formatTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";
