import { Check, Circle } from "lucide-react";
import { CHECK_LABEL, CHECK_TYPES } from "@/modules/verification/levels";

type Check = {
  type: string;
  status: string;
  checkedAt: Date | null;
};

function formatDate(date: Date) {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function VerificationDetails({ checks }: { checks: Check[] }) {
  const byType = new Map(checks.map((check) => [check.type, check]));
  const passed = CHECK_TYPES.filter((type) => byType.get(type)?.status === "PASSED");

  return (
    <section className="mt-6 rounded-[18px] bg-white p-4 shadow-card">
      <h2 className="text-lg font-semibold">What pgDoor has checked</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {passed.length
          ? `${passed.length} of ${CHECK_TYPES.length} checks passed.`
          : "Our team reviews every listing before it goes live. In-person checks are still pending for this PG."}
      </p>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {CHECK_TYPES.map((type) => {
          const check = byType.get(type);
          const ok = check?.status === "PASSED";
          return (
            <li key={type} className="flex items-start gap-2 rounded-xl bg-canvas px-3 py-2">
              {ok ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span>
                <span className={ok ? "font-medium text-ink" : "text-muted-foreground"}>
                  {CHECK_LABEL[type].title}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {ok
                    ? check?.checkedAt
                      ? `Passed on ${formatDate(check.checkedAt)}`
                      : "Passed"
                    : check?.status === "FAILED"
                      ? "Did not pass"
                      : check?.status === "NOT_APPLICABLE"
                        ? "Not applicable"
                        : "Not checked yet"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PaymentSafetyNote() {
  return (
    <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
      pgDoor and genuine owners do not ask for a visiting fee or token payment before a visit. If someone asks
      you to pay before seeing the PG, don&apos;t pay, and report the listing.
    </p>
  );
}
