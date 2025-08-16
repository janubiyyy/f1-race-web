"use client";
import React, { useEffect } from "react";
import { useRace } from "../../src/race/useRace";
import { TRACK_LENGTH_M } from "../../src/race/utils";

export default function RacePage() {
  const { status, standings, loadDrivers, startRace, resetRace } = useRace();

  useEffect(() => {
    loadDrivers();
  }, []);

  return (
    <div style={{ padding: 16, fontFamily: "system-ui" }}>
      <nav
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 16,
          borderBottom: "1px solid #eee",
          paddingBottom: 8,
        }}
      >
        <a href="/race">Race</a>
        <a href="/results">Results</a>
        <a href="/dragdrop">Drag & Drop</a>
      </nav>

      <h2>F1 Race — Track {TRACK_LENGTH_M} m</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={startRace} disabled={status === "running"}>
          Start Race
        </button>
        <button onClick={resetRace}>Reset</button>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ textAlign: "left" }}>Driver</th>
            <th>Speed (km/h)</th>
            <th>Distance (m)</th>
            <th>Progress</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s) => (
            <tr key={s.driverNumber} style={{ borderTop: "1px solid #eee" }}>
              <td>
                #{s.driverNumber} — {s.name} {s.pit ? "(PIT)" : ""}
              </td>
              <td style={{ textAlign: "center" }}>{s.speedKmh}</td>
              <td style={{ textAlign: "center" }}>{s.distanceM}</td>
              <td>
                <div
                  style={{ background: "#f1f1f1", height: 10, borderRadius: 6 }}
                >
                  <div
                    style={{
                      width: `${s.progress}%`,
                      height: "100%",
                      background: "#4a8",
                      borderRadius: 6,
                    }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p>
        Status: <b>{status.toUpperCase()}</b>
      </p>
    </div>
  );
}
