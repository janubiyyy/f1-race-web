"use client";
import styles from "@/styles/globals.module.css"; // <— module

export default function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={styles.pbOuter}>
      <div className={styles.pbInner} style={{ width: `${v}%` }} />
    </div>
  );
}
