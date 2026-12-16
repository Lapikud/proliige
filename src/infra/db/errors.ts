import { z } from "zod";

const driverErrorSchema = z.looseObject({
  code: z.string(),
  constraint_name: z.string().optional(),
  constraint: z.string().optional(),
});

function driverError(error: unknown): z.infer<typeof driverErrorSchema> | null {
  let current: unknown = error;

  for (let depth = 0; depth < 5; depth += 1) {
    const driver = driverErrorSchema.safeParse(current);

    if (driver.success) {
      return driver.data;
    }

    if (typeof current !== "object" || current === null || !("cause" in current)) {
      return null;
    }

    current = current.cause;
  }

  return null;
}

export function isUniqueViolation(error: unknown): boolean {
  return driverError(error)?.code === "23505";
}

export function isForeignKeyViolation(error: unknown): boolean {
  return driverError(error)?.code === "23503";
}

export function violatedConstraint(error: unknown): string | null {
  const driver = driverError(error);

  return driver?.constraint_name ?? driver?.constraint ?? null;
}
