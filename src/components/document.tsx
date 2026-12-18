import type { ReactNode } from "react";
import { profile, type Language } from "@/data/portfolio";
import "../app/globals.css";
export const pageMetadata = (l: Language) => ({
  title: profile.name + " — " + profile.role,
  description: profile.bio[l],
  alternates: { languages: { vi: "/vi/", en: "/en/", ru: "/ru/" } },
  openGraph: {
    title: profile.name + " · Portfolio",
    description: profile.bio[l],
    type: "profile" as const,
  },
});
export function Document({
  lang,
  children,
}: {
  lang: Language;
  children: ReactNode;
}) {
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
