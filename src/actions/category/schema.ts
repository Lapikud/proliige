import { z } from "zod";
import type { CategoryInput } from "~/core/services/category";
import { textUpTo } from "~/actions/text";

export const categorySchema = z.object({
  name: textUpTo(60, "the name").min(1, "Give the category a name."),
}) satisfies z.ZodType<CategoryInput>;

export const createCategorySchema = z.object({ category: categorySchema });

export const updateCategorySchema = z.object({
  categoryId: z.uuid(),
  category: categorySchema,
});

export const deleteCategorySchema = z.object({ categoryId: z.uuid() });
