export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

export interface Filter {
  readonly key: string;
  readonly label: string;
  readonly options: ReadonlyArray<FilterOption>;
  readonly numeric?: boolean;
}

export interface Suggestion {
  readonly query: string;
  readonly term: string;
  readonly label: string;
}

interface Term {
  readonly filter: Filter;
  readonly values: ReadonlyArray<string>;
  readonly negated: boolean;
}

interface ParsedQuery {
  readonly words: ReadonlyArray<string>;
  readonly terms: ReadonlyArray<Term>;
}

interface Searchable {
  readonly text: ReadonlyArray<string>;
  readonly values: Readonly<Record<string, ReadonlyArray<string> | number>>;
}

const token = /(?:[^\s"]|"[^"]*(?:"|$))+/g;
const maxSuggestions = 8;

const normalize = (value: string) => value.replaceAll('"', "").trim().toLocaleLowerCase();
const quote = (value: string) => (/[\s,]/.test(value) ? `"${value}"` : value);
const tokensOf = (query: string): ReadonlyArray<string> => query.match(token) ?? [];

function splitTerm(text: string, filters: ReadonlyArray<Filter>) {
  const negated = text.startsWith("-");
  const colon = text.indexOf(":");

  if (colon === -1) {
    return null;
  }

  const key = text.slice(negated ? 1 : 0, colon).toLocaleLowerCase();
  const filter = filters.find((item) => item.key === key);

  return (
    filter && {
      filter,
      negated,
      value: text.slice(colon + 1),
    }
  );
}

const startsExclusion = (text: string, filters: ReadonlyArray<Filter>): boolean =>
  text.startsWith("-") && filters.some(({ key }) => key.startsWith(normalize(text.slice(1))));

const splitValues = (value: string): ReadonlyArray<string> =>
  value.match(/(?:[^,"]|"[^"]*(?:"|$))+/g) ?? [];

export function parseQuery(query: string, filters: ReadonlyArray<Filter>): ParsedQuery {
  const words: Array<string> = [];
  const terms: Array<Term> = [];

  for (const text of tokensOf(query)) {
    const term = splitTerm(text, filters);

    if (!term && normalize(text) && !startsExclusion(text, filters)) {
      words.push(normalize(text));
    }

    if (term) {
      const values = splitValues(term.value)
        .map((item) => normalize(item))
        .filter(Boolean);

      if (values.length > 0) {
        terms.push({
          filter: term.filter,
          negated: term.negated,
          values,
        });
      }
    }
  }

  return {
    words,
    terms,
  };
}

function matchesNumber(value: string, actual: number): boolean {
  const range = /^(\d+)\.\.(\d+)$/.exec(value);

  if (range) {
    return actual >= Number(range[1]) && actual <= Number(range[2]);
  }

  const comparison = /^(>=|<=|>|<)?(\d+)$/.exec(value);

  if (!comparison) {
    return true;
  }

  const limit = Number(comparison[2]);

  switch (comparison[1]) {
    case ">":
      return actual > limit;
    case "<":
      return actual < limit;
    case ">=":
      return actual >= limit;
    case "<=":
      return actual <= limit;
    case undefined:
    default:
      return actual === limit;
  }
}

function matchesOption(value: string, { options }: Filter, actual: ReadonlyArray<string>): boolean {
  const known = actual.map((item) => normalize(item));

  return options.some((option) => normalize(option.value) === value)
    ? known.includes(value)
    : known.some((item) => item.startsWith(value));
}

function matchesTerm({ filter, values, negated }: Term, actual: ReadonlyArray<string> | number) {
  const matches = values.some((value) =>
    typeof actual === "number"
      ? matchesNumber(value, actual)
      : matchesOption(value, filter, actual),
  );

  return matches !== negated;
}

export function matchesQuery({ words, terms }: ParsedQuery, item: Searchable): boolean {
  const text = item.text.join("\n").toLocaleLowerCase();

  return (
    words.every((word) => text.includes(word)) &&
    terms.every((term) => {
      const actual = item.values[term.filter.key];

      return actual === undefined || matchesTerm(term, actual);
    })
  );
}

export function allowedValues(
  { terms }: ParsedQuery,
  filter: Filter,
): ReadonlyArray<string> | undefined {
  const own = terms.filter((term) => term.filter.key === filter.key);

  if (own.length === 0) {
    return undefined;
  }

  return filter.options
    .map(({ value }) => value)
    .filter((value) => own.every((term) => matchesTerm(term, [value])));
}

export function selectedValue(
  query: string,
  filter: Filter,
  filters: ReadonlyArray<Filter>,
): string | undefined {
  const own = parseQuery(query, filters).terms.filter((term) => term.filter.key === filter.key);
  const [term] = own;

  if (!term || own.length > 1 || term.negated || term.values.length > 1) {
    return undefined;
  }

  return filter.options.find(({ value }) => normalize(value) === term.values[0])?.value;
}

export function withFilter(
  query: string,
  filter: Filter,
  value: string | undefined,
  filters: ReadonlyArray<Filter>,
): string {
  const others = tokensOf(query).filter(
    (text) => splitTerm(text, filters)?.filter.key !== filter.key,
  );

  return [...others, ...(value === undefined ? [] : [`${filter.key}:${quote(value)}`])].join(" ");
}

export function suggestTerms(
  query: string,
  filters: ReadonlyArray<Filter>,
): ReadonlyArray<Suggestion> {
  const lastToken = tokensOf(query).at(-1) ?? "";
  const last = query.endsWith(lastToken) ? lastToken : "";

  if (last === "") {
    return [];
  }

  const before = query.slice(0, query.length - last.length);

  const suggest = (term: string, label: string, open = false): Suggestion => ({
    query: `${before}${term}${open ? "" : " "}`,
    term,
    label,
  });

  const term = splitTerm(last, filters);

  if (term) {
    return suggestValues(last, term, suggest);
  }

  const minus = last.startsWith("-") ? "-" : "";
  const typed = normalize(last.slice(minus.length));

  if (typed === "") {
    return [];
  }

  return suggestFilters(filters, typed, minus, suggest);
}

type Suggest = (term: string, label: string, open?: boolean) => Suggestion;

function suggestValues(
  last: string,
  { filter, value: typedValues }: { filter: Filter; value: string },
  suggest: Suggest,
): ReadonlyArray<Suggestion> {
  const parts = splitValues(typedValues);
  const typed = typedValues.endsWith(",") ? "" : normalize(parts.at(-1) ?? "");
  const start = last.slice(0, last.length - (typed === "" ? 0 : (parts.at(-1) ?? "").length));

  if (filter.options.some(({ value }) => normalize(value) === typed)) {
    return [];
  }

  return filter.options
    .filter(({ value }) => normalize(value).startsWith(typed))
    .slice(0, maxSuggestions)
    .map(({ value, label }) => suggest(`${start}${quote(value)}`, label));
}

function suggestFilters(
  filters: ReadonlyArray<Filter>,
  typed: string,
  minus: string,
  suggest: Suggest,
): ReadonlyArray<Suggestion> {
  const keys = filters
    .filter(({ key, label }) => key.startsWith(typed) || normalize(label).startsWith(typed))
    .map(({ key, label }) => suggest(`${minus}${key}:`, label, true));

  const values =
    typed.length < 2
      ? []
      : filters.flatMap(({ key, options }) =>
          options
            .filter(
              ({ value, label }) =>
                normalize(value).startsWith(typed) || normalize(label).startsWith(typed),
            )
            .map(({ value, label }) => suggest(`${minus}${key}:${quote(value)}`, label)),
        );

  return [...keys, ...values].slice(0, maxSuggestions);
}
