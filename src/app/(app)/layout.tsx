import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { AppHeader } from "@/components/shared/AppHeader";
import { TabBar } from "@/components/shared/TabBar";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-dvh w-full bg-[var(--bg-muted)]">
      <div className="mx-auto min-h-dvh w-full max-w-md bg-[var(--bg-surface)] shadow-sm flex flex-col">
        <AppHeader shopName={session.shopName} isDemoSeed={session.isDemoSeed} />
        <main className="flex-1 flex flex-col">{children}</main>
        <TabBar />
      </div>
    </div>
  );
}
