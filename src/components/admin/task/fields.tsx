"use client";

import { type ChangeEvent, type FC, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { TaskValues } from "~/actions/task/schema";
import { completionPolicy } from "~/domain/completionPolicy";
import { taskPolicies } from "~/domain/task";
import { describeTaskPolicy } from "~/lib/taskLabels";
import {
  describeCooldownDuration,
  formatCooldownInput,
  parseCooldownInput,
} from "~/lib/taskDuration";
import { Field } from "../../ui/form";
import { Checkbox, Input, Select, Textarea } from "../../ui/formControls";
import type { CategoryView, TaskView } from "./model";

interface Props {
  readonly categories: Array<CategoryView>;
  readonly suggesting?: boolean;
}

export const TaskFields: FC<Props> = ({ categories, suggesting = false }) => {
  const { control, setValue } = useFormContext<{ task: TaskValues }>();
  const [policy, photoRequired, cooldownSeconds] = useWatch({
    control,
    name: ["task.policy", "task.photoRequired", "task.cooldownSeconds"],
  });
  const [cooldownInput, setCooldownInput] = useState(() => formatCooldownInput(cooldownSeconds));

  return (
    <>
      <Field name="task.title" label="Title">
        {(control) => <Input {...control} />}
      </Field>
      <Field name="task.description" label="Description">
        {(control) => <Textarea rows={3} {...control} />}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="task.categoryId" label="Category">
          {(control) => (
            <Select {...control}>
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          name="task.points"
          label={suggesting ? "Points you think it is worth" : "Points"}
          {...(suggesting ? { hint: "An admin sets the final points when publishing." } : {})}
          options={{ valueAsNumber: true }}
        >
          {(control) => <Input type="number" min={0} step={1} {...control} />}
        </Field>
        {!suggesting && (
          <Field name="task.policy" label="Completion policy">
            {(control) => (
              <Select {...control}>
                {taskPolicies.map((value) => (
                  <option key={value} value={value}>
                    {describeTaskPolicy(value)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {!suggesting && completionPolicy(policy).usesCooldown && (
          <Field name="task.cooldownSeconds" label="Cooldown">
            {(field) => (
              <>
                <Input
                  id={field.id}
                  aria-invalid={field["aria-invalid"]}
                  aria-describedby={field["aria-describedby"]}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  placeholder="e.g. 1y 2mo 3d 4h 5m 6s"
                  value={cooldownInput}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => {
                    const value = event.target.value;
                    setCooldownInput(value);
                    const parsed = parseCooldownInput(value);
                    setValue("task.cooldownSeconds", parsed ?? Number.NaN, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }}
                />
                {Number.isSafeInteger(cooldownSeconds) && cooldownSeconds >= 0 && (
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    {describeCooldownDuration(cooldownSeconds)}
                  </p>
                )}
              </>
            )}
          </Field>
        )}
      </div>

      {!suggesting && (
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Field name="task.photoRequired" label="Require photos" inline>
            {(control) => <Checkbox {...control} />}
          </Field>
          <Field name="task.textRequired" label="Require a written answer" inline>
            {(control) => <Checkbox {...control} />}
          </Field>
          <Field name="task.showOnFeed" label="Show proofs on the feed" inline>
            {(control) => <Checkbox {...control} />}
          </Field>
        </div>
      )}
      {!suggesting && photoRequired && (
        <Field name="task.photoInstructions" label="Instructions shown to the pixel">
          {(control) => <Input placeholder="Upload a photo of the sorted recycling" {...control} />}
        </Field>
      )}
    </>
  );
};

export function taskValues(
  categories: Array<CategoryView>,
  task?: TaskView,
  categoryId?: string,
): TaskValues {
  if (task) {
    return {
      title: task.title,
      description: task.description,
      categoryId: task.categoryId,
      points: task.points,
      policy: task.policy,
      cooldownSeconds: task.cooldownSeconds ?? 86_400,
      photoRequired: task.photoRequired,
      photoInstructions: task.photoInstructions ?? "",
      textRequired: task.textRequired,
      showOnFeed: task.showOnFeed,
    };
  }

  return {
    title: "",
    description: "",
    categoryId: categoryId ?? categories[0]?.id ?? "",
    points: 5,
    policy: "one_per_user",
    cooldownSeconds: 86_400,
    photoRequired: false,
    photoInstructions: "",
    textRequired: false,
    showOnFeed: true,
  };
}
