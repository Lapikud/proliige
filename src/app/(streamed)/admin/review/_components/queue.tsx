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
import { Button } from "~/components/ui/button";
import { ErrorState } from "~/components/ui/feedback";
import { ReviewCard, type ReviewCardHandle } from "./card";
import type { PendingProofView } from "./model";
import { approvedToast } from "./undoApproval";
import styles from "./queue.module.css";
import { scrollArea } from "./scrollArea";
import { countOf } from "~/lib/utils";

interface Props {
  proofs: ReadonlyArray<PendingProofView>;
  categories: ReadonlyArray<Category>;
  children?: ReactNode;
}

export const ReviewQueue: FC<Props> = ({ proofs, categories, children }) => {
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
        approvedToast(`Approved ${countOf(approvedIds.length, "proof")}.`, approvedIds);
      }

      if (failedIds.length > 0) {
        toast.error(
          `${countOf(failedIds.length, "proof")} could not be approved. Refresh the queue.`,
        );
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

    if (proof) {
      cards.current.get(proof.proofId)?.focus();
    }
  };

  const focusNeighbour = (proofId: string) => {
    const index = proofs.findIndex((proof) => proof.proofId === proofId);

    focusAt(index + 1 < proofs.length ? index + 1 : index - 1);
  };

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) {
      setCurrentId(null);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (isTyping(event.target) || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const index = proofs.findIndex((proof) => proof.proofId === currentId);
    const current = currentId === null ? undefined : cards.current.get(currentId);

    const shortcuts = new Map([
      [
        "j",
        () => {
          focusAt(index + 1);
        },
      ],
      [
        "k",
        () => {
          focusAt(index - 1);
        },
      ],
    ]);

    if (current) {
      shortcuts.set("a", current.approve).set("r", current.reject);
    }

    if (currentId !== null) {
      shortcuts.set("x", () => {
        toggle(currentId, !selected.includes(currentId));
      });
    }

    const run = shortcuts.get(event.key.toLowerCase());

    if (run) {
      run();
      event.preventDefault();
    }
  };

  return (
    <section
      tabIndex={0}
      aria-labelledby="pending-heading"
      aria-describedby={proofs.length > 0 ? "review-shortcuts" : undefined}
      className={scrollArea}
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
        <div className={`${styles.selectionBackdrop} sticky top-0 z-10`}>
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
                {approveMany.pending
                  ? "Approving…"
                  : `Approve ${countOf(selected.length, "proof")}`}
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
                if (handle) {
                  cards.current.set(item.proofId, handle);
                } else {
                  cards.current.delete(item.proofId);
                }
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
    </section>
  );
};

function isTyping(target: EventTarget): boolean {
  if (target instanceof HTMLInputElement) {
    return target.type !== "checkbox";
  }

  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
    return true;
  }

  return target instanceof HTMLElement && target.isContentEditable;
}
