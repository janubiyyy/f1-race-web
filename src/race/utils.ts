export type Driver = {
  driver_number: number;
  full_name: string;
};

export type LiveDriver = Driver & {
  speedKmh: number;
  distanceM: number;
  finishedAtSec?: number; // waktu tempuh selesai (detik)
  isInPit: boolean;
  pitRemainingSec: number;
};

export const TRACK_LENGTH_M = 5000;

export const kmhToMps = (kmh: number) => (kmh * 1000) / 3600;

export const formatTime = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export const pickRandom = <T>(arr: T[], n: number): T[] => {
  const copy = [...arr];
  const res: T[] = [];
  const count = Math.min(n, copy.length);
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    res.push(copy.splice(idx, 1)[0]);
  }
  return res;
};
