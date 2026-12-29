import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionName, verifySession } from "./admin-auth";

export async function requireAdmin() {
  const userId = verifySession((await cookies()).get(sessionName)?.value);
  if (!userId) redirect("/admin/login");
  return userId;
}
