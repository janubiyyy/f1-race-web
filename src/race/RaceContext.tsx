"use client";
import React, {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import { LiveDriver, TRACK_LENGTH_M, kmhToMps, pickRandom } from "./utils";

/** ==== API types ==== */
type ApiDriver = { driver_number: number; full_name: string };
type ApiCarData = { speed?: number };

/** Type guard tanpa `any` */
function isApiDriver(x: unknown): x is ApiDriver {
  if (typeof x !== "object" || x === null) return false;
  if (!("driver_number" in x) || !("full_name" in x)) return false;
  const dn = (x as { driver_number?: unknown }).driver_number;
  const fn = (x as { full_name?: unknown }).full_name;
  return typeof dn === "number" && typeof fn === "string";
}

type RaceState = {
  drivers: LiveDriver[];
  status: "idle" | "running" | "finished" | "replay";
  elapsedSec: number;
  history: Record<string, number[]>; // key stringified driver_number
};

type RaceContextType = RaceState & {
  loadDrivers: () => Promise<void>;
  startRace: () => void;
  resetRace: () => void;
  replay: () => void;
};

const RaceContext = createContext<RaceContextType | null>(null);

// Handle interval yang kompatibel DOM/Node
type IntervalHandle = ReturnType<typeof setInterval>;

export const RaceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [drivers, setDrivers] = useState<LiveDriver[]>([]);
  const [status, setStatus] = useState<RaceState["status"]>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [history, setHistory] = useState<RaceState["history"]>({});

  // interval refs
  const pollRef = useRef<IntervalHandle | null>(null);
  const tickRef = useRef<IntervalHandle | null>(null);
  const replayRef = useRef<IntervalHandle | null>(null);

  // refs untuk hindari stale closure
  const driversRef = useRef<LiveDriver[]>([]);
  const secRef = useRef(0);
  useEffect(() => {
    driversRef.current = drivers;
  }, [drivers]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
      if (replayRef.current) clearInterval(replayRef.current);
    };
  }, []);

  /** Ambil 3 driver random dari OpenF1 */
  const loadDrivers = useCallback(async () => {
    const res = await fetch(
      "https://api.openf1.org/v1/drivers?session_key=latest"
    );
    const raw: unknown = await res.json();
    const arr = Array.isArray(raw) ? raw : [];

    const candidates = arr.filter(isApiDriver);
    const base = pickRandom(
      candidates.map((d) => ({
        driver_number: Number(d.driver_number),
        full_name: String(d.full_name),
      })),
      3
    );

    const enriched: LiveDriver[] = base.map((d) => ({
      ...d,
      speedKmh: 0,
      distanceM: 0,
      isInPit: false,
      pitRemainingSec: 0,
    }));

    // reset interval & waktu
    if (pollRef.current) clearInterval(pollRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    if (replayRef.current) clearInterval(replayRef.current);

    secRef.current = 0;
    setDrivers(enriched);
    setElapsedSec(0);
    setStatus("idle");
    setHistory({});
  }, []);

  /** Ambil speed km/h terakhir; fallback 150–350 */
  const fetchSpeed = useCallback(
    async (driver_number: number): Promise<number> => {
      try {
        const url = `https://api.openf1.org/v1/car_data?session_key=latest&driver_number=${driver_number}`;
        const res = await fetch(url);
        const raw: unknown = await res.json();
        const arr: ApiCarData[] = Array.isArray(raw)
          ? (raw as ApiCarData[])
          : [];
        const last = arr.length ? arr[arr.length - 1] : undefined;
        const sp = last?.speed;
        if (typeof sp === "number" && !Number.isNaN(sp)) return sp;
      } catch {
        /* ignore & fallback */
      }
      return Math.floor(150 + Math.random() * 200);
    },
    []
  );

  const doPitLogicEvery10s = useCallback((sec: number, list: LiveDriver[]) => {
    if (sec === 0 || sec % 10 !== 0) return list;
    return list.map((d) => {
      if (d.finishedAtSec !== undefined) return d;
      if (!d.isInPit && Math.random() < 0.1) {
        const pause = 3 + Math.floor(Math.random() * 3); // 3–5s
        return { ...d, isInPit: true, pitRemainingSec: pause, speedKmh: 0 };
      }
      return d;
    });
  }, []);

  /** Poll speed sekali (tanpa async di setState) */
  const pollSpeedsOnce = useCallback(async () => {
    const snapshot = driversRef.current;
    const entries = await Promise.all(
      snapshot.map(async (d) => {
        if (d.finishedAtSec !== undefined || d.isInPit)
          return [d.driver_number, 0] as const;
        const sp = await fetchSpeed(d.driver_number);
        return [d.driver_number, sp] as const;
      })
    );
    const speedMap = new Map<number, number>(entries);

    setDrivers((prev) =>
      prev.map((d) => {
        if (d.finishedAtSec !== undefined) return { ...d, speedKmh: 0 };
        if (d.isInPit) return { ...d, speedKmh: 0 };
        const sp = speedMap.get(d.driver_number) ?? d.speedKmh;
        return { ...d, speedKmh: sp };
      })
    );
  }, [fetchSpeed]);

  /** Mulai race */
  const startRace = useCallback(() => {
    if (!drivers.length) return;

    setStatus("running");
    secRef.current = 0;
    setElapsedSec(0);
    setHistory(() => {
      const init: Record<string, number[]> = {};
      drivers.forEach((d) => (init[String(d.driver_number)] = [0]));
      return init;
    });

    // polling speed tiap detik
    pollRef.current = setInterval(() => {
      void pollSpeedsOnce();
    }, 1000);

    // tick simulasi tiap detik
    tickRef.current = setInterval(() => {
      secRef.current += 1;
      const sec = secRef.current;
      setElapsedSec(sec);

      setDrivers((prev) => {
        let list = doPitLogicEvery10s(sec, prev);

        list = list.map((d) => {
          if (d.finishedAtSec !== undefined) return d;

          if (d.isInPit) {
            const remain = d.pitRemainingSec - 1;
            if (remain <= 0)
              return { ...d, isInPit: false, pitRemainingSec: 0, speedKmh: 0 };
            return { ...d, pitRemainingSec: remain, speedKmh: 0 };
          }

          const dist = d.distanceM + kmhToMps(d.speedKmh) * 1; // per detik
          if (dist >= TRACK_LENGTH_M) {
            return {
              ...d,
              distanceM: TRACK_LENGTH_M,
              finishedAtSec: sec,
              speedKmh: 0,
            };
          }
          return { ...d, distanceM: dist };
        });

        // history (pakai key string)
        setHistory((h) => {
          const next: Record<string, number[]> = { ...h };
          list.forEach((d) => {
            const key = String(d.driver_number);
            const arr = next[key] ?? [];
            arr.push(d.distanceM);
            next[key] = arr;
          });
          return next;
        });

        const allDone = list.every((d) => d.finishedAtSec !== undefined);
        if (allDone) {
          if (pollRef.current) clearInterval(pollRef.current);
          if (tickRef.current) clearInterval(tickRef.current);
          setStatus("finished");
        }

        return list;
      });
    }, 1000);
  }, [drivers, doPitLogicEvery10s, pollSpeedsOnce]);

  /** Reset */
  const resetRace = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    if (replayRef.current) clearInterval(replayRef.current);

    secRef.current = 0;
    setDrivers((prev) =>
      prev.map((d) => ({
        ...d,
        speedKmh: 0,
        distanceM: 0,
        finishedAtSec: undefined,
        isInPit: false,
        pitRemainingSec: 0,
      }))
    );
    setElapsedSec(0);
    setStatus("idle");
    setHistory({});
  }, []);

  /** Replay */
  const replay = useCallback(() => {
    if (status !== "finished" || !Object.keys(history).length) return;
    if (replayRef.current) clearInterval(replayRef.current);
    setStatus("replay");

    const maxLen = Math.max(...Object.values(history).map((arr) => arr.length));
    let idx = 0;

    replayRef.current = setInterval(() => {
      idx += 1;
      setDrivers((prev) =>
        prev.map((d) => {
          const key = String(d.driver_number);
          const track = history[key];
          const dist = track?.[Math.min(idx, (track?.length ?? 1) - 1)];
          return {
            ...d,
            distanceM: typeof dist === "number" ? dist : d.distanceM,
            speedKmh: 0,
          };
        })
      );
      if (idx >= maxLen - 1) {
        if (replayRef.current) clearInterval(replayRef.current);
        setStatus("finished");
      }
    }, 200);
  }, [history, status]);

  const value = useMemo(
    () => ({
      drivers,
      status,
      elapsedSec,
      history,
      loadDrivers,
      startRace,
      resetRace,
      replay,
    }),
    [
      drivers,
      status,
      elapsedSec,
      history,
      loadDrivers,
      startRace,
      resetRace,
      replay,
    ]
  );

  return <RaceContext.Provider value={value}>{children}</RaceContext.Provider>;
};

export const useRaceContext = () => {
  const ctx = useContext(RaceContext);
  if (!ctx) throw new Error("useRaceContext must be used within RaceProvider");
  return ctx;
};
