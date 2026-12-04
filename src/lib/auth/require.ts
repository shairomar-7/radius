import "server-only";
import { redirect } from "next/navigation";
import { currentUser, AppUser } from "./session";

/** For app pages: the logged-in user, or a redirect to /login. */
export async function requireUser(): Promise<AppUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
