const oneWeekMs = 7 * 24 * 60 * 60 * 1000;

export function isRecentLinkRequest(request: {
  status: "pending" | "approved" | "rejected";
  requestedAt?: string;
  reviewedAt?: string;
}) {
  if (request.status !== "pending" && request.status !== "rejected") return false;
  const timestamp = request.status === "rejected"
    ? request.reviewedAt ?? request.requestedAt
    : request.requestedAt;
  if (!timestamp) return true;
  const age = Date.now() - new Date(timestamp).getTime();
  return Number.isNaN(age) || age <= oneWeekMs;
}
