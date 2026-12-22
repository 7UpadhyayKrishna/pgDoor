import Link from "next/link";
import { Button } from "@/components/ui/button";
import { isPrelaunch } from "@/lib/launch";

export default function NotFound() {
  const prelaunch = isPrelaunch();
  return (
    <div className="container-pg py-24 text-center">
      <h1 className="text-3xl font-bold text-ink">This page isn&apos;t here.</h1>
      <p className="mt-2 text-muted-foreground">
        The page you&apos;re looking for may have moved or is no longer available.
      </p>
      <Button asChild className="mt-6">
        <Link href={prelaunch ? "/" : "/pgs"}>{prelaunch ? "Back to home" : "Explore nearby PGs"}</Link>
      </Button>
    </div>
  );
}
