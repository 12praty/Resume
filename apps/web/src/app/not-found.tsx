import { LinkButton } from "@/components/ui/link-button";
import { ArrowRight, Compass, Home } from "@/components/ui/icon";

export const metadata = {
  title: "Page not found"
};

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-mesh px-6 text-center">
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[rgba(82,102,174,0.05)] to-transparent dark:from-[rgba(124,142,201,0.06)] pointer-events-none" />

      <div className="animate-fade-up max-w-md">
        <div className="mx-auto mb-8 flex size-16 items-center justify-center rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2 text-[var(--brand-primary)] shadow-[var(--shadow-xs)]">
          <Compass size={30} strokeWidth={1.5} />
        </div>

        <p className="font-display text-[4.5rem] font-semibold leading-none tracking-tight text-fg/90 sm:text-[5rem]">
          404
        </p>
        <h1 className="mt-3 font-display text-xl font-semibold tracking-tight">Page not found</h1>
        <p className="mx-auto mt-3 text-sm leading-relaxed text-fg-muted">
          The page you&apos;re looking for doesn&apos;t exist or was moved. Let&apos;s get you back to
          building resumes.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <LinkButton href="/" leadingIcon={<Home size={14} strokeWidth={1.75} />} variant="secondary">
            Go home
          </LinkButton>
          <LinkButton href="/builder" trailingIcon={<ArrowRight size={14} strokeWidth={1.75} />}>
            Open builder
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
