export interface LeadPayload {
  kind: string;
  email: string;
  message: string;
  page?: string;
}

export type LeadSubmitResult =
  | { ok: true; id?: string }
  | { ok: false; reason: "invalid" | "unavailable" };

export interface LeadSubmitPort {
  submit(endpoint: string, payload: LeadPayload): Promise<LeadSubmitResult>;
}
