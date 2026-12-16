import type { FC, ReactNode } from "react";

interface Props {
  readonly rank: number;
  readonly of: number;
  readonly points: number;
  readonly approved: number;
}

export const Standing: FC<Props> = ({ rank, of, points, approved }) => (
  <dl className="grid grid-cols-3 gap-3">
    <Stat label="Rank" highlight>
      {rank > 0 ? `#${String(rank)}` : "-"}
      <span className="text-xs font-normal"> of {of}</span>
    </Stat>
    <Stat label="Points">{points}</Stat>
    <Stat label="Approved">{approved}</Stat>
  </dl>
);

const Stat: FC<{
  label: string;
  highlight?: boolean;
  children: ReactNode;
}> = ({ label, highlight = false, children }) => (
  <div
    className={
      highlight
        ? "flex flex-col gap-1 rounded-2xl border-2 border-foreground bg-primary p-3 shadow-hard"
        : "flex flex-col gap-1 rounded-2xl border border-border bg-card p-3 shadow-card"
    }
  >
    <dt className="text-xs font-bold">{label}</dt>
    <dd className="font-mono text-xl tabular-nums sm:text-2xl">{children}</dd>
  </div>
);
