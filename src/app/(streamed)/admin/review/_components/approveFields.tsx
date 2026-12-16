"use client";

import { Check, Pencil, RotateCcw, X } from "lucide-react";
import { type FC, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { Category } from "~/domain/task";
import { Button } from "~/components/ui/button";
import { Field, FormError } from "~/components/ui/form";
import { Input, Textarea } from "~/components/ui/formControls";
import { CategorySelect } from "~/components/task/categorySelect";

interface ApproveFieldsProps {
  readonly ownTask: boolean;
  readonly categories: ReadonlyArray<Category>;
  readonly pending: boolean;
  readonly onReject: () => void;
}

export const ApproveFields: FC<ApproveFieldsProps> = ({
  ownTask,
  categories,
  pending,
  onReject,
}) => (
  <>
    {ownTask && <OwnTaskFields categories={categories} pending={pending} />}
    <FormError />
    <div className="grid grid-cols-2 gap-3">
      <Button type="submit" size="lg" pending={pending}>
        <Check aria-hidden="true" />
        {pending ? "Approving…" : "Approve"}
      </Button>
      <Button type="button" size="lg" variant="outline" disabled={pending} onClick={onReject}>
        <X aria-hidden="true" />
        Reject
      </Button>
    </div>
  </>
);

const OwnTaskFields: FC<Pick<ApproveFieldsProps, "categories" | "pending">> = ({
  categories,
  pending,
}) => {
  const { reset } = useFormContext();
  const [editing, setEditing] = useState(false);

  return (
    <>
      {editing && (
        <div className="flex flex-col gap-3 rounded-xl bg-muted p-3">
          <Field name="edit.title" label="Title">
            {(control) => <Input maxLength={120} {...control} />}
          </Field>
          <Field name="edit.description" label="Details">
            {(control) => <Textarea rows={3} maxLength={2000} {...control} />}
          </Field>
          <Field name="edit.categoryId" label="Category">
            {(control) => <CategorySelect categories={categories} {...control} />}
          </Field>
        </div>
      )}
      <div className="flex items-center gap-3">
        <Field
          name="edit.points"
          label="Award points"
          options={{ valueAsNumber: true }}
          className="flex-row flex-wrap items-center gap-3"
        >
          {(control) => <Input type="number" min={0} step={1} {...control} className="w-24" />}
        </Field>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={pending}
          onClick={() => {
            if (editing) {
              reset();
            }

            setEditing(!editing);
          }}
        >
          {editing ? <RotateCcw aria-hidden="true" /> : <Pencil aria-hidden="true" />}
          {editing ? "Reset" : "Edit task"}
        </Button>
      </div>
    </>
  );
};
