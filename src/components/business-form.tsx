"use client";

import { useActionState } from "react";
import { saveBusiness, type BusinessState } from "@/lib/business/actions";
import { SALES_CHANNELS, channelInfo } from "@/lib/business/schema";

export function BusinessForm({ initial }: { initial: BusinessState }) {
  const [state, submit, pending] = useActionState(saveBusiness, initial);

  return (
    <form action={submit} className="stack">
      <label className="field">
        اسم البزنس
        <input name="name" required maxLength={80} autoComplete="organization" defaultValue={state.name} />
      </label>
      <fieldset className="channels">
        <legend>اختار اللي بينطبق عليك. إذا بتبيع بالطريقتين، اختار التنتين.</legend>
        {SALES_CHANNELS.map((channel) => (
          <label key={channel} className="channel">
            <input type="checkbox" name="channels" value={channel} defaultChecked={state.channels?.includes(channel)} />
            <strong>{channelInfo[channel].title}</strong>
            <span>{channelInfo[channel].summary}</span>
            <span className="hint">{channelInfo[channel].detail}</span>
          </label>
        ))}
      </fieldset>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <div>
        <button className="button" disabled={pending}>
          {pending ? "لحظة..." : "كمّل"}
        </button>
      </div>
    </form>
  );
}
