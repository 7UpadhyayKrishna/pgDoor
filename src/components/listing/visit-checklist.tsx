const ITEMS = [
  "Compare the room you are shown with the photos on this listing",
  "Ask for the final monthly cost, including electricity, maintenance and food",
  "Check water supply, power backup and Wi-Fi",
  "Check the food if meals are included",
  "Look at the bathroom and check cleanliness",
  "Confirm the gate closing time and visitor rules",
  "Ask when the deposit is refunded and what can be deducted",
  "Check the walk from the main road, especially if you will return after dark",
];

export function VisitChecklist() {
  return (
    <section className="mt-8 rounded-[18px] bg-white p-4 shadow-card">
      <h2 className="text-lg font-semibold">Checklist for your visit</h2>
      <p className="mt-1 text-sm text-muted-foreground">Use this when you see the PG in person.</p>
      <ul className="mt-3 space-y-2 text-sm">
        {ITEMS.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" aria-label={item} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
