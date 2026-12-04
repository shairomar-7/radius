import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/seed/plan";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  return (
    <div className="app-shell">
      <div className="phone-frame">
        <LoginForm demoEmail={DEMO_EMAIL} demoPassword={DEMO_PASSWORD} />
      </div>
    </div>
  );
}
