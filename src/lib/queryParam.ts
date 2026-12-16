import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function useQueryParam(name: string) {
  const searchParams = useSearchParams();
  const [value, setValue] = useState(() => searchParams.get(name) ?? "");

  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(globalThis.location.href);
      const trimmed = value.trim();

      if ((url.searchParams.get(name) ?? "") === trimmed) {
        return;
      }

      if (trimmed) {
        url.searchParams.set(name, trimmed);
      } else {
        url.searchParams.delete(name);
      }

      globalThis.history.replaceState(null, "", url);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [name, value]);

  return [value, setValue] as const;
}
