import { useMemo, useSyncExternalStore } from "react";
import fallback from "./data/Fallback.png";

const API = "https://bibliotheca-api.onrender.com/api/v1/saints?limit=100";

const withPicture = (saint) => ({
  ...saint,
  picture: saint.cover_image?.thumbnail_url ?? fallback,
});

async function getPage(cursor) {
  const response = await fetch(cursor ? `${API}&cursor=${cursor}` : API).catch(
    () => null,
  );
  if (!response?.ok) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return getPage(cursor);
  }
  return response.json();
}

const firstPage = getPage();

export const firstSaints = firstPage.then((page) =>
  page.saints.map(withPicture),
);

let saints = (JSON.parse(localStorage.getItem("saints")) ?? []).map(
  withPicture,
);
const listeners = new Set();

async function loadAll() {
  const fresh = [];
  let cursor;
  do {
    const page = await (cursor ? getPage(cursor) : firstPage);
    fresh.push(...page.saints);
    cursor = page.next_cursor;
    if (fresh.length > saints.length || !cursor) {
      saints = fresh.map(withPicture);
      listeners.forEach((listener) => listener());
      localStorage.setItem("saints", JSON.stringify(fresh));
    }
  } while (cursor);
}

loadAll();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSaints = () => useSyncExternalStore(subscribe, () => saints);

const plain = (text) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function useSearch(query) {
  const saints = useSaints();
  return useMemo(
    () => saints.filter((saint) => plain(saint.name).includes(plain(query))),
    [saints, query],
  );
}
