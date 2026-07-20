import { getCurrentUser } from "@/lib/auth";
import { getChallengeCatalog } from "@/lib/challengeCatalog";
import { getUserGroups } from "@/lib/groups";
import { ChallengesClient } from "./ChallengesClient";

export default async function ChallengesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [catalog, groups] = await Promise.all([
    getChallengeCatalog(user.id),
    getUserGroups(user.id),
  ]);
  return (
    <ChallengesClient
      initialCatalog={JSON.parse(JSON.stringify(catalog))}
      groups={JSON.parse(JSON.stringify(groups))}
      userName={user.name}
    />
  );
}
