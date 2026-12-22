import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Noto_Sans_Oriya, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { tokens, type GradientName } from "@modeula/ui-tokens";
import { API, PORTAL, ROUTES, WORKSPACES } from "@/config";
import { MockBadge } from "@/shared/MockBadge";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-oriya", subsets: ["oriya"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = { title: PORTAL.title, description: PORTAL.description };

const css = (name: GradientName, angle: string) => `linear-gradient(${angle}, ${tokens.gradients[name].join(", ")})`;

// The portal is an operations tool: it uses the brand accent only, never the Lucky Colour themes.
const themeVars = {
  "--md-bg-canvas": tokens.colors.bg_canvas,
  "--md-bg-surface": tokens.colors.bg_surface,
  "--md-bg-subtle": tokens.colors.bg_subtle,
  "--md-border": tokens.colors.border_default,
  "--md-text-primary": tokens.colors.text_primary,
  "--md-text-secondary": tokens.colors.text_secondary,
  "--md-text-muted": tokens.colors.text_muted,
  "--md-on-dark": tokens.colors.on_dark,
  "--md-on-dark-muted": tokens.colors.on_dark_muted,
  "--md-accent": tokens.brand.default_accent,
  "--md-accent-soft": tokens.brand.default_accent_soft,
  "--md-accent-border": tokens.brand.default_accent_border,
  "--md-success": tokens.colors.status_success,
  "--md-success-soft": tokens.colors.status_success_soft,
  "--md-warning": tokens.colors.status_warning,
  "--md-warning-soft": tokens.colors.status_warning_soft,
  "--md-error": tokens.colors.status_error,
  "--md-error-soft": tokens.colors.status_error_soft,
  "--md-hero-gradient": css("brand_hero", "120deg"),
  "--md-canvas-gradient": css("canvas", "180deg"),
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      style={themeVars}
      className={`${jakarta.variable} ${oriya.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <header className="bg-hero shadow-md print:hidden">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
            <Link href={ROUTES.home} className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas">
                <Image src={PORTAL.logoSrc} alt="" width={PORTAL.logoSize} height={PORTAL.logoSize} priority />
              </span>
              <span className="text-lg font-bold text-on-dark">
                {PORTAL.name} <span className="font-semibold text-on-dark-muted">{PORTAL.suffix}</span>
              </span>
            </Link>
            <nav className="ml-auto flex items-center gap-1 text-sm font-semibold text-on-dark">
              {WORKSPACES.map((w) => (
                <Link key={w.href} href={w.href} className="rounded-lg px-3 py-2 hover:bg-on-dark/15">{w.nav}</Link>
              ))}
            </nav>
            {/* Only shown when the portal is running on its bundled sample data. */}
            {!API.enabled && <MockBadge />}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 print:max-w-none print:p-0">{children}</main>
      </body>
    </html>
  );
}
