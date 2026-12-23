import discography from "./discography.json";
import { encodeMediaPath } from "../utils/media.js";

export const YEARS = [2021, 2022, 2023, 2024, 2025, 2026, 2027];

export function getCatalog() {
  return discography;
}

export function getYearEntry(year) {
  return discography.years.find((entry) => entry.year === year) ?? null;
}

export function flattenQueue(catalog = discography) {
  const queue = [];
  for (const year of catalog.years) {
    for (const album of year.albums) {
      queue.push(
        ...album.tracks.map((track) => ({
          ...track,
          cover: album.cover ? encodeMediaPath(album.cover) : track.cover,
        })),
      );
    }
    queue.push(...year.singles.map((track) => ({ ...track, cover: track.cover ?? "/covers/av1.webp" })));
  }
  return queue;
}

export function getCovers() {
  return discography.covers;
}
