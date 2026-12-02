export interface PageCopyCode {
  lang: string;
  snippet: string;
}

export interface PageCopySection {
  heading: string;
  body: string;
  bullets?: readonly string[];
  code?: PageCopyCode;
}

export interface PageCopy {
  path: string;
  lead: string;
  sections: readonly PageCopySection[];
}
