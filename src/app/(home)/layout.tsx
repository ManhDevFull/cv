import { Document, pageMetadata } from "@/components/document";
export const metadata = pageMetadata("vi");
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="vi">{children}</Document>;
}
