"use client";

import Dexie, { type Table } from "dexie";
import materialsSeed from "@/lib/data/materials_seed.json";
import emfSeed from "@/lib/data/emf_series.json";
import { fromSeed, type Material } from "@/lib/science/selection/material";
import { fromEmfSeed, type Electrode } from "@/lib/science/corrosion/emf";

export interface StoredMaterial extends Material {
  id?: number;
}

export interface StoredElectrode extends Omit<Electrode, "custom"> {
  id?: number;
  custom?: boolean;
}

export interface HistoryEntry {
  id?: number;
  module: "phase" | "selection" | "corrosion";
  title: string;
  url: string;
  summary: string;
  createdAt: string;
}

export interface MetaEntry {
  key: string;
  value: string;
}

class MateisDB extends Dexie {
  materials!: Table<StoredMaterial, number>;
  electrodes!: Table<StoredElectrode, number>;
  history!: Table<HistoryEntry, number>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super("mateis");
    this.version(1).stores({
      materials: "++id, &name",
      electrodes: "++id, &[name+series]",
      history: "++id, createdAt, module",
      meta: "key",
    });
  }
}

let dbInstance: MateisDB | null = null;
let fallbackMode = false;

export function isStorageFallback(): boolean {
  return fallbackMode;
}

export function getDb(): MateisDB | null {
  if (typeof window === "undefined") return null;
  if (fallbackMode) return null;
  try {
    if (!dbInstance) dbInstance = new MateisDB();
    return dbInstance;
  } catch {
    fallbackMode = true;
    return null;
  }
}

export async function ensureSeeded(): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    const flag = await db.meta.get("seeded");
    if (flag?.value === "1") return;

    await db.transaction("rw", db.materials, db.electrodes, db.meta, async () => {
      const matCount = await db.materials.count();
      if (matCount === 0) {
        const mats = fromSeed(materialsSeed as never);
        await db.materials.bulkAdd(mats.map((m) => ({ ...m })));
      }
      const elCount = await db.electrodes.count();
      if (elCount === 0) {
        const els = fromEmfSeed(emfSeed as never);
        await db.electrodes.bulkAdd(els.map((e) => ({ ...e, custom: false })));
      }
      await db.meta.put({ key: "seeded", value: "1" });
    });
  } catch {
    fallbackMode = true;
  }
}

export async function loadMaterials(): Promise<StoredMaterial[]> {
  const db = getDb();
  if (!db) return fromSeed(materialsSeed as never);
  try {
    await ensureSeeded();
    return await db.materials.toArray();
  } catch {
    fallbackMode = true;
    return fromSeed(materialsSeed as never);
  }
}

export async function loadElectrodes(): Promise<StoredElectrode[]> {
  const db = getDb();
  if (!db) return fromEmfSeed(emfSeed as never);
  try {
    await ensureSeeded();
    return await db.electrodes.toArray();
  } catch {
    fallbackMode = true;
    return fromEmfSeed(emfSeed as never);
  }
}

export async function resetMaterialsAndElectrodes(): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.transaction("rw", db.materials, db.electrodes, db.meta, async () => {
    await db.materials.clear();
    await db.electrodes.clear();
    const mats = fromSeed(materialsSeed as never);
    await db.materials.bulkAdd(mats.map((m) => ({ ...m })));
    const els = fromEmfSeed(emfSeed as never);
    await db.electrodes.bulkAdd(els.map((e) => ({ ...e, custom: false })));
    await db.meta.put({ key: "seeded", value: "1" });
  });
}

export async function saveHistoryEntry(entry: Omit<HistoryEntry, "id" | "createdAt">): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await ensureSeeded();
    await db.history.add({
      ...entry,
      createdAt: new Date().toISOString(),
    });
  } catch {
    fallbackMode = true;
  }
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  const db = getDb();
  if (!db) return [];
  try {
    return await db.history.orderBy("createdAt").reverse().toArray();
  } catch {
    fallbackMode = true;
    return [];
  }
}
