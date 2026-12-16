"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, type FC, useState } from "react";
import { toast } from "sonner";
import type { RecognitionBadge } from "~/core/ports/recognition";
import type { PublicUserView } from "~/domain/user";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTrigger } from "../ui/dialog";
import { RecognitionForm } from "./recognitionForm";

interface Props {
  recipients?: ReadonlyArray<PublicUserView>;
  recipient?: PublicUserView;
  badges: ReadonlyArray<RecognitionBadge>;
  size?: ComponentProps<typeof Button>["size"];
}

export const RecognizeButton: FC<Props> = ({ recipients = [], recipient, badges, size }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size}>Recognize</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[min(90dvh,850px)] max-w-2xl overflow-y-auto">
        <DialogHeader
          className="mb-4"
          title="Recognize a contribution"
          description={`Give ${recipient?.displayName ?? "pixels"} points for something they did.`}
        />
        <RecognitionForm
          recipients={recipients}
          {...(recipient && { recipient })}
          badges={badges}
          onPublished={() => {
            setOpen(false);

            toast.success(
              recipient ? `Recognized ${recipient.displayName}.` : "Recognition published.",
            );

            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
