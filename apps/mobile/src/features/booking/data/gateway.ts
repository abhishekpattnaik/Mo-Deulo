/**
 * How bookings are made and read. Two implementations with one shape:
 * the server (when one is configured) and the on-device sample.
 * BookingProvider uses whichever `gateway` is exported and knows nothing
 * about which it is.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { BookingSchema, type Booking, type SevaOffering } from "@modeula/shared-types";
import { API, BOOKING, ENDPOINTS, STORAGE_KEYS } from "@/config";
import { ApiError, apiGet, apiPost, dropNulls } from "@/core/data";
import { bookingHistory, isMockBooking } from "./history";
import { panditForTemple, releaseSampleSlot, reserveSampleSlot } from "./sevas";

export interface ReserveRequest {
  seva: SevaOffering;
  slotId: string | null;
  muhuratId: string | null;
  slotAt: string;
  devoteeName: string;
  gotra: string;
  address: string;
}

export interface BookingGateway {
  /** True when status changes can be simulated on the device (sample build only). */
  readonly canSimulate: boolean;
  /** True when the devotee picks the payment result (sample build only). */
  readonly choosesOutcome: boolean;
  /** Holds the slot. Throws ApiError("SLOT_FULL") when it has just filled. Returns the server's booking id, if any. */
  reserve(request: ReserveRequest): Promise<string | null>;
  /** Completes payment and returns the PAID booking. */
  pay(request: ReserveRequest, bookingId: string | null): Promise<Booking>;
  /** Gives the held slot back (sample only; the server releases expired holds itself). */
  release(request: Pick<ReserveRequest, "slotId">): void;
  list(): Promise<Booking[]>;
  /** Saves locally simulated changes (sample only). */
  persist(bookings: Booking[]): void;
}

/** Server rows use null for "none"; the schema uses an absent key, except for fulfilment_status. */
function toBooking(raw: unknown): Booking {
  const row = raw as { fulfilment_status?: string | null };
  return BookingSchema.parse({ ...dropNulls(row), fulfilment_status: row.fulfilment_status ?? null });
}

const serverGateway: BookingGateway = {
  canSimulate: false,
  choosesOutcome: false,
  async reserve(r) {
    const result = await apiPost<{ booking: { id: string } }>(ENDPOINTS.reserve, {
      seva_id: r.seva.id,
      ...(r.slotId ? { slot_id: r.slotId } : {}),
      ...(r.muhuratId ? { muhurat_id: r.muhuratId } : {}),
      devotee_name: r.devoteeName.trim(),
      ...(r.gotra.trim() ? { gotra: r.gotra.trim() } : {}),
      ...(r.address.trim() ? { address: r.address.trim() } : {}),
    }, { auth: true });
    return result.booking.id;
  },
  async pay(_r, bookingId) {
    if (!bookingId) throw new ApiError("NO_RESERVATION", 0, "There is no reservation to pay for.");
    return toBooking(await apiPost<unknown>(ENDPOINTS.pay(bookingId), {}, { auth: true }));
  },
  release() {},
  async list() {
    return z.array(z.unknown()).parse(await apiGet<unknown>(ENDPOINTS.bookings, { auth: true })).map(toBooking);
  },
  persist() {},
};

const sampleGateway: BookingGateway = {
  canSimulate: true,
  choosesOutcome: true,
  async reserve(r) {
    if (r.slotId && !reserveSampleSlot(r.slotId)) throw new ApiError("SLOT_FULL", 409, "This time is full.");
    return null;
  },
  async pay(r) {
    const grah = r.seva.kind === "grah_pravesh";
    return {
      id: `${BOOKING.idPrefix}${Date.now().toString(36).toUpperCase()}`,
      seva_id: r.seva.id,
      temple_id: r.seva.temple_id,
      kind: r.seva.kind,
      slot_at: r.slotAt,
      amount_paise: r.seva.price_paise,
      devotee_name: r.devoteeName.trim(),
      gotra: r.gotra.trim() || undefined,
      address: grah ? r.address.trim() : undefined,
      pandit_id: grah ? panditForTemple(r.seva.temple_id)?.id : undefined,
      created_at: new Date().toISOString(),
      payment_status: "paid",
      fulfilment_status: "awaiting_trust", // the ritual track starts only after PAID
    };
  },
  release({ slotId }) {
    if (slotId) releaseSampleSlot(slotId);
  },
  /** Sample history is always present; bookings made on this device are stored and shown first. */
  async list() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.bookings);
      const saved = raw ? BookingSchema.array().safeParse(JSON.parse(raw)) : null;
      if (saved?.success) return [...saved.data.filter((b) => !isMockBooking(b.id)), ...bookingHistory];
    } catch {
      // unreadable storage: sample history only
    }
    return bookingHistory;
  },
  persist(bookings) {
    AsyncStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings.filter((b) => !isMockBooking(b.id)))).catch(() => {});
  },
};

export const gateway: BookingGateway = API.enabled ? serverGateway : sampleGateway;
