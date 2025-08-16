"use client";
import { useMemo } from "react";
import { useRaceContext } from "./RaceContext";
import { TRACK_LENGTH_M } from "./utils";

export const formatTime = (sec?: number) => {
  if (typeof sec !== "number") return "--:--";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export function useRace() {
  const ctx = useRaceContext();

  const standings = useMemo(() => {
    return ctx.drivers
      .map((d) => {
        const progress = Math.min(
          100,
          Math.round((d.distanceM / TRACK_LENGTH_M) * 100)
        );
        return {
          driverNumber: d.driver_number,
          name: d.full_name,
          speedKmh: Math.round(d.speedKmh),
          distanceM: Math.round(d.distanceM),
          done: d.finishedAtSec !== undefined,
          time: formatTime(d.finishedAtSec),
          progress,
          pit: d.isInPit,
        };
      })
      .sort((a, b) => b.distanceM - a.distanceM);
  }, [ctx.drivers]);

  return { ...ctx, standings };
}
