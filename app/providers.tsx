"use client";
import { RaceProvider } from "../src/race/RaceContext";

export default function Providers({ children }: { children: React.ReactNode }) {
  return <RaceProvider>{children}</RaceProvider>;
}
