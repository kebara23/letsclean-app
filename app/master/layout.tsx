import { MasterLayout } from "@/components/master-layout"

export default function MasterLayoutWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  return <MasterLayout>{children}</MasterLayout>
}

