import { Portfolio } from "@/components/portfolio";
import { language } from "@/data/language";
export default async function Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  return <Portfolio lang={language((await params).lang)} />;
}
