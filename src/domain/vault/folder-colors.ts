/** Only palette names are stored. Never take a CSS value from browser storage. */
export const FOLDER_COLORS = [
  { name: "Predeterminado", tint: "fill-amber-400/90 text-amber-500" },
  { name: "Azul", tint: "fill-blue-400 text-blue-600" },
  { name: "Verde", tint: "fill-emerald-400 text-emerald-600" },
  { name: "Verde azulado", tint: "fill-teal-400 text-teal-600" },
  { name: "Violeta", tint: "fill-violet-400 text-violet-600" },
  { name: "Rosa", tint: "fill-pink-400 text-pink-600" },
  { name: "Rojo", tint: "fill-red-400 text-red-600" },
  { name: "Naranja", tint: "fill-orange-400 text-orange-600" },
  { name: "Gris", tint: "fill-slate-400 text-slate-600" },
] as const;

export type FolderColor = (typeof FOLDER_COLORS)[number];

export function folderColors(raw: string | null): Map<string, FolderColor> {
  const result = new Map<string, FolderColor>();
  if (!raw) return result;
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) {
      for (const [id, name] of Object.entries(data)) {
        const color = FOLDER_COLORS.find((item) => item.name === name);
        if (id && color && color !== FOLDER_COLORS[0]) result.set(id, color);
      }
    }
  } catch {
    // A damaged preference leaves the original yellow folders.
  }
  return result;
}

export function paintFolders(raw: string | null, ids: string[], color: FolderColor): string | null {
  const next = folderColors(raw);
  for (const id of ids) {
    if (color.name === FOLDER_COLORS[0].name) next.delete(id);
    else next.set(id, color);
  }
  if (!next.size) return null;
  return JSON.stringify(Object.fromEntries([...next].map(([id, item]) => [id, item.name])));
}
