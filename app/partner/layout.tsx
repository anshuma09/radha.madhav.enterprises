import { PartnerLayoutShell } from "@/components/partner/PartnerLayoutShell";

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <PartnerLayoutShell>{children}</PartnerLayoutShell>;
}
