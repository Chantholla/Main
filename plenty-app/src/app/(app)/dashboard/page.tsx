import { getCurrentUser } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/dashboard";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const overview = await getDashboardOverview(user.id, "day");
  return (
    <DashboardClient
      initialOverview={JSON.parse(JSON.stringify(overview))}
      userName={user.name}
    />
  );
}
