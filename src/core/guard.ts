import { forbidden, unauthenticated } from "~/domain/errors";
import type { User } from "~/domain/user";

export function guard<Viewer extends User | null, Args extends Array<unknown>, Result>(
  rule: (user: User | null) => user is Viewer,
  method: (user: Viewer, ...args: Args) => Result | Promise<Result>,
) {
  return async (user: User | null, ...args: Args): Promise<Result> => {
    if (!rule(user)) {
      throw user === null ? unauthenticated() : forbidden();
    }

    return method(user, ...args);
  };
}
