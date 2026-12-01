import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";

/**
 * `/admin/*` layout — the admin shell and the server-side ADMIN gate.
 *
 * Access control happens twice, both server-side:
 *   1. middleware.ts (`authorized` callback) redirects non-admins to /login;
 *   2. this layout re-checks the session role — defence in depth, so no
 *      admin route can render even if the middleware matcher is ever missed.
 *
 * The role in the JWT is only ever assigned in `auth.ts` after a successful
 * credentials login (ADMIN_EMAILS allowlist; the public demo account can
 * never be elevated). Nothing here trusts the URL or any client-side state.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/login?callbackUrl=/admin");
  }

  const name = session.user.name ?? "Admin";
  const email = session.user.email ?? "";

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/" });
  }

  return (
    <div className="min-h-screen bg-section text-plum">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 lg:gap-4">
            <span className="font-display text-[20px] font-semibold text-plum sm:text-[22px]">
              WrapUrs <span className="text-brand">Admin</span>
            </span>
            <div className="flex items-center gap-2.5 text-[12.5px] lg:hidden">
              <Link href="/" className="font-semibold text-plum-muted hover:text-brand">
                Store
              </Link>
              <form action={handleSignOut}>
                <button
                  type="submit"
                  className="rounded-full border border-line bg-section px-3 py-1 font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                >
                  Sign out
                </button>
              </form>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto pb-1 text-[13px] font-semibold [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 sm:text-[13.5px] [&::-webkit-scrollbar]:hidden">
            <Link
              href="/admin"
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-brand hover:bg-section"
            >
              Dashboard
            </Link>
            <Link
              href="/admin/categories"
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-plum-muted hover:bg-section hover:text-brand"
            >
              Categories
            </Link>
            <Link
              href="/admin/products"
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-plum-muted hover:bg-section hover:text-brand"
            >
              Products
            </Link>
            <Link
              href="/admin/orders"
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-plum-muted hover:bg-section hover:text-brand"
            >
              Orders
            </Link>
            <Link
              href="/admin/settings"
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-plum-muted hover:bg-section hover:text-brand"
            >
              Main Screen &amp; Theme
            </Link>
          </nav>

          <div className="hidden items-center gap-3 text-[13px] lg:flex">
            <span className="text-plum-muted">
              {name} · {email}
            </span>
            <Link href="/" className="font-semibold text-plum-muted hover:text-brand">
              Back to store
            </Link>
            <form action={handleSignOut}>
              <button
                type="submit"
                className="rounded-full border border-line bg-section px-4 py-1.5 font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl overflow-x-clip px-3 py-5 sm:px-4 sm:py-8">{children}</main>
    </div>
  );
}
