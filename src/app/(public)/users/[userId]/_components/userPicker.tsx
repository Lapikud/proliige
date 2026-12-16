"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FC, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { PublicUserView } from "~/domain/user";
import { Button } from "~/components/ui/button";
import { Field, Form } from "~/components/ui/form";
import { Select } from "~/components/ui/formControls";

interface Props {
  users: ReadonlyArray<PublicUserView>;
  current: string;
}

export const UserPicker: FC<Props> = ({ users, current }) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm({ defaultValues: { userId: current } });

  const userId = useWatch({
    control: form.control,
    name: "userId",
  });

  return (
    <Form
      form={form}
      onSubmit={(event) => {
        event.preventDefault();

        startTransition(() => {
          router.push(`/users/${userId}`);
        });
      }}
      className="flex-row items-end gap-2"
    >
      <Field name="userId" label="Compare with another user" className="min-w-0 flex-1">
        {(control) => (
          <Select {...control}>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.displayName}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Button
        type="submit"
        variant="outline"
        size="icon"
        className="shrink-0"
        aria-label="View profile"
        title="View profile"
        disabled={userId === current}
        pending={pending}
      >
        <ArrowRight aria-hidden />
      </Button>
    </Form>
  );
};
