import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Booking } from "@modeula/shared-types";
import { muhurats, pandits, releaseSlot, reserveSlot, sevas, getSlots } from "@/mocks/sevas";

export const HOLD_MS = 10 * 60 * 1000; // PENDING bookings expire after 10 minutes

/** What the devotee has entered so far. Lives above navigation and is independent of language. */
export interface BookingDraft {
  sevaId: string;
  slotId: string | null;
  muhuratId: string | null;
  devoteeName: string;
  gotra: string;
  address: string;
  /** Set when the slot is reserved and checkout starts. */
  reservedAt: number | null;
}

interface BookingCtx {
  draft: BookingDraft | null;
  bookings: Booking[];
  /** Starts a draft for this seva, or keeps the existing one if it is for the same seva. */
  ensureDraft: (sevaId: string) => void;
  updateDraft: (patch: Partial<BookingDraft>) => void;
  /** POST /v1/bookings/reserve. Returns false for 409 Slot Full. */
  reserve: () => boolean;
  /** Payment failed or the hold expired: release the slot, keep what the devotee typed. */
  releaseHold: () => void;
  /** Verified payment webhook: creates the PAID booking and clears the draft. */
  confirmPaid: () => Booking | null;
}

const Ctx = createContext<BookingCtx | null>(null);

const emptyDraft = (sevaId: string): BookingDraft => ({
  sevaId, slotId: null, muhuratId: null, devoteeName: "", gotra: "", address: "", reservedAt: null,
});

/** When the ritual happens, for either kind of booking. */
export function draftSlotAt(draft: BookingDraft): string | null {
  if (draft.slotId) return getSlots(draft.sevaId).find((s) => s.id === draft.slotId)?.starts_at ?? null;
  if (draft.muhuratId) return muhurats.find((m) => m.id === draft.muhuratId)?.starts_at ?? null;
  return null;
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const ensureDraft = useCallback((sevaId: string) => {
    setDraft((d) => (d && d.sevaId === sevaId ? d : emptyDraft(sevaId)));
  }, []);

  const updateDraft = useCallback((patch: Partial<BookingDraft>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }, []);

  const reserve = useCallback(() => {
    if (!draft) return false;
    if (draft.slotId && !reserveSlot(draft.slotId)) return false;
    setDraft({ ...draft, reservedAt: Date.now() });
    return true;
  }, [draft]);

  const releaseHold = useCallback(() => {
    if (!draft?.reservedAt) return;
    if (draft.slotId) releaseSlot(draft.slotId);
    setDraft({ ...draft, reservedAt: null });
  }, [draft]);

  const confirmPaid = useCallback(() => {
    if (!draft?.reservedAt) return null;
    const seva = sevas.find((s) => s.id === draft.sevaId);
    const slotAt = draftSlotAt(draft);
    if (!seva || !slotAt) return null;
    const booking: Booking = {
      id: `MD-${Date.now().toString(36).toUpperCase()}`,
      seva_id: seva.id,
      temple_id: seva.temple_id,
      kind: seva.kind,
      slot_at: slotAt,
      amount_paise: seva.price_paise,
      devotee_name: draft.devoteeName.trim(),
      gotra: draft.gotra.trim() || undefined,
      address: seva.kind === "grah_pravesh" ? draft.address.trim() : undefined,
      pandit_id: seva.kind === "grah_pravesh" ? pandits.find((p) => p.temple_id === seva.temple_id)?.id : undefined,
      created_at: new Date().toISOString(),
      payment_status: "paid",
      fulfilment_status: "awaiting_trust", // ritual track starts only after PAID
    };
    setBookings((b) => [booking, ...b]);
    setDraft(null);
    return booking;
  }, [draft]);

  const value = useMemo(
    () => ({ draft, bookings, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid }),
    [draft, bookings, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBooking(): BookingCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBooking must be used inside BookingProvider");
  return v;
}
