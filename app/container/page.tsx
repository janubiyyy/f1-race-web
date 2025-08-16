"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "@/styles/globals.module.css";

type Box = { id: string; label: string; color: string };
type Placed = { id: string; x: number; y: number };

const ITEMS: Box[] = [
  { id: "i1", label: "Barang 1", color: "#FCA5A5" },
  { id: "i2", label: "Barang 2", color: "#86EFAC" },
  { id: "i3", label: "Barang 3", color: "#93C5FD" },
  { id: "i4", label: "Barang 4", color: "#FCD34D" },
  { id: "i5", label: "Barang 5", color: "#A5B4FC" },
];

const ITEM = { W: 80, H: 80 } as const;
const KEY = "web_container_layout_v1";

type DragState = null | {
  id: string;
  // apakah sumbernya sudah berada di container (true) atau masih dari rak (false)
  fromContainer: boolean;
  // offset pointer terhadap kiri/atas box agar tidak “melompat”
  offsetX: number;
  offsetY: number;
  // elemen ghost kalau dari rak
  ghost?: HTMLDivElement | null;
};

export default function ContainerPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [containerW, setContainerW] = useState<number>(0);
  const drag = useRef<DragState>(null);

  // ukuran label container
  useEffect(() => {
    const measure = () => {
      if (containerRef.current)
        setContainerW(Math.round(containerRef.current.clientWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // load/simpan
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setPlaced(JSON.parse(raw) as Placed[]);
    } catch {}
  }, []);
  const save = (next: Placed[]) => {
    setPlaced(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  // util
  const clampToContainer = (x: number, y: number) => {
    const el = containerRef.current!;
    const rect = el.getBoundingClientRect();
    const clampedX = Math.min(Math.max(x, 0), rect.width - ITEM.W);
    const clampedY = Math.min(Math.max(y, 0), rect.height - ITEM.H);
    return { x: clampedX, y: clampedY };
  };
  const isInside = (pageX: number, pageY: number) => {
    const el = containerRef.current!;
    const rect = el.getBoundingClientRect();
    return (
      pageX >= rect.left &&
      pageY >= rect.top &&
      pageX + ITEM.W <= rect.right &&
      pageY + ITEM.H <= rect.bottom
    );
  };
  const hasOverlap = (id: string, x: number, y: number) =>
    placed
      .filter((p) => p.id !== id)
      .some((p) => {
        const a = { l: x, t: y, r: x + ITEM.W, b: y + ITEM.H };
        const b = { l: p.x, t: p.y, r: p.x + ITEM.W, b: p.y + ITEM.H };
        return !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
      });

  // ==== DRAG & DROP ====
  const startDragFromShelf = (
    e: React.PointerEvent<HTMLDivElement>,
    id: string,
    color: string,
    label: string
  ) => {
    if (!containerRef.current) return;
    const contRect = containerRef.current.getBoundingClientRect();

    // pointer offset: gunakan tengah box agar intuitif
    const offsetX = ITEM.W / 2;
    const offsetY = ITEM.H / 2;

    // buat GHOST absolut di dalam container (preview)
    const ghost = document.createElement("div");
    ghost.className = styles.dropItem;
    ghost.style.background = color;
    ghost.textContent = label;
    ghost.style.left = "0px";
    ghost.style.top = "0px";
    containerRef.current.appendChild(ghost);

    // pos awal ghost
    const relX = e.clientX - contRect.left - offsetX;
    const relY = e.clientY - contRect.top - offsetY;
    const { x, y } = clampToContainer(relX, relY);
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;

    // simpan state
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id, fromContainer: false, offsetX, offsetY, ghost };
  };

  const startDragFromContainer = (
    e: React.PointerEvent<HTMLDivElement>,
    id: string,
    startX: number,
    startY: number
  ) => {
    if (!containerRef.current) return;
    const contRect = containerRef.current.getBoundingClientRect();
    const offsetX = e.clientX - (contRect.left + startX);
    const offsetY = e.clientY - (contRect.top + startY);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id, fromContainer: true, offsetX, offsetY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !containerRef.current) return;
    const contRect = containerRef.current.getBoundingClientRect();

    // posisi relatif terhadap container
    const relX = e.clientX - contRect.left - drag.current.offsetX;
    const relY = e.clientY - contRect.top - drag.current.offsetY;
    const { x, y } = clampToContainer(relX, relY);

    if (drag.current.fromContainer) {
      // geser elemen aktual di container
      const el = document.getElementById(`placed-${drag.current.id}`);
      if (el) {
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
      }
    } else {
      // geser ghost
      if (drag.current.ghost) {
        drag.current.ghost.style.left = `${x}px`;
        drag.current.ghost.style.top = `${y}px`;
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !containerRef.current) return;
    const contRect = containerRef.current.getBoundingClientRect();

    // posisi final relatif container
    // ambil dari style elemen yang sedang digeser (ghost / placed)
    let finalX = 0;
    let finalY = 0;

    if (drag.current.fromContainer) {
      const el = document.getElementById(`placed-${drag.current.id}`)!;
      finalX = parseFloat(el.style.left || "0");
      finalY = parseFloat(el.style.top || "0");
    } else if (drag.current.ghost) {
      finalX = parseFloat(drag.current.ghost.style.left || "0");
      finalY = parseFloat(drag.current.ghost.style.top || "0");
    }

    const pageX = contRect.left + finalX;
    const pageY = contRect.top + finalY;

    // validasi drop
    if (
      !isInside(pageX, pageY) ||
      hasOverlap(drag.current.id, finalX, finalY)
    ) {
      // batal: jika dari container → kembalikan ke posisi sebelumnya (state placed tetap)
      // jika dari rak → hapus ghost & tidak menambah state
      if (drag.current.ghost && drag.current.ghost.parentElement) {
        drag.current.ghost.parentElement.removeChild(drag.current.ghost);
      }
    } else {
      // sukses: simpan posisi baru
      const next = placed
        .filter((p) => p.id !== drag.current!.id)
        .concat({
          id: drag.current.id,
          x: finalX,
          y: finalY,
        });
      save(next);

      // jika dari rak → lepas ghost (nanti akan dirender sebagai placed absolut)
      if (drag.current.ghost && drag.current.ghost.parentElement) {
        drag.current.ghost.parentElement.removeChild(drag.current.ghost);
      }
    }

    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    drag.current = null;
  };

  const remaining = useMemo(
    () => ITEMS.filter((it) => !placed.some((p) => p.id === it.id)),
    [placed]
  );

  return (
    <div>
      <div className={styles.title}>Drag & Drop — Mobil Kontainer</div>

      <div
        className={styles.stage}
        style={{ width: "100%", maxWidth: 900, marginInline: "auto" }}
      >
        {/* AREA CONTAINER */}
        <div
          ref={containerRef}
          className={styles.containerBox}
          style={{ width: "100%", height: 300, position: "relative" }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <div className={styles.hint}>{containerW}×300px</div>

          {/* Item yang sudah di-drop */}
          {placed.map((p) => {
            const meta = ITEMS.find((it) => it.id === p.id)!;
            return (
              <div
                key={p.id}
                id={`placed-${p.id}`}
                className={styles.dropItem}
                style={{ left: p.x, top: p.y, background: meta.color }}
                onPointerDown={(e) => startDragFromContainer(e, p.id, p.x, p.y)}
              >
                {meta.label}
              </div>
            );
          })}
        </div>

        {/* RAK (scrollable, center) */}
        <div
          className={styles.shelf}
          style={{ marginTop: 10, alignItems: "center" }}
        >
          {remaining.map((it) => (
            <div
              key={it.id}
              className={styles.item}
              style={{ background: it.color }}
              onPointerDown={(e) =>
                startDragFromShelf(e, it.id, it.color, it.label)
              }
            >
              {it.label}
            </div>
          ))}
        </div>
      </div>

      <p style={{ fontWeight: 700, marginTop: 8 }}>Barang</p>
      <p className={styles.subtle} style={{ marginTop: -6 }}>
        Tarik kotak warna dari rak ke dalam area putus-putus.
      </p>

      <button
        className={`${styles.btn} ${styles.btnPrimary}`}
        style={{ marginTop: 8 }}
        onClick={() => save([])}
      >
        RESET LAYOUT
      </button>
    </div>
  );
}
