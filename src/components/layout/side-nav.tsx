"use client";

import { usePathname } from "next/navigation";
import { NavList } from "./nav-list";

export function SideNav({ orientation = "vertical" }: { orientation?: "vertical" | "horizontal" }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} orientation={orientation} />;
}
