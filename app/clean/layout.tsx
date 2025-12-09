import { MasterLayout } from "@/components/master-layout"

export default function CleanLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <MasterLayout>{children}</MasterLayout>
}

