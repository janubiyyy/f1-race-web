"use client";
import styles from "@/styles/globals.module.css"; // <— module

export default function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  disabled?: boolean;
}) {
  return (
    <button
      className={`${styles.btn} ${
        variant === "primary" ? styles.btnPrimary : styles.btnGhost
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
