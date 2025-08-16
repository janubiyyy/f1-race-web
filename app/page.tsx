"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Button from "./components/Button";
import ProgressBar from "./components/ProgressBar";
import styles from "@/styles/globals.module.css"; // <— module
import { useRace } from "../src/race/useRace"; // <— pakai alias @
import { TRACK_LENGTH_M } from "../src/race/utils";

export default function RacePage() {
  const router = useRouter();
  const { standings, status, loadDrivers, startRace, resetRace } = useRace();

  useEffect(() => {
    void loadDrivers();
  }, [loadDrivers]);
  useEffect(() => {
    if (status === "finished") router.push("/results");
  }, [status, router]);

  return (
    <div>
      <div className={styles.title}>
        F1 Race — Track {TRACK_LENGTH_M.toLocaleString()} m
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <Button onClick={startRace} disabled={status === "running"}>
          Start Race
        </Button>
        <Button onClick={resetRace} variant="ghost">
          Reset
        </Button>
        <Button onClick={() => router.push("/results")} variant="ghost">
          Lihat Hasil
        </Button>
      </div>

      <div className={styles.grid}>
        {standings.map((it) => (
          <div key={it.driverNumber} className={styles.card}>
            <div style={{ fontWeight: 800 }}>
              #{it.driverNumber} — {it.name} {it.pit ? "• PIT" : ""}
            </div>
            <div className={styles.row}>
              <span className={styles.subtle}>Speed</span>
              <span style={{ fontWeight: 700 }}>{it.speedKmh} km/h</span>
            </div>
            <div className={styles.row}>
              <span className={styles.subtle}>Distance</span>
              <span style={{ fontWeight: 700 }}>{it.distanceM} m</span>
            </div>
            <ProgressBar value={it.progress} />
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center", color: "#64748B", marginTop: 8 }}>
        Status: {status.toUpperCase()}
      </div>
    </div>
  );
}
