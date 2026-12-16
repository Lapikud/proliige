"use client";

import { useState, type FC } from "react";
import { toast } from "sonner";
import { setProofHiddenAction } from "~/actions/review";
import { Menu, MenuContent, MenuItem, MoreButton } from "../ui/menu";
import { ReportDialog } from "./reportDialog";
import { UnapproveDialog } from "./unapproveDialog";
import { useFeedVisibility } from "./useFeedVisibility";

interface Props {
  proofId: string;
  taskTitle: string;
  points: number;
  hidden: boolean;
  canHide: boolean;
  reported: boolean;
  canModerate: boolean;
  onHiddenChange: (hidden: boolean) => void;
  onUnapproved: () => void;
}

export const PostMenu: FC<Props> = ({
  proofId,
  taskTitle,
  points,
  hidden,
  canHide,
  reported: initiallyReported,
  canModerate,
  onHiddenChange,
  onUnapproved,
}) => {
  const [dialog, setDialog] = useState<"report" | "unapprove" | null>(null);
  const [reported, setReported] = useState(initiallyReported);

  const visibility = useFeedVisibility(setProofHiddenAction, { proofId }, onHiddenChange);

  const onOpenChange = (open: boolean) => {
    if (!open) {
      setDialog(null);
    }
  };

  return (
    <>
      <Menu>
        <MoreButton label="Post actions" />
        <MenuContent>
          {canModerate ? (
            <>
              {canHide && (
                <MenuItem
                  disabled={visibility.pending}
                  onSelect={() => {
                    visibility.setHidden(!hidden);
                  }}
                >
                  {hidden ? "Show in feed" : "Remove from feed"}
                </MenuItem>
              )}
              <MenuItem
                className="text-destructive"
                onSelect={() => {
                  setDialog("unapprove");
                }}
              >
                Unapprove…
              </MenuItem>
            </>
          ) : (
            <MenuItem
              disabled={reported}
              onSelect={() => {
                setDialog("report");
              }}
            >
              {reported ? "Reported" : "Report post…"}
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
      {canModerate ? (
        <UnapproveDialog
          proofId={proofId}
          taskTitle={taskTitle}
          points={points}
          open={dialog === "unapprove"}
          onOpenChange={onOpenChange}
          onDone={() => {
            setDialog(null);
            onUnapproved();
          }}
        />
      ) : (
        <ReportDialog
          proofId={proofId}
          taskTitle={taskTitle}
          open={dialog === "report"}
          onOpenChange={onOpenChange}
          onDone={() => {
            setDialog(null);
            setReported(true);
            toast("Thanks. An admin will take a look.");
          }}
        />
      )}
    </>
  );
};
