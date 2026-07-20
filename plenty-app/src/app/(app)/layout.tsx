import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { TabBar } from "@/components/TabBar";
import { BadgeProvider } from "@/components/BadgeProvider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboarded) redirect("/onboarding");

  return (
    <BadgeProvider>
      <div className="flex-1 max-w-md w-full mx-auto px-4 pt-2 pb-28 relative">{children}</div>
      <TabBar />
    </BadgeProvider>
  );
}
