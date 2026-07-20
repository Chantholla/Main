import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getDiscoverList, getSubcategoriesByCategory } from "@/lib/discover";
import { DiscoverClient } from "./DiscoverClient";

export default async function DiscoverPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [products, subcategories] = await Promise.all([
    getDiscoverList(user.id, { sort: "az" }),
    getSubcategoriesByCategory(),
  ]);
  return (
    <Suspense>
      <DiscoverClient
        initialProducts={JSON.parse(JSON.stringify(products))}
        subcategories={subcategories}
        userName={user.name}
      />
    </Suspense>
  );
}
