import type { Metadata } from "next";
import { preconnect } from "react-dom";
import "./globals.css";

// Switzer + Bespoke Serif (variable) from Fontshare's own CDN. Their licence
// permits this, but not committing the font files to a public repo.
// font-display: swap keeps text visible on the Georgia/system fallbacks.
// One request per family: combining two variable (`@1`) fonts in a single
// Fontshare URL returns the wrong family for the second one.
const FONTSHARE_CSS = [
  "https://api.fontshare.com/v2/css?f[]=switzer@1&display=swap",
  "https://api.fontshare.com/v2/css?f[]=bespoke-serif@1&display=swap",
  // The italic is its own variable font (@2). Only pages that use it download it.
  "https://api.fontshare.com/v2/css?f[]=bespoke-serif@2&display=swap",
];

export const metadata: Metadata = {
  title: {
    default: "Tastemap — your definitive map of where to eat",
    template: "%s · Tastemap",
  },
  description:
    "A personal map and honestly-ranked list of every place you've eaten, and every place you still want to try.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  preconnect("https://api.fontshare.com");
  preconnect("https://cdn.fontshare.com", { crossOrigin: "anonymous" });

  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        {FONTSHARE_CSS.map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="default" />
        ))}
        {children}
      </body>
    </html>
  );
}
