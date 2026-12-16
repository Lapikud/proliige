import type { FC } from "react";
import { formatDate, formatDateTime, formatRelative } from "~/lib/utils";

const formats = {
  relative: formatRelative,
  date: formatDate,
  exact: formatDateTime,
};

interface Props {
  readonly value: Date | string;
  readonly format?: keyof typeof formats;
  readonly className?: string;
}

export const Time: FC<Props> = ({ value, format = "relative", className }) => (
  <time
    dateTime={new Date(value).toISOString()}
    title={format === "relative" ? formatDateTime(value) : undefined}
    className={className}
  >
    {formats[format](value)}
  </time>
);
