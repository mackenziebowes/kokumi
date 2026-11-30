export type GoalEvent =
  | "cta_click"
  | "deploy_click"
  | "demo_open"
  | "github_click"
  | "newsletter_submit"
  | "waitlist_submit"
  | "notify_submit"
  | "contact_submit";

export function eventAttrs(event: { name: GoalEvent; label?: string; feature?: string }): Record<string, string> {
  const attrs: Record<string, string> = { "data-kokumi-event": event.name };
  if (event.label) attrs["data-kokumi-label"] = event.label;
  if (event.feature) attrs["data-kokumi-feature"] = event.feature;
  return attrs;
}
