import { requireUser } from "@/lib/auth/require";
import { homeOf } from "@/lib/app/activities";
import { defaultForm } from "@/lib/app/create-shape";
import CreateForm from "./CreateForm";

export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const user = await requireUser();
  return <CreateForm defaults={defaultForm()} home={homeOf(user)} />;
}
