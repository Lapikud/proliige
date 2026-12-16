import type { FC } from "react";
import type { ProofWithContext } from "~/core/ports/proof";
import type { PublicUserView } from "~/domain/user";
import { Accordion, GroupAccordionItem, GroupTitle } from "~/components/ui/accordion";
import { MyProofRow } from "./myRow";

const sections = [
  {
    status: "rejected",
    title: "Rejected",
  },
  {
    status: "pending",
    title: "Awaiting review",
  },
] as const;

interface Props {
  entries: ReadonlyArray<ProofWithContext>;
  reviewers: ReadonlyArray<PublicUserView>;
}

export const MyProofs: FC<Props> = ({ entries, reviewers }) => {
  const groups = sections
    .map((section) => ({
      ...section,
      entries: entries.filter((entry) => entry.proof.status === section.status),
    }))
    .filter((group) => group.entries.length > 0);

  if (groups.length === 0) {
    return null;
  }

  return (
    <section id="proofs" aria-label="My proofs">
      <Accordion
        type="multiple"
        className="flex flex-col gap-4"
        defaultValue={groups.map((group) => group.status)}
      >
        {groups.map((group) => (
          <GroupAccordionItem
            key={group.status}
            value={group.status}
            title={<GroupTitle name={group.title} count={group.entries.length} />}
          >
            <ul className="list-none px-2 py-1">
              {group.entries.map((entry) => (
                <li key={entry.proof.id} className="border-b border-border/70 last:border-b-0">
                  <MyProofRow entry={entry} reviewers={reviewers} />
                </li>
              ))}
            </ul>
          </GroupAccordionItem>
        ))}
      </Accordion>
    </section>
  );
};
