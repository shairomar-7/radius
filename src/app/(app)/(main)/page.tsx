import { requireUser } from "@/lib/auth/require";
import { listUpcoming } from "@/lib/app/activities";
import { firstName } from "@/lib/app/profile-shape";
import Discover from "@/components/app/Discover";

export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const user = await requireUser();
  const items = await listUpcoming(user.id);
  return <Discover items={items} firstName={firstName(user.display_name)} />;
}
