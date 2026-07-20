import { getCurrentUser } from "@/lib/auth";
import { ProfileClient } from "./ProfileClient";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <ProfileClient
      initial={{
        name: user.name,
        email: user.email,
        darkMode: user.darkMode,
        largerText: user.largerText,
        notifDailyReminder: user.notifDailyReminder,
        notifNewChallenge: user.notifNewChallenge,
        notifGroupActivity: user.notifGroupActivity,
      }}
    />
  );
}
