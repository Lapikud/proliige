import { z } from "zod";

export const textUpTo = (max: number, what: string) =>
  z.string().trim().max(max, `Keep ${what} under ${max} characters.`);
