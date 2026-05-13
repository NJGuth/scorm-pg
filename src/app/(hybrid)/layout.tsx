export default function HybridLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh w-full bg-background px-4 py-6">
      {children}
    </div>
  );
}
