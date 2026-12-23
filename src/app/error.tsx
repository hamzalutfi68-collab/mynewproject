"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="center-page stack">
      <h1>صار في مشكلة من عنا</h1>
      <p>جرّب مرة تانية بعد شوي.</p>
      <button className="button" onClick={() => retry()}>
        جرّب مرة تانية
      </button>
    </main>
  );
}
