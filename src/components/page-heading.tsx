import type { ReactNode } from "react";

export function PageHeading({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#718098]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[#17243b] sm:text-[24px]">
          {title}
        </h1>
        {description && <p className="mt-1 text-[12px] text-[#7c879a]">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}
