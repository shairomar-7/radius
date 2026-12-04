import { requireUser } from "@/lib/auth/require";
import { homeOf, listUpcoming } from "@/lib/app/activities";
import { firstName } from "@/lib/app/profile-shape";
import { clampRadius } from "@/lib/app/geo";
import Discover from "@/components/app/Discover";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const user = await requireUser();
  const home = homeOf(user);
  const items = await listUpcoming(user.id, home);
  return (
    <Discover
      items={items}
      firstName={firstName(user.display_name)}
      home={home ? { ...home, address: user.home_address ?? "Home" } : null}
      initialRadius={clampRadius(Number(user.search_radius_mi))}
    />
  );
}
