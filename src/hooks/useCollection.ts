"use client";

import { useEffect, useState } from "react";

/** A list from one of the archive routes. */
export function useCollection<T>(url: string) {
  const [result, setResult] = useState<{ url: string; items: T[]; failed: boolean } | null>(null);

  useEffect(() => {
    let stale = false;
    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        return response.json();
      })
      .then((items: T[]) => !stale && setResult({ url, items, failed: false }))
      .catch((error) => {
        console.error(error);
        if (!stale) setResult({ url, items: [], failed: true });
      });
    return () => {
      stale = true;
    };
  }, [url]);

  const ready = result?.url === url ? result : null;
  return { items: ready?.items ?? [], loading: !ready, failed: !!ready?.failed };
}
