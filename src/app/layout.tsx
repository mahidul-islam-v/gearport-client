import type { Metadata } from "next";
import type { ReactNode } from "react";

import { themeInitialization } from "@/lib/theme";
import "@fontsource-variable/inter";
import "./globals.css";
import "./home.css";
import "./marketplace.css";
import "./dashboard.css";
import "./transactions.css";

export const metadata: Metadata = {
  title: { default: "GearPort", template: "%s | GearPort" },
  description:
    "Find cameras, tools and outdoor gear from local owners across Bangladesh.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitialization }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
