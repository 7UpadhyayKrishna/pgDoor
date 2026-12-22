import { formatDeposit, formatInr } from "@/lib/format";
import { depositRefundText, monthlyCost } from "@/lib/monthly-cost";

export function CostBreakdown({
  rooms,
  maintenanceCharge,
  electricityNote,
  foodIncluded,
  foodCharge,
  oneTimeCharge,
  depositRefundDays,
  depositRefundTerms,
}: {
  rooms: { label: string; rent: number; deposit: number | null }[];
  maintenanceCharge: number | null;
  electricityNote: string | null;
  foodIncluded: boolean;
  foodCharge: number | null;
  oneTimeCharge: number | null;
  depositRefundDays: number | null;
  depositRefundTerms: string | null;
}) {
  if (!rooms.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Full cost</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Estimated monthly cost includes rent, maintenance and fixed electricity. Optional food is listed separately.
      </p>
      <ul className="mt-3 space-y-3">
        {rooms.map((room) => {
          const cost = monthlyCost({
            rent: room.rent,
            maintenanceCharge,
            electricityNote,
            foodIncluded,
            foodCharge,
            deposit: room.deposit,
            oneTimeCharge,
          });
          return (
            <li key={room.label} className="rounded-[18px] bg-white p-4 text-sm shadow-card">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink">{room.label}</p>
                <p className="font-bold text-ink">
                  {cost.electricityVaries ? "From " : ""}
                  {formatInr(cost.total)}
                  <span className="text-xs font-medium text-muted-foreground">/month</span>
                </p>
              </div>
              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Rent</dt>
                  <dd>{formatInr(cost.rent)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Maintenance</dt>
                  <dd>{cost.maintenance ? formatInr(cost.maintenance) : "None"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Electricity</dt>
                  <dd className="text-right">{cost.electricityLabel}</dd>
                </div>
                {cost.food ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Optional food, extra</dt>
                    <dd>{formatInr(cost.food)}/month</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Security deposit</dt>
                  <dd>{formatDeposit(room.deposit)}</dd>
                </div>
                {oneTimeCharge ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">One-time move-in charge</dt>
                    <dd>{formatInr(oneTimeCharge)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold">
                  <dt>Cash needed at move-in</dt>
                  <dd>{cost.moveInCash == null ? "Ask owner about deposit" : formatInr(cost.moveInCash)}</dd>
                </div>
              </dl>
              {cost.electricityVaries ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Electricity billed as per meter is extra and depends on usage.
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 rounded-xl bg-canvas p-3 text-sm">
        <p className="font-medium text-ink">Deposit refund</p>
        <p className="mt-1 text-ink/80">{depositRefundText(depositRefundDays, depositRefundTerms)}</p>
      </div>
    </section>
  );
}
