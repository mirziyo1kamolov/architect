// Deterministic geometry for rectangular rooms. Units: meters. Origin top-left of plot.

export type RectRoom = {
  id: string;
  name: string;
  floor: number;
  x: number;
  y: number;
  width: number;
  length: number;
  target_area?: number | null | undefined;
};

export type Warning = {
  code: "invalid_dimension" | "overlap" | "out_of_bounds" | "area_mismatch" | "no_boundary";
  roomIds: string[];
  message: string;
};

const EPS = 1e-6;

/** Round to 2 decimals (centimeter-level for meters, 0.01 m²). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function roomArea(r: Pick<RectRoom, "width" | "length">): number {
  if (!(r.width > 0) || !(r.length > 0)) return 0;
  return round2(r.width * r.length);
}

/** Shoelace formula for polygons (for future non-rectangular rooms). */
export function polygonArea(points: Array<[number, number]>): number {
  if (points.length < 3) return 0;
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i]!;
    const [x2, y2] = points[(i + 1) % points.length]!;
    s += x1 * y2 - x2 * y1;
  }
  return round2(Math.abs(s) / 2);
}

export function overlapArea(a: RectRoom, b: RectRoom): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.length, b.y + b.length) - Math.max(a.y, b.y);
  return w > EPS && h > EPS ? round2(w * h) : 0;
}

export type Boundary = { width: number; length: number } | null;

export function validateLayout(rooms: RectRoom[], boundary: Boundary): Warning[] {
  const out: Warning[] = [];
  for (const r of rooms) {
    if (!(r.width > 0) || !(r.length > 0)) {
      out.push({ code: "invalid_dimension", roomIds: [r.id], message: `"${r.name}": eni va bo'yi 0 dan katta bo'lishi kerak.` });
    }
    if (r.target_area && r.target_area > 0 && roomArea(r) > 0) {
      const diff = Math.abs(roomArea(r) - r.target_area) / r.target_area;
      if (diff > 0.15) {
        out.push({
          code: "area_mismatch",
          roomIds: [r.id],
          message: `"${r.name}": maydon ${fmt(roomArea(r))} m², rejalashtirilgan ${fmt(r.target_area)} m² (farq ${Math.round(diff * 100)}%).`,
        });
      }
    }
  }
  if (boundary && boundary.width > 0 && boundary.length > 0) {
    for (const r of rooms) {
      if (r.x < -EPS || r.y < -EPS || r.x + r.width > boundary.width + EPS || r.y + r.length > boundary.length + EPS) {
        out.push({ code: "out_of_bounds", roomIds: [r.id], message: `"${r.name}" uchastka chegarasidan chiqib ketgan.` });
      }
    }
  } else {
    out.push({ code: "no_boundary", roomIds: [], message: "Uchastka o'lchamlari kiritilmagan — chegara tekshiruvi bajarilmadi." });
  }
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i]!, b = rooms[j]!;
      if (a.floor !== b.floor) continue;
      const ov = overlapArea(a, b);
      if (ov > 0) {
        out.push({ code: "overlap", roomIds: [a.id, b.id], message: `"${a.name}" va "${b.name}" ustma-ust tushgan (${fmt(ov)} m²).` });
      }
    }
  }
  return out;
}

export type Summary = {
  roomCount: number;
  netArea: number; // sum of room areas
  perFloor: Record<number, number>;
  footprint: number; // bounding box area of floor 1 rooms
  plotArea: number | null;
};

export function summarize(rooms: RectRoom[], boundary: Boundary): Summary {
  const perFloor: Record<number, number> = {};
  let net = 0;
  for (const r of rooms) {
    const a = roomArea(r);
    net += a;
    perFloor[r.floor] = round2((perFloor[r.floor] ?? 0) + a);
  }
  const f1 = rooms.filter((r) => r.floor === 1 && r.width > 0 && r.length > 0);
  let footprint = 0;
  if (f1.length) {
    const minX = Math.min(...f1.map((r) => r.x));
    const minY = Math.min(...f1.map((r) => r.y));
    const maxX = Math.max(...f1.map((r) => r.x + r.width));
    const maxY = Math.max(...f1.map((r) => r.y + r.length));
    footprint = round2((maxX - minX) * (maxY - minY));
  }
  return {
    roomCount: rooms.length,
    netArea: round2(net),
    perFloor,
    footprint,
    plotArea: boundary && boundary.width > 0 && boundary.length > 0 ? round2(boundary.width * boundary.length) : null,
  };
}

/** Simple shelf packing: places rooms left-to-right in rows inside maxWidth, with no overlaps. */
export function autoLayout<T extends { width: number; length: number }>(rooms: T[], maxWidth: number): Array<T & { x: number; y: number }> {
  let x = 0, y = 0, rowH = 0;
  return rooms.map((r) => {
    if (x > 0 && x + r.width > maxWidth + EPS) {
      x = 0;
      y = round2(y + rowH);
      rowH = 0;
    }
    const placed = { ...r, x: round2(x), y: round2(y) };
    x += r.width;
    rowH = Math.max(rowH, r.length);
    return placed;
  });
}

export function snap(v: number, step = 0.1): number {
  return round2(Math.round(v / step) * step);
}

export function fmt(n: number): string {
  return new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 2 }).format(n);
}
