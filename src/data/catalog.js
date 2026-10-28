import discography from "./discography.json";

export const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];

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
      queue.push(...album.tracks);
    }
    queue.push(...year.singles);
  }
  return queue;
}

export function getCovers() {
  return discography.covers;
}
