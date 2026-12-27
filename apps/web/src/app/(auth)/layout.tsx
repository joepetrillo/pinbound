import { Brand } from "@/components/brand";

/**
 * Starts from the top instead of centering, so the form stays still when an
 * error or a longer step changes its height.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col gap-6 px-4 pt-20 pb-10 md:pt-32">
      <div className="flex justify-center">
        <Brand href="/" />
      </div>
      {children}
    </main>
  );
}
