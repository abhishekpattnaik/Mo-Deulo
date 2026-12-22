import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { ENDPOINTS } from "@/config";
import { isRashiKey } from "@/core/catalog";
import { apiPost } from "@/core/data";
import { useDateFormat } from "@/core/format";
import { AppText, Card, SectionTitle, StatusPill, SummaryRow } from "@/core/ui";

const S = tokens.spacing;

export interface Period { lord: string; start: string; end: string }
export interface Dasha {
  mahadashas: Period[];
  current: { mahadasha: Period; antardasha: Period | null; antardashas: Period[] } | null;
}
interface Transits {
  grahas: { key: string; sign: string; retrograde: boolean; house_from_rashi: number | null }[];
  sade_sati: "rising" | "peak" | "setting" | null;
}

/** The Vimshottari Dasha: the period running now and the full run of periods. */
export function DashaCard({ dasha }: { dasha: Dasha }) {
  const { t } = useTranslation();
  const { months } = useDateFormat();
  const monthYear = (iso: string) => { const d = new Date(iso); return `${months[d.getMonth()]} ${d.getFullYear()}`; };
  const graha = (key: string) => t(`rashifal.grahas.${key}`);
  const now = Date.now();
  return (
    <Card style={{ gap: S.sm }}>
      <SectionTitle title={t("rashifal.dasha.title")} />
      {dasha.current ? (
        <>
          <SummaryRow label={t("rashifal.dasha.maha")} value={`${graha(dasha.current.mahadasha.lord)} · ${t("rashifal.dasha.until", { date: monthYear(dasha.current.mahadasha.end) })}`} />
          {dasha.current.antardasha ? (
            <SummaryRow label={t("rashifal.dasha.antar")} value={`${graha(dasha.current.antardasha.lord)} · ${t("rashifal.dasha.until", { date: monthYear(dasha.current.antardasha.end) })}`} />
          ) : null}
        </>
      ) : null}
      <AppText variant="caption" tone="secondary">{t("rashifal.dasha.all")}</AppText>
      {dasha.mahadashas.map((m, i) => {
        const running = now >= Date.parse(m.start) && now < Date.parse(m.end);
        return (
          <View key={m.start} style={{ flexDirection: "row", alignItems: "center", gap: S.sm, opacity: Date.parse(m.end) < now ? 0.45 : 1 }}>
            <AppText tone={running ? "accent" : "primary"} style={{ flex: 1 }}>{graha(m.lord)}</AppText>
            {/* The first period was already running at birth, so its beginning is shown as the birth itself. */}
            <AppText variant="caption" tone="secondary">{i === 0 ? t("rashifal.dasha.birth") : monthYear(m.start)} – {monthYear(m.end)}</AppText>
          </View>
        );
      })}
      <AppText variant="caption" tone="muted">{t("rashifal.dasha.note")}</AppText>
    </Card>
  );
}

/** Where the grahas are now, counted from the devotee's rashi, with the stage of Sade Sati. */
export function TransitsCard({ rashi, lagna }: { rashi: string; lagna: string }) {
  const { t } = useTranslation();
  const [result, setResult] = useState<{ for: string; transits: Transits } | null>(null);
  useEffect(() => {
    let cancelled = false;
    apiPost<Transits>(ENDPOINTS.transits, { rashi, lagna })
      .then((transits) => { if (!cancelled) setResult({ for: rashi, transits }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [rashi, lagna]);

  const transits = result?.for === rashi ? result.transits : null;
  if (!transits) return null;
  return (
    <Card style={{ gap: S.sm }}>
      <SectionTitle title={t("rashifal.transit.title")} />
      {transits.grahas.map((g) => (
        <View key={g.key} style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
          <View style={{ flex: 1 }}>
            <AppText>{t(`rashifal.grahas.${g.key}`)} · {isRashiKey(g.sign) ? t(`rashi.${g.sign}`) : g.sign}</AppText>
            {g.house_from_rashi ? <AppText variant="caption" tone="secondary">{t("rashifal.transit.house", { n: g.house_from_rashi })}</AppText> : null}
          </View>
          {g.retrograde ? <StatusPill label={t("rashifal.transit.retro")} tone="neutral" /> : null}
        </View>
      ))}
      <AppText tone={transits.sade_sati ? "accent" : "secondary"}>
        {transits.sade_sati ? t(`rashifal.transit.sadeSati.${transits.sade_sati}`) : t("rashifal.transit.noSadeSati")}
      </AppText>
      <AppText variant="caption" tone="muted">{t("rashifal.transit.note")}</AppText>
    </Card>
  );
}
