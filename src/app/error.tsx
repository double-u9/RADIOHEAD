"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }, reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-8 text-center">
      <h2 className="text-2xl font-medium text-white">Something went wrong</h2>
      {process.env.NODE_ENV === "development" && (
        <pre className="max-w-full overflow-x-auto text-left text-xs text-red-400">{error.stack}</pre>
      )}
      <button
        onClick={reset}
        className="border border-white/20 px-6 py-3 text-[11px] tracking-[0.2em] uppercase text-white hover:bg-white hover:text-black transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
