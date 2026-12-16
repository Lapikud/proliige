"use client";

import Image from "next/image";
import { type FC, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { createRecognitionBadgeAction } from "~/actions/recognition";
import { createRecognitionBadgeSchema } from "~/actions/recognition/schema";
import type { RecognitionBadge } from "~/core/ports/recognition";
import { useActionForm } from "~/lib/form";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTrigger } from "../ui/dialog";
import { Field, Form, FormActions, FormError } from "../ui/form";
import { Input } from "../ui/formControls";

interface Props {
  readonly onCreated?: (badge: RecognitionBadge) => void;
}

export const BadgeCreator: FC<Props> = ({ onCreated }) => {
  const [open, setOpen] = useState(false);

  const { form, submit, pending } = useActionForm(
    createRecognitionBadgeSchema,
    createRecognitionBadgeAction,
    {
      defaultValues: {
        label: "",
        imageUrl: "",
      },
      onSuccess: (badge) => {
        onCreated?.(badge);
        form.reset();
        setOpen(false);
      },
    },
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          Add a badge
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader className="mb-4" title="Add a badge" />
        <Form form={form} onSubmit={submit}>
          <Field name="label" label="Badge name">
            {(control) => <Input maxLength={60} {...control} />}
          </Field>
          <Field name="imageUrl" label="Image URL" hint="Optional.">
            {(control) => (
              <Input type="url" placeholder="https://example.com/badge.png" {...control} />
            )}
          </Field>
          <BadgePreview />
          <FormError />
          <FormActions className="justify-end">
            <Button type="submit" pending={pending}>
              {pending ? "Saving…" : "Save badge"}
            </Button>
          </FormActions>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

const BadgePreview: FC = () => {
  const { control } = useFormContext<{ imageUrl: string }>();

  const imageUrl = useWatch({
    control,
    name: "imageUrl",
  });

  if (!/^https?:\/\//i.test(imageUrl)) {
    return null;
  }

  return (
    <Image
      src={imageUrl}
      alt="Badge image preview"
      width={48}
      height={48}
      unoptimized
      className="size-12 rounded-full object-cover"
    />
  );
};
