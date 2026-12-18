import { Document, pageMetadata } from "@/components/document";
import { language } from "@/data/language";
type Params = Promise<{ lang: string }>;
export const dynamicParams = false;
export function generateStaticParams() {
  return ["vi", "en", "ru"].map((lang) => ({ lang }));
}
export async function generateMetadata({ params }: { params: Params }) {
  return pageMetadata(language((await params).lang));
}
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  return <Document lang={language((await params).lang)}>{children}</Document>;
}
