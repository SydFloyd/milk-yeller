import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionName, verifySession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (verifySession((await cookies()).get(sessionName)?.value)) redirect("/admin");
  return (
    <section className="sign-in">
      <Link className="brand" href="/">
        milk yeller
      </Link>
      <h1>Sign in</h1>
      <form className="stack" method="post" action="/api/admin/login">
        <label>
          Email address
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {(await searchParams).error && (
          <p role="alert">
            Check your email and password. After five attempts, wait ten minutes before
            trying again.
          </p>
        )}
        <button className="primary" type="submit">
          Sign in
        </button>
      </form>
    </section>
  );
}
