"use client";

import { Check } from "lucide-react";
import {
  type FC,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { approveProofsAction } from "~/actions/review";
import type { Category } from "~/domain/task";
import { useAction } from "~/lib/form";
import { Button } from "../ui/button";
import { ErrorState } from "../ui/feedback";
import { ReviewCard, type ReviewCardHandle } from "./card";
import type { PendingProofView } from "./model";
import { approvedToast } from "./undoApproval";

interface Props {
  proofs: ReadonlyArray<PendingProofView>;
  categories: ReadonlyArray<Category>;
  className: string;
  children?: ReactNode;
}

const proofCount = (n: number) => `${n} ${n === 1 ? "proof" : "proofs"}`;

export const ReviewQueue: FC<Props> = ({ proofs, categories, className, children }) => {
  const [selectedIds, setSelectedIds] = useState<ReadonlyArray<string>>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const cards = useRef(new Map<string, ReviewCardHandle>());
  const selected = selectedIds.filter((id) => proofs.some((proof) => proof.proofId === id));
  const allSelected = selected.length === proofs.length;
  const ownTasksSelected = proofs.some(
    (proof) => proof.ownTask && selected.includes(proof.proofId),
  );
  const approveMany = useAction(approveProofsAction, {
    onSuccess: ({ approvedIds, failedIds }) => {
      setSelectedIds(failedIds);
      if (approvedIds.length > 0) {
        approvedToast(`Approved ${proofCount(approvedIds.length)}.`, approvedIds);
      }
      if (failedIds.length > 0) {
        toast.error(`${proofCount(failedIds.length)} could not be approved. Refresh the queue.`);
      }
    },
  });

  const toggle = (proofId: string, checked: boolean) => {
    setSelectedIds((current) =>
      checked ? [...current, proofId] : current.filter((id) => id !== proofId),
    );
  };
  const focusAt = (index: number) => {
    const proof = proofs[Math.min(Math.max(index, 0), proofs.length - 1)];
    if (proof) cards.current.get(proof.proofId)?.focus();
  };
  const focusNeighbour = (proofId: string) => {
    const index = proofs.findIndex((proof) => proof.proofId === proofId);
    focusAt(index + 1 < proofs.length ? index + 1 : index - 1);
  };

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) setCurrentId(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { target } = event;
    const typing =
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && target.type !== "checkbox") ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (typing || event.altKey || event.ctrlKey || event.metaKey) return;

    const index = proofs.findIndex((proof) => proof.proofId === currentId);
    const current = currentId === null ? undefined : cards.current.get(currentId);
    const key = event.key.toLowerCase();

    if (key === "j") focusAt(index + 1);
    else if (key === "k") focusAt(index - 1);
    else if (key === "a" && current) current.approve();
    else if (key === "r" && current) current.reject();
    else if (key === "x" && currentId !== null) toggle(currentId, !selected.includes(currentId));
    else return;
    event.preventDefault();
  };

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="pending-heading"
      aria-describedby={proofs.length > 0 ? "review-shortcuts" : undefined}
      className={className}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    >
      {children}
      {proofs.length > 0 && (
        <p id="review-shortcuts" className="hidden text-xs text-muted-foreground lg:block">
          Shortcuts: <kbd className="font-mono">J</kbd>/<kbd className="font-mono">K</kbd> next and
          previous, <kbd className="font-mono">A</kbd> approve, <kbd className="font-mono">R</kbd>{" "}
          reject, <kbd className="font-mono">X</kbd> select.
        </p>
      )}
      {selected.length > 0 && (
        <div className="sticky top-0 z-10 before:absolute before:inset-x-0 before:-top-2 before:-bottom-4 before:-z-10 before:bg-background/70 before:[mask-image:linear-gradient(to_bottom,black_75%,transparent)] before:backdrop-blur-md lg:before:-inset-x-3">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2 pl-4 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold">{selected.length} selected</p>
              <Button
                variant="ghost"
                size="sm"
                disabled={approveMany.pending}
                onClick={() => {
                  setSelectedIds(allSelected ? [] : proofs.map((proof) => proof.proofId));
                }}
              >
                {allSelected ? "Clear" : `Select all ${proofs.length}`}
              </Button>
              <Button
                size="sm"
                className="ml-auto"
                pending={approveMany.pending}
                onClick={() => {
                  approveMany.run({ proofIds: selected });
                }}
              >
                <Check aria-hidden="true" />
                {approveMany.pending ? "Approving…" : `Approve ${proofCount(selected.length)}`}
              </Button>
            </div>
            {ownTasksSelected && (
              <p className="text-xs text-muted-foreground">
                Own tasks get the points their pixel suggested.
              </p>
            )}
            {approveMany.error && <ErrorState description={approveMany.error} />}
          </div>
        </div>
      )}
      <ul className="flex list-none flex-col gap-3 p-0">
        {proofs.map((item) => (
          <li
            key={item.proofId}
            onFocus={() => {
              setCurrentId(item.proofId);
            }}
          >
            <ReviewCard
              ref={(handle) => {
                if (handle) cards.current.set(item.proofId, handle);

                return () => {
                  cards.current.delete(item.proofId);
                };
              }}
              proof={item}
              categories={categories}
              selected={selected.includes(item.proofId)}
              onSelectedChange={(checked) => {
                toggle(item.proofId, checked);
              }}
              onReviewed={() => {
                focusNeighbour(item.proofId);
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
