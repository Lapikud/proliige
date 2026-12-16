import { zodResolver } from "@hookform/resolvers/zod";
import { type BaseSyntheticEvent, useState, useTransition } from "react";
import { type DefaultValues, type FieldValues, get, type Path, useForm } from "react-hook-form";
import type { z } from "zod";
import type { ActionResult } from "./action";

type ServerAction<Input, Result> = (input: Input) => Promise<ActionResult<Result>>;

interface ActionFormOptions<Values, Output, Result> {
  readonly defaultValues: DefaultValues<Values>;
  readonly onSuccess?: (data: Result, values: Output) => void;
}

export function useActionForm<Input extends FieldValues, Output extends FieldValues, Result>(
  schema: z.ZodType<Output, Input>,
  action: ServerAction<Input, Result>,
  { defaultValues, onSuccess }: ActionFormOptions<Input, Output, Result>,
) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const isField = (name: string): name is Path<Input> => get(form.getValues(), name) !== undefined;
  const [pending, startTransition] = useTransition();

  const send = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await action(form.getValues());

      if (result.ok) {
        onSuccess?.(result.data, values);

        return;
      }

      for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
        if (isField(name)) {
          form.setError(name, { message });
        }
      }

      form.setError("root.server", { message: result.error });
    });
  });

  const submit = (event?: BaseSyntheticEvent) => {
    event?.stopPropagation();
    void send(event);
  };

  return {
    form,
    submit,
    pending,
  };
}

interface ActionOptions<Input, Result> {
  readonly onSuccess?: (data: Result, input: Input) => void;
  readonly onError?: (message: string, input: Input) => void;
}

export function useAction<Input, Result>(
  action: ServerAction<Input, Result>,
  { onSuccess, onError }: ActionOptions<Input, Result> = {},
) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (input: Input) => {
    setError(null);

    startTransition(async () => {
      const result = await action(input);

      if (result.ok) {
        onSuccess?.(result.data, input);

        return;
      }

      const message = Object.values(result.fieldErrors ?? {})[0] ?? result.error;

      setError(message);
      onError?.(message, input);
    });
  };

  const clearError = () => {
    setError(null);
  };

  return {
    run,
    pending,
    error,
    clearError,
  };
}
