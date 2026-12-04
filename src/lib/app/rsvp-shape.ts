// Pure: turn a join/leave/decide result into what the user sees (unit-tested).

export type JoinError = "not_found" | "own_activity" | "closed" | "declined" | "full" | "not_joined" | "not_host" | "not_pending" | "error";
export interface RsvpResult {
  ok: boolean;
  status?: "going" | "requested" | "cancelled" | "declined";
  error?: JoinError;
}

export type RsvpKind = "join" | "leave" | "approve" | "decline";

export function resultMessage(kind: RsvpKind, r: RsvpResult, ctx: { hostFirst?: string; day?: string; person?: string } = {}): string {
  if (r.ok) {
    if (kind === "join" && r.status === "going") return `You’re in! See you ${ctx.day ?? "there"}.`;
    if (kind === "join" && r.status === "requested") return `Request sent. ${ctx.hostFirst ?? "The host"} will review it.`;
    if (kind === "leave") return "Done — your spot is released.";
    if (kind === "approve") return `${ctx.person ?? "They"} ${ctx.person ? "is" : "are"} in. We’ll let them know.`;
    if (kind === "decline") return `Request declined. ${ctx.person ?? "They"} won’t be notified why.`;
  }
  switch (r.error) {
    case "full":
      return kind === "approve" ? "There’s no room left to approve this request." : "Sorry — that last spot was just taken.";
    case "closed":
      return "This activity has already started or was cancelled.";
    case "declined":
      return "The host can’t take you for this one. Try another group!";
    case "own_activity":
      return "You’re the host of this activity.";
    case "not_joined":
      return "You weren’t signed up for this one.";
    case "not_host":
      return "Only the host can do that.";
    case "not_pending":
      return "That request was already handled.";
    case "not_found":
      return "This activity no longer exists.";
    default:
      return "Something went wrong. Please try again.";
  }
}
