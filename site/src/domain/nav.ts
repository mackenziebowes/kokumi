export type NavLink = {
  href: string;
  label?: string;
  note?: string;
  feature?: string;
};

export type NavColumn = { heading: string; links: NavLink[] };

export type MegaMenuData = {
  id: string;
  label: string;
  columns: NavColumn[];
  featured: { title: string; href: string; note: string };
  bottom?: NavLink[];
};
