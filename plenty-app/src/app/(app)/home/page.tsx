import { getCurrentUser } from "@/lib/auth";
import { getHomeState } from "@/lib/home";
import { HomeClient } from "./HomeClient";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const state = await getHomeState(user.id);
  return <HomeClient initialState={JSON.parse(JSON.stringify(state))} />;
}
