export type FormField =
  | { name: string; label: string; type: "email" | "text" | "number" | "textarea" }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[] };

export type FormSpec = {
  event: "newsletter_submit" | "waitlist_submit" | "notify_submit" | "contact_submit";
  feature?: string;
  submit: string;
  note?: string;
  endpoint?: string;
  kind?: "contact";
  fields: FormField[];
};

const role = {
  name: "role",
  label: "Role",
  type: "select" as const,
  options: [
    { value: "writer", label: "Writer or indie builder" },
    { value: "publisher", label: "Publisher" },
    { value: "small-business", label: "Small business" },
    { value: "agency", label: "Agency or web builder" },
    { value: "developer", label: "Developer" },
  ],
};

export const newsletterForm: FormSpec = {
  event: "newsletter_submit",
  submit: "Subscribe",
  note: "Email only. Nothing is sent until a sender is connected.",
  fields: [{ name: "email", label: "Email", type: "email" }],
};

const forms: Record<string, FormSpec> = {
  "/contact": {
    event: "contact_submit",
    submit: "Send",
    endpoint: "/api/lead",
    kind: "contact",
    fields: [
      { name: "email", label: "Email", type: "email" },
      { name: "message", label: "Message", type: "textarea" },
    ],
  },
  "/waitlist": {
    event: "waitlist_submit",
    feature: "hosted",
    submit: "Join",
    fields: [
      { name: "email", label: "Email", type: "email" },
      { name: "sites", label: "How many sites", type: "number" },
      role,
    ],
  },
};

export function formFor(path: string): FormSpec | undefined {
  return forms[path];
}

export function notifyForm(feature: string): FormSpec {
  return {
    event: "notify_submit",
    feature,
    submit: "Get notified",
    fields: [{ name: "email", label: "Email", type: "email" }],
  };
}
