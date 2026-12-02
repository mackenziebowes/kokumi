import type { LeadPayload, LeadSubmitPort, LeadSubmitResult } from "../ports/lead-submit";

export function createFetchLead(fetchImpl?: typeof fetch): LeadSubmitPort {
  return {
    async submit(endpoint: string, payload: LeadPayload): Promise<LeadSubmitResult> {
      const doFetch = fetchImpl ?? globalThis.fetch;
      try {
        const res = await doFetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return { ok: false, reason: res.status === 400 ? "invalid" : "unavailable" };
        try {
          const data = (await res.json()) as { id?: unknown } | null;
          return typeof data?.id === "string" ? { ok: true, id: data.id } : { ok: true };
        } catch {
          return { ok: true };
        }
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    },
  };
}

export const fetchLead: LeadSubmitPort = createFetchLead();
