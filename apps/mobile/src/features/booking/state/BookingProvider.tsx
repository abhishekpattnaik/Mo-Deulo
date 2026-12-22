import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BookingSchema, type Booking } from "@modeula/shared-types";
import { BOOKING, STORAGE_KEYS } from "@/config";
import { bookingHistory, isMockBooking } from "../data/history";
import { getSlot, muhuratById, panditForTemple, releaseSlot, reserveSlot, sevaById } from "../data/sevas";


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

interface DraftCtxValue {
  draft: BookingDraft | null;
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

interface ListCtxValue {
  bookings: Booking[];
  /** Sample status change (e.g. refund requested). Real transitions come from the API in Phase 3. */
  updateBooking: (id: string, patch: Pick<Partial<Booking>, "payment_status" | "fulfilment_status" | "slot_at">) => void;
}

const DraftCtx = createContext<DraftCtxValue | null>(null);
const ListCtx = createContext<ListCtxValue | null>(null);

const emptyDraft = (sevaId: string): BookingDraft => ({
  sevaId, slotId: null, muhuratId: null, devoteeName: "", gotra: "", address: "", reservedAt: null,
});

/** When the ritual happens, for either kind of booking. */
export function draftSlotAt(draft: BookingDraft): string | null {
  if (draft.slotId) return getSlot(draft.slotId)?.starts_at ?? null;
  if (draft.muhuratId) return muhuratById(draft.muhuratId)?.starts_at ?? null;
  return null;
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  // Sample history is always present; bookings made on this device are stored and shown first.
  const [bookings, setBookings] = useState<Booking[]>(bookingHistory);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.bookings);
        const saved = raw ? BookingSchema.array().safeParse(JSON.parse(raw)) : null;
        if (saved?.success && saved.data.length > 0) {
          setBookings((b) => [...saved.data.filter((x) => !b.some((y) => y.id === x.id)), ...b]);
        }
      } catch {
        // unreadable storage: keep the sample history only
      }
    })();
  }, []);

  const persist = useCallback((list: Booking[]) => {
    AsyncStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(list.filter((b) => !isMockBooking(b.id)))).catch(() => {});
  }, []);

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
    const seva = sevaById(draft.sevaId);
    const slotAt = draftSlotAt(draft);
    if (!seva || !slotAt) return null;
    const booking: Booking = {
      id: `${BOOKING.idPrefix}${Date.now().toString(36).toUpperCase()}`,
      seva_id: seva.id,
      temple_id: seva.temple_id,
      kind: seva.kind,
      slot_at: slotAt,
      amount_paise: seva.price_paise,
      devotee_name: draft.devoteeName.trim(),
      gotra: draft.gotra.trim() || undefined,
      address: seva.kind === "grah_pravesh" ? draft.address.trim() : undefined,
      pandit_id: seva.kind === "grah_pravesh" ? panditForTemple(seva.temple_id)?.id : undefined,
      created_at: new Date().toISOString(),
      payment_status: "paid",
      fulfilment_status: "awaiting_trust", // ritual track starts only after PAID
    };
    setBookings((b) => { const next = [booking, ...b]; persist(next); return next; });
    setDraft(null);
    return booking;
  }, [draft, persist]);

  const updateBooking = useCallback<ListCtxValue["updateBooking"]>((id, patch) => {
    setBookings((b) => { const next = b.map((x) => (x.id === id ? { ...x, ...patch } : x)); persist(next); return next; });
  }, [persist]);

  const draftValue = useMemo(
    () => ({ draft, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid }),
    [draft, ensureDraft, updateDraft, reserve, releaseHold, confirmPaid],
  );
  const listValue = useMemo(() => ({ bookings, updateBooking }), [bookings, updateBooking]);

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

/** Bookings already made, plus sample history. */
export function useBookings(): ListCtxValue {
  const v = useContext(ListCtx);
  if (!v) throw new Error("useBookings must be used inside BookingProvider");
  return v;
}
