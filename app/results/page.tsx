"use client";
import Button from "../components/Button";
import styles from "@/styles/globals.module.css";
import { useRace, formatTime } from "@/race/useRace";

export default function ResultsPage() {
  const { drivers, status, replay } = useRace();

  // Ambil yang sudah finish + urut waktu tercepat
  const finished = drivers
    .filter((d) => typeof d.finishedAtSec === "number")
    .sort((a, b) => (a.finishedAtSec as number) - (b.finishedAtSec as number));

  return (
    <div>
      <div className={styles.title}>Results (by fastest)</div>

      {finished.length === 0 ? (
        <div className={styles.subtle}>
          Belum ada hasil. Jalankan balapan dulu.
        </div>
      ) : (
        <div className={styles.grid}>
          {finished.map((d, i) => (
            <div
              key={d.driver_number}
              className={styles.card}
              style={{ display: "flex", alignItems: "center", gap: 12 }}
            >
              <div style={{ width: 28, textAlign: "center", fontWeight: 800 }}>
                {i + 1}
              </div>
              <div style={{ flex: 1, fontWeight: 700 }}>
                #{d.driver_number} — {d.full_name}
              </div>
              <div
                style={{
                  width: 70,
                  textAlign: "right",
                  fontVariant: "tabular-nums" as const,
                }}
              >
                {formatTime(d.finishedAtSec)}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <Button onClick={replay} disabled={status !== "finished"}>
          Replay
        </Button>
      </div>
    </div>
  );
}
