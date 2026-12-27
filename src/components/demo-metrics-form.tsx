"use client";

import { useFormStatus } from "react-dom";
import { loadDemoMetrics } from "@/lib/metrics/actions";

function SubmitButton({ label, secondary }: { label: string; secondary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={secondary ? "button secondary" : "button"} disabled={pending}>
      {pending ? "لحظة..." : label}
    </button>
  );
}

export function DemoMetricsForm(props: { label: string; secondary?: boolean }) {
  return (
    <form action={loadDemoMetrics}>
      <SubmitButton {...props} />
    </form>
  );
}
