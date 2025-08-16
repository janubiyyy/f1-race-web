"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/styles/globals.module.css"; // <— module

const tabs = [
  { href: "/", label: "F1 Race" },
  { href: "/results", label: "Results" },
  { href: "/container", label: "Container" },
];

export default function NavBar() {
  const pathname = usePathname();
  return (
    <nav className={styles.navbar}>
      <div className={styles.navbrand}>F1 Dashboard</div>
      <div className={styles.navlinks}>
        {tabs.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              className={active ? styles.navlinkActive : styles.navlink}
              href={t.href}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
