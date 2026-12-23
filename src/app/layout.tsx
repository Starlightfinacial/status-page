import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { getSettings } from "@/lib/settings";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { siteName } = await getSettings();
  const title = `${siteName} status`;
  const description = `Live status, uptime and recent incidents for ${siteName}.`;
  return { title, description, openGraph: { title, description } };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { siteName, appUrl } = await getSettings();
  return (
    <html lang="en-AU" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="relative isolate flex min-h-full flex-col overflow-x-hidden bg-white text-black dark:bg-black dark:text-zinc-50">
        {/* A dotted sky. */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-[640px] bg-[radial-gradient(circle,rgba(0,0,0,0.14)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_40%_30%,black_20%,transparent_75%)] [background-size:24px_24px] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.15)_1px,transparent_1px)]"
        />
        <header>
          <div className="mx-auto flex h-20 w-full max-w-5xl items-center justify-between px-6">
            <p className="text-lg font-semibold tracking-tight">
              {siteName}. <span className="font-normal text-zinc-500 dark:text-zinc-400">Status</span>
            </p>
            {appUrl && (
              <a
                href={appUrl}
                className="rounded-full border border-black/[.12] bg-white/60 px-4 py-1.5 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.16] dark:bg-black/40 dark:hover:bg-white/[.08]"
              >
                Open app
              </a>
            )}
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-6 py-8 text-xs text-zinc-500 dark:text-zinc-400">
          © {new Date().getFullYear()} {siteName}.
        </footer>
      </body>
    </html>
  );
}
