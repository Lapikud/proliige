import type { FC } from "react";
import type { RecognitionAward } from "~/domain/points";
import { Badge } from "~/components/ui/badge";
import { UserText } from "~/components/ui/markdown";
import { AuditDialog, AuditField, AuditSection } from "~/components/review/auditDialog";
import { Time } from "~/components/ui/time";

interface Props {
  award: RecognitionAward;
  recipientName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const RecognitionAudit: FC<Props> = ({
  award: {
    recognitionId,
    description,
    descriptionMarkdown,
    points,
    badgeLabels,
    links,
    offFeed,
    awardedAt,
    awardedByName,
    reversedAt,
    takenBackByName,
  },
  recipientName,
  open,
  onOpenChange,
}) => {
  const visibility = offFeed ? "Not on the feed" : "On the feed";

  return (
    <AuditDialog
      open={open}
      onOpenChange={onOpenChange}
      person={recipientName}
      title="Recognition audit details"
      description={`${recipientName} was recognized for a contribution.`}
      idLabel="Recognition ID"
      id={recognitionId}
    >
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2" aria-label="Recognition history">
        <AuditField label="Recognized">{recipientName}</AuditField>
        <AuditField label="Recognized by">
          {awardedByName ?? "A reviewer"}
          <Time value={awardedAt} format="exact" className="block text-xs text-muted-foreground" />
        </AuditField>
        <AuditField label="Status">{reversedAt ? "Taken back" : visibility}</AuditField>
        <AuditField label="Points">
          {reversedAt ? `${points} points; subsequently reversed` : `${points} points awarded`}
        </AuditField>
        {reversedAt && (
          <AuditField label="Taken back by">
            {takenBackByName ?? "An admin"}
            <Time
              value={reversedAt}
              format="exact"
              className="block text-xs text-muted-foreground"
            />
          </AuditField>
        )}
      </dl>

      <AuditSection title="Contribution">
        <UserText
          text={description}
          markdown={descriptionMarkdown}
          className="rounded-xl border border-border bg-muted px-3 py-3 text-sm leading-relaxed"
        />
      </AuditSection>

      {badgeLabels.length > 0 && (
        <AuditSection title="Badges">
          <ul className="flex list-none flex-wrap gap-2 p-0">
            {badgeLabels.map((label) => (
              <li key={label}>
                <Badge variant="brand">{label}</Badge>
              </li>
            ))}
          </ul>
        </AuditSection>
      )}

      {links.length > 0 && (
        <AuditSection title="Links">
          <ul className="flex list-none flex-col gap-2 p-0 text-sm">
            {links.map(({ title, url }) => (
              <li key={`${title}-${url}`}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold wrap-break-word text-brand-ink underline underline-offset-4"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </AuditSection>
      )}
    </AuditDialog>
  );
};
