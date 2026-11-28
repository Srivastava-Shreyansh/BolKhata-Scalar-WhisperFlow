import { TabBar } from "@/components/shared/TabBar";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-1 flex-col min-h-dvh">
      <main className="flex-1 flex flex-col">{children}</main>
      <TabBar />
    </div>
  );
}
