import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Roommate matching",
  description: "Find potential roommates who commute to the same office, college or area on pgDoor.",
  alternates: { canonical: "/roommates" },
  robots: { index: false, follow: true },
};

export default function RoommatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
