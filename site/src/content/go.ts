export type GoLink = { channel: string; slug: string; target: string };

export const goLinks: GoLink[] = [];

export function resolveGo(channel: string, slug: string): GoLink | undefined {
  return goLinks.find((link) => link.channel === channel && link.slug === slug);
}
