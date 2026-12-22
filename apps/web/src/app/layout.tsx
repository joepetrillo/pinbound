import { env } from "node:process";

import { ThemeProvider } from "@wrksz/themes/next";
import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";

import { cn } from "@/lib/utils";

import "./globals.css";

const allo = localFont({
  src: "../../node_modules/allo-font/fonts/webfonts/AlloVariableFriendly.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-allo",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  env.VERCEL_PROJECT_PRODUCTION_URL === undefined
    ? "http://localhost:3000"
    : `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Pinbound — 24/7 AI Voice Receptionist for Golf Pro Shops",
    template: "%s · Pinbound",
  },
  description:
    "Answer every golfer call 24/7 with live course conditions, booking link texts, and smart pro shop routing.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={cn(
        "antialiased",
        "overflow-y-scroll",
        allo.variable,
        geistMono.variable
      )}
    >
      <body>
        <div className="isolate">
          <ThemeProvider
            enableSystem
            storage="localStorage"
            enableColorScheme
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}
