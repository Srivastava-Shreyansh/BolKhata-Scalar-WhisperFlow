export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-dvh w-full bg-[var(--bg-muted)]">
      <div className="mx-auto min-h-dvh w-full max-w-md bg-[var(--bg-surface)] shadow-sm flex flex-col">
        {children}
      </div>
    </div>
  );
}
