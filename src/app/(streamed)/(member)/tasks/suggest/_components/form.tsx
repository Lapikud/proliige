"use client";

import { useRouter } from "next/navigation";
import type { FC } from "react";
import { toast } from "sonner";
import { suggestTaskAction } from "~/actions/task";
import { createTaskSchema } from "~/actions/task/schema";
import type { Category } from "~/domain/task";
import { useActionForm } from "~/lib/form";
import { TaskFields, taskValues } from "~/components/admin/task/fields";
import { Button } from "~/components/ui/button";
import { Form, FormActions, FormError } from "~/components/ui/form";

export const SuggestTaskForm: FC<{ categories: ReadonlyArray<Category> }> = ({ categories }) => {
  const router = useRouter();

  const { form, submit, pending } = useActionForm(createTaskSchema, suggestTaskAction, {
    defaultValues: {
      task: {
        ...taskValues([...categories]),
        categoryId: "",
      },
    },
    onSuccess: () => {
      toast.success("Thanks! An admin will look at your suggestion.");
      router.push("/");
    },
  });

  return (
    <Form
      form={form}
      onSubmit={submit}
      className="gap-5 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <TaskFields categories={[...categories]} suggesting />
      <FormError />
      <FormActions className="justify-end border-t border-border pt-4">
        <Button type="submit" size="lg" className="w-full sm:w-auto" pending={pending}>
          {pending ? "Sending…" : "Send suggestion"}
        </Button>
      </FormActions>
    </Form>
  );
};
