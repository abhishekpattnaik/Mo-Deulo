import type { Metadata } from "next";
import { Noto_Sans_Devanagari, Noto_Sans_Oriya, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { tokens } from "@modeula/ui-tokens";
import { MockBadge } from "@/components/MockBadge";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-oriya", subsets: ["oriya"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"] });

export const metadata: Metadata = {
  title: "Mo Deula Portal",
  description: "Admin and temple trust portal for Mo Deula (sample build).",
};

// The portal is an operations tool: it uses the brand accent only, never the Lucky Colour themes.
const themeVars = {
  "--md-bg-canvas": tokens.colors.bg_canvas,
  "--md-bg-surface": tokens.colors.bg_surface,
  "--md-bg-subtle": tokens.colors.bg_subtle,
  "--md-border": tokens.colors.border_default,
  "--md-text-primary": tokens.colors.text_primary,
  "--md-text-secondary": tokens.colors.text_secondary,
  "--md-text-muted": tokens.colors.text_muted,
  "--md-accent": tokens.brand.default_accent,
  "--md-accent-soft": tokens.brand.default_accent_soft,
  "--md-accent-border": tokens.brand.default_accent_border,
  "--md-success": tokens.colors.status_success,
  "--md-warning": tokens.colors.status_warning,
  "--md-error": tokens.colors.status_error,
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      style={themeVars}
      className={`${jakarta.variable} ${oriya.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-line bg-surface print:hidden">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo-emblem.png" alt="" width={40} height={40} priority />
              <span className="text-lg font-bold">
                Mo Deula <span className="font-semibold text-ink-2">Portal</span>
              </span>
            </Link>
            <nav className="ml-auto flex items-center gap-1 text-sm font-semibold">
              <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-subtle">Admin</Link>
              <Link href="/trust" className="rounded-lg px-3 py-2 hover:bg-subtle">Temple Trust</Link>
            </nav>
            <MockBadge />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 print:max-w-none print:p-0">{children}</main>
      </body>
    </html>
  );
}
