import React from "react";

export function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  badges,
  actions,
}: {
  icon: React.ComponentType<{ className?: string }>;
  eyebrow: string;
  title: string;
  description: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex min-w-0 flex-col justify-between gap-4 border-b border-white/10 pb-5 pt-1 lg:flex-row lg:items-end">
      <div className="min-w-0 max-w-3xl">
        <div className="inline-flex max-w-full items-start gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-cherry-text sm:items-center">
          <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0" />
          <span className="min-w-0 break-words leading-snug">{eyebrow}</span>
        </div>
        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-ink sm:text-[1.95rem] sm:leading-tight">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-body sm:text-sm">
          {description}
        </p>
        {badges ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">{badges}</div>
        ) : null}
      </div>
      {actions ? (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2.5 lg:pb-0.5">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
