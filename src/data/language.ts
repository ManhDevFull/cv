import { notFound } from "next/navigation";
import type { Language } from "./portfolio";
export function language(value: string): Language {
  if (value === "vi" || value === "en" || value === "ru") return value;
  notFound();
}
