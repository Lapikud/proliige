"use client";

import { useRouter } from "next/navigation";
import type { FC } from "react";
import { toast } from "sonner";
import type { RecognitionBadge } from "~/core/ports/recognition";
import type { PublicUserView } from "~/domain/user";
import { Card, CardTitle } from "~/components/ui/card";
import { RecognitionForm } from "~/components/admin/recognitionForm";

interface Props {
  recipients: ReadonlyArray<PublicUserView>;
  badges: ReadonlyArray<RecognitionBadge>;
}

export const RecognizePanel: FC<Props> = ({ recipients, badges }) => {
  const router = useRouter();

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardTitle>Recognize a contribution</CardTitle>
      <RecognitionForm
        recipients={recipients}
        badges={badges}
        onPublished={() => {
          toast.success("Recognition published.");
          router.refresh();
        }}
      />
    </Card>
  );
};
