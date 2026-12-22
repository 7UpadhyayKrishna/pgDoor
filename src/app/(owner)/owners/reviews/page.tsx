import { prisma } from "@/lib/prisma";
import { requireOwnerPage } from "@/lib/session";
import { ReviewReply } from "@/components/owner/review-reply";

export const dynamic = "force-dynamic";

export default async function OwnerReviewsPage() {
  const user = await requireOwnerPage("/owners/reviews");
  if (!user.ownerProfileId) return <p>Complete owner registration first.</p>;
  const reviews = await prisma.review.findMany({
    where: { property: { ownerId: user.ownerProfileId } },
    include: {
      property: { select: { name: true } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Reviews</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        You can reply publicly. Reviews cannot be edited or deleted by owners.
      </p>
      {reviews.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No reviews yet.</p> : null}
      <ul className="mt-6 space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-[18px] bg-white p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{review.property.name}</p>
            <p className="font-semibold">
              {review.user.name ?? "pgDoor user"} · {review.overall.toFixed(1)}/5 ·{" "}
              {review.verifiedStay ? "Stayed here" : review.visitedOnly ? "Visited" : "Unverified"}
            </p>
            {review.comment ? <p className="mt-2 whitespace-pre-line text-sm">{review.comment}</p> : null}
            {review.depositReturned != null ? (
              <p className="mt-1 text-sm text-muted-foreground">
                Deposit returned as agreed: {review.depositReturned ? "Yes" : "No"}
              </p>
            ) : null}
            <ReviewReply reviewId={review.id} reply={review.ownerReply} />
          </li>
        ))}
      </ul>
    </div>
  );
}
