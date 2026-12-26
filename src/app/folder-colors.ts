import { useMemo, useSyncExternalStore } from "react";
import { folderColors, paintFolders, type FolderColor } from "@/domain/vault/folder-colors";
import { useVault } from "@/app/vault/store";

const changed = "grafito:folder-colors";
const temporary = new Map<string, string | null>();

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

function read(key: string): string | null {
  if (temporary.has(key)) return temporary.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Per account and browser, just like a view preference. No shared document is changed. */
export function useFolderColors() {
  const owner = useVault((state) => state.owner);
  const key = owner ? `grafito.desktop.colors.${owner}` : "";
  const raw = useSyncExternalStore(
    subscribe,
    () => (key ? read(key) : null),
    () => null,
  );
  const colors = useMemo(() => folderColors(raw), [raw]);
  const paint = (ids: string[], color: FolderColor) => {
    if (!key || useVault.getState().owner !== owner) return;
    const next = paintFolders(read(key), ids, color);
    try {
      if (next === null) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      temporary.delete(key);
    } catch {
      temporary.set(key, next);
    }
    window.dispatchEvent(new Event(changed));
  };
  return { colors, paint };
}
