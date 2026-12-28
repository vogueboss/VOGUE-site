import { useEffect, useState } from "react";
import { YEARS } from "../data/catalog.js";

const SECTIONS = ["music", "merch", "tour"];

function parseHash() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const match = raw.match(/^\/?(\d{4})\/?$/);
  if (match) {
    const year = Number(match[1]);
    if (YEARS.includes(year)) return { type: "year", year };
  }
  const sectionMatch = raw.match(/^\/?([a-z]+)\/?$/i);
  if (sectionMatch) {
    const section = sectionMatch[1].toLowerCase();
    if (SECTIONS.includes(section)) return { type: section };
  }
  return { type: "home" };
}

export function navigate(path) {
  const next = path.startsWith("#") ? path : `#${path}`;
  if (window.location.hash === next) return;
  window.location.hash = next;
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
