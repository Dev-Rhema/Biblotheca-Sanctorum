import { useMemo, useSyncExternalStore } from "react";
import fallback from "./data/Fallback.png";

const API = "https://bibliotheca-api.onrender.com/api/v1/saints";

const withPicture = (saint) => ({
  ...saint,
  picture: saint.cover_image?.thumbnail_url ?? fallback,
});

async function get(url) {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return get(url);
  }
  return response.json();
}

const getPage = (cursor) =>
  get(`${API}?limit=100${cursor ? `&cursor=${cursor}` : ""}`);

const details = {};
export const getSaint = (id) =>
  (details[id] ??= get(`${API}/${id}`).then(withPicture));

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
