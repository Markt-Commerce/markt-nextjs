import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { THEME_INIT_SCRIPT } from "@/lib/theme-storage";
import { AppPrompt } from "@/components/app-prompt/AppPrompt";
import { IOS_APP_ID } from "@/lib/app-links";

export const metadata: Metadata = {
  title: {
    default: "Markt — Shopping, the way it connects us.",
    template: "%s | Markt",
  },
  description:
    "Markt is a social-first commerce platform connecting local sellers and buyers — discover products through people, not just listings.",
  // Safari's own Smart App Banner, once the App Store id is configured.
  ...(IOS_APP_ID ? { itunes: { appId: IOS_APP_ID } } : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script below sets data-theme on
    // <html> before React hydrates, so the server and client markup for
    // this element intentionally differ.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className="min-h-full flex flex-col"
        // Browser extensions (Grammarly, password managers, etc.) inject
        // attributes like data-gr-ext-installed onto <body> before React
        // hydrates, which otherwise trips a false-positive hydration
        // mismatch warning that has nothing to do with this app's code.
        suppressHydrationWarning
      >
        <AppPrompt />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
