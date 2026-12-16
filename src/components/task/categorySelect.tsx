import type { ComponentProps, FC } from "react";
import type { Category } from "~/domain/task";
import { Select } from "../ui/formControls";

interface Props extends Omit<ComponentProps<typeof Select>, "children"> {
  readonly categories: ReadonlyArray<Pick<Category, "id" | "name">>;
}

export const CategorySelect: FC<Props> = ({ categories, ...props }) => (
  <Select {...props}>
    <option value="" disabled>
      Choose a category
    </option>
    {categories.map(({ id, name }) => (
      <option key={id} value={id}>
        {name}
      </option>
    ))}
  </Select>
);
