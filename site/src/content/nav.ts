import type { NavLink } from "../domain/nav";
import { moreMenus } from "./nav-more";
import { primaryMenus } from "./nav-primary";

export type { MegaMenuData, NavColumn, NavLink } from "../domain/nav";

export const menus = [...primaryMenus, ...moreMenus];

export const headerLinks: NavLink[] = [
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
];
