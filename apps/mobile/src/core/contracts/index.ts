/**
 * Contracts: small shared stores through which features exchange data
 * WITHOUT importing each other. One feature publishes, others read. Each
 * store has a sensible empty value, so a reader works unchanged when the
 * publishing feature is switched off.
 *
 *   sankalpPeople     profile  → booking   (one-tap name and gotra)
 *   birthDetails      profile  → rashifal  (is a Kundli possible yet?)
 *   sevaSummaries     booking  → guidance  (names and prices to recommend)
 *   observances       panji    → guidance  (upcoming festival days)
 *   kathaLinks        library  → panji     ("Read Vrat Katha" on festival cards)
 */
import type { LocalizedText } from "@modeula/shared-types";
import { createStore } from "@/core/data";

/** Someone a seva can be offered for. */
export interface SankalpPerson { id: string; name: string; gotra?: string }
export const sankalpPeople = createStore<SankalpPerson[]>([]);

/** What the chart calculation needs. Present only when date, time and place are all valid. */
export interface BirthRequest { date: string; time: string; lat: number; lng: number; utc_offset_minutes: number }
/** Whether the devotee has entered enough to draw a Kundli, and if so, the inputs for it. */
export const birthDetails = createStore<{ complete: boolean; request?: BirthRequest }>({ complete: false });

export interface SevaSummary { id: string; temple_id: string; kind: string; name: LocalizedText; price_paise: number }
export const sevaSummaries = createStore<SevaSummary[]>([]);

/** A festival or observance on a coming day. `key` is stable across years, e.g. "ekadashi". */
export interface Observance { key: string; city_id: string; date: string; name: LocalizedText }
export const observances = createStore<Observance[]>([]);

/** Observance key → the Library work that tells its Vrat Katha. */
export const kathaLinks = createStore<Record<string, string>>({});

/** The stable part of a festival id: "ekadashi-2026-12-28" → "ekadashi". */
export const observanceKey = (festivalId: string) => festivalId.split("-")[0];
