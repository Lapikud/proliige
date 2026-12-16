export const hasDuplicates = (values: ReadonlyArray<string>): boolean =>
  new Set(values).size !== values.length;
