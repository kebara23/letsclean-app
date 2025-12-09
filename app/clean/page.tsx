import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/core/auth"
import { getPropertiesForUser, getEnabledModulesForUser } from "@/lib/core/property"

export default async function CleanModulePage({
  searchParams,
}: {
  searchParams: { property?: string }
}) {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }

  const propertyId = searchParams.property
  if (!propertyId) {
    const properties = await getPropertiesForUser(user.id)
    if (properties.length > 0) {
      redirect(`/clean?property=${properties[0].id}`)
    } else {
      redirect("/master")
    }
  }

  // Check module access
  const enabledModules = await getEnabledModulesForUser(user.id, propertyId)
  if (!enabledModules.includes("clean")) {
    redirect("/master")
  }

  // Get user role to redirect to appropriate view
  const { getUserRolesForProperty } = await import("@/lib/core/property")
  const userProperty = await getUserRolesForProperty(user.id, propertyId)

  if (!userProperty) {
    redirect("/master")
  }

  // Redirect based on role
  const role = userProperty.role
  if (role === "attendant") {
    redirect(`/clean/attendant/today?property=${propertyId}`)
  } else if (role === "supervisor") {
    redirect(`/clean/supervisor/today?property=${propertyId}`)
  } else if (["manager", "gm", "admin"].includes(role)) {
    redirect(`/clean/manager/dashboard?property=${propertyId}`)
  } else {
    redirect("/master")
  }
}

