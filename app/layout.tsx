import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";

/** Set SITE_URL when the site is built for its real address. Until then, search engines are asked not to list it. */
const site = process.env.SITE_URL?.trim();
const description = "A robotics competition for middle and high school students from Chantilly High School, the FSLA Club and the Arduino Club. Enter alone or in a team of up to 3.";

export const metadata: Metadata = {
  title: "Line Following Robot Competition | Chantilly High School",
  description,
  ...(site ? { metadataBase: new URL(site) } : { robots: { index: false } }),
  openGraph: { title: "Line Following Robot Competition", description, ...(site && { images: ["/scene-still.jpg"] }) },
};

export const viewport: Viewport = { themeColor: "#050a26", colorScheme: "dark", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
