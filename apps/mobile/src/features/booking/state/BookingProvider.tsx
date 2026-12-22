import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Booking } from "@modeula/shared-types";
import { gateway, type ReserveRequest } from "../data/gateway";
import { sevaById } from "../data/sevas";

/** What the devotee has entered so far. Lives above navigation and is independent of language. */
export interface BookingDraft {
  sevaId: string;
  slotId: string | null;
  muhuratId: string | null;
  /** When the ritual happens, copied from the chosen slot or muhurat. */
  slotAt: string | null;
  devoteeName: string;
  gotra: string;
  address: string;
  /** Set when the slot is reserved and checkout starts. */
  reservedAt: number | null;
  /** The server's booking id for the reservation, when there is a server. */
  bookingId: string | null;
}

interface DraftCtxValue {
  draft: BookingDraft | null;
  /** True when the devotee chooses the payment result (sample build only). */
  choosesOutcome: boolean;
  /** Starts a draft for this seva, or keeps the existing one if it is for the same seva. */
  ensureDraft: (sevaId: string) => void;
  updateDraft: (patch: Partial<BookingDraft>) => void;
  /** Holds the slot. Rejects with ApiError: SLOT_FULL when it has just filled, NETWORK when offline. */
  reserve: () => Promise<void>;
  /** Payment failed or the hold expired: release the slot, keep what the devotee typed. */
  releaseHold: () => void;
  /** Completes payment, adds the PAID booking to the list and clears the draft. */
  confirmPaid: () => Promise<Booking>;
}

interface ListCtxValue {
  bookings: Booking[];
  /** True while the list is being read. */
  loading: boolean;
  /** True when status changes can be simulated on the device (sample build only). */
  canSimulate: boolean;
  refresh: () => Promise<void>;
  /** Sample status change (e.g. refund requested). Real transitions come from the server. */
  updateBooking: (id: string, patch: Pick<Partial<Booking>, "payment_status" | "fulfilment_status" | "slot_at">) => void;
}

const DraftCtx = createContext<DraftCtxValue | null>(null);
const ListCtx = createContext<ListCtxValue | null>(null);

const emptyDraft = (sevaId: string): BookingDraft => ({
  sevaId, slotId: null, muhuratId: null, slotAt: null, devoteeName: "", gotra: "", address: "", reservedAt: null, bookingId: null,
});

function toRequest(draft: BookingDraft): ReserveRequest {
  const seva = sevaById(draft.sevaId);
  if (!seva || !draft.slotAt) throw new Error("The booking is incomplete.");
  return {
    seva, slotId: draft.slotId, muhuratId: draft.muhuratId, slotAt: draft.slotAt,
    devoteeName: draft.devoteeName, gotra: draft.gotra, address: draft.address,
  };
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const refresh = useCallback(async () => {
    try {
      setBookings(await gateway.list());
    } catch {
      // offline: keep showing what we have
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const ensureDraft = useCallback((sevaId: string) => {
    setDraft((d) => (d && d.sevaId === sevaId ? d : emptyDraft(sevaId)));
  }, []);

  const updateDraft = useCallback((patch: Partial<BookingDraft>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  }, []);

  const reserve = useCallback(async () => {
    const current = draftRef.current;
    if (!current) throw new Error("There is no booking in progress.");
    const bookingId = await gateway.reserve(toRequest(current));
    setDraft((d) => (d ? { ...d, reservedAt: Date.now(), bookingId } : d));
  }, []);

  const releaseHold = useCallback(() => {
    const current = draftRef.current;
    if (!current?.reservedAt) return;
    gateway.release(current);
    setDraft({ ...current, reservedAt: null, bookingId: null });
  }, []);

  const confirmPaid = useCallback(async () => {
    const current = draftRef.current;
    if (!current?.reservedAt) throw new Error("There is no reservation to pay for.");
    const booking = await gateway.pay(toRequest(current), current.bookingId);
    setBookings((list) => {
      const next = [booking, ...list.filter((b) => b.id !== booking.id)];
      gateway.persist(next);
      return next;
    });
    setDraft(null);
    return booking;
  }, []);

  const updateBooking = useCallback<ListCtxValue["updateBooking"]>((id, patch) => {
    setBookings((list) => {
      const next = list.map((b) => (b.id === id ? { ...b, ...patch } : b));
      gateway.persist(next);
      return next;
    });
  }, []);

  const draftValue = useMemo(
    () => ({ draft, choosesOutcome: gateway.choosesOutcome, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid }),
    [draft, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid],
  );
  const listValue = useMemo(
    () => ({ bookings, loading, canSimulate: gateway.canSimulate, refresh, updateBooking }),
    [bookings, loading, refresh, updateBooking],
  );

  // Two contexts: typing in the booking form updates the draft only, so the
  // bookings list and details screens do not re-render on every keystroke.
  return (
    <ListCtx.Provider value={listValue}>
      <DraftCtx.Provider value={draftValue}>{children}</DraftCtx.Provider>
    </ListCtx.Provider>
  );
}

/** The booking being made: draft, reserve, pay. */
export function useBookingDraft(): DraftCtxValue {
  const v = useContext(DraftCtx);
  if (!v) throw new Error("useBookingDraft must be used inside BookingProvider");
  return v;
}

/** Bookings already made. */
export function useBookings(): ListCtxValue {
  const v = useContext(ListCtx);
  if (!v) throw new Error("useBookings must be used inside BookingProvider");
  return v;
}
