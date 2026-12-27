import { formatMoney } from "@/lib/money";

/** cost = null يعني ما في تكلفة، فمنكتب السبب (none) بلا عمود. */
type Row = { id: string; name: string; cost: number | null; none: string };

export function CostBars({ title, currency, rows }: { title: string; currency: string; rows: Row[] }) {
  const highest = Math.max(...rows.map((row) => row.cost ?? 0));
  return (
    <section>
      <h2>{title}</h2>
      <ul className="bars">
        {rows.map(({ id, name, cost, none }) => (
          <li key={id}>
            <span>{name}</span>
            <strong>{cost === null ? none : formatMoney(cost, currency)}</strong>
            <div className="bar" aria-hidden="true">
              {cost !== null && <div style={{ width: `${(cost / highest) * 100}%` }} />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
