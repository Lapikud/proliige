"use client";

import { useRouter } from "next/navigation";
import { type FC, useState, useTransition } from "react";
import type { PublicUserView } from "~/domain/user";
import { Button } from "../ui/button";
import { Label, Select } from "../ui/formControls";

interface Props {
  users: ReadonlyArray<PublicUserView>;
  current: string;
}

export const UserPicker: FC<Props> = ({ users, current }) => {
  const router = useRouter();
  const [selected, setSelected] = useState(current);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => {
          router.push(`/users/${selected}`);
        });
      }}
    >
      <Label htmlFor="compare-user">Compare with another user</Label>
      <div className="flex gap-2">
        <Select
          id="compare-user"
          value={selected}
          onChange={(event) => {
            setSelected(event.target.value);
          }}
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.displayName}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline" disabled={selected === current} pending={pending}>
          View
        </Button>
      </div>
    </form>
  );
};
