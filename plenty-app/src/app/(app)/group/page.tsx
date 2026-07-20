import { getCurrentUser } from "@/lib/auth";
import { getUserGroups } from "@/lib/groups";
import { getGroupDetail } from "@/lib/group";
import { GroupClient } from "./GroupClient";

export default async function GroupPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const groups = await getUserGroups(user.id);
  const initialDetail = groups.length > 0 ? await getGroupDetail(user.id, groups[0].id, "week") : null;

  return (
    <GroupClient
      userId={user.id}
      userName={user.name}
      groups={JSON.parse(JSON.stringify(groups))}
      initialDetail={initialDetail ? JSON.parse(JSON.stringify(initialDetail)) : null}
    />
  );
}
