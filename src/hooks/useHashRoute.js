import { useEffect, useState } from "react";
import { YEARS } from "../data/catalog.js";

const SECTIONS = ["music", "merch", "tour", "cart"];

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Routes:
//   #/                       home
//   #/<year>                 year page
//   #/music                  MUSIC main page
//   #/music/albums[?year=YYYY]   all albums, optionally one year
//   #/music/singles[?year=YYYY]  all singles, optionally one year
//   #/music/album/<year>/<title>   one album
//   #/music/single/<id>            one single
//   #/merch, #/tour          section placeholder
function parseHash() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  const yearParam = new URLSearchParams(query).get("year");
  const yearFilter = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : null;
  const segments = path.split("/").filter(Boolean).map(safeDecode);
  const first = segments[0]?.toLowerCase();

  if (segments.length === 1 && /^\d{4}$/.test(first)) {
    const year = Number(first);
    if (YEARS.includes(year)) return { type: "year", year };
  }

  if (first === "music") {
    const parts = segments.slice(1);
    if (parts[0] === "albums") return { type: "music-albums", year: yearFilter };
    if (parts[0] === "singles") return { type: "music-singles", year: yearFilter };
    if (parts[0] === "album" && parts[1]) {
      return { type: "music-album", year: Number(parts[1]), title: parts.slice(2).join("/") };
    }
    if (parts[0] === "single" && parts[1]) {
      return { type: "music-single", id: parts.slice(1).join("/") };
    }
    return { type: "music" };
  }

  if (first === "merch") {
    const parts = segments.slice(1);
    if (parts[0] === "product" && parts[1]) {
      return { type: "merch-product", slug: parts.slice(1).join("/") };
    }
    if (parts[0]) {
      return { type: "merch-product", slug: parts.join("/") };
    }
    return { type: "merch" };
  }

  if (segments.length === 1 && SECTIONS.includes(first)) {
    return { type: first };
  }

  return { type: "home" };
}

// Tracks how many in-app hash steps led to the current history entry. Release
// pages use it to decide whether "BACK" can use browser history or must fall
// back to the MUSIC main page. The depth lives in history.state, so reloads
// keep it, and a direct URL open in a fresh tab starts at zero.
let currentDepth = 0;
let initialized = false;
let pendingPush = false;

function readStateDepth() {
  const state = window.history.state;
  return state && typeof state.vogueDepth === "number" ? state.vogueDepth : null;
}

function setStateDepth(depth) {
  currentDepth = depth;
  try {
    window.history.replaceState({ ...(window.history.state || {}), vogueDepth: depth }, "");
  } catch {
    // History state can be unavailable in some embedded contexts.
  }
}

function ensureInitialized() {
  if (initialized) return;
  initialized = true;
  const depth = readStateDepth();
  if (depth === null) {
    setStateDepth(0);
  } else {
    currentDepth = depth;
  }
}

export function navigate(path) {
  const next = path.startsWith("#") ? path : `#${path}`;
  if (window.location.hash === next) return;
  ensureInitialized();
  pendingPush = true;
  window.location.hash = next;
}

// Goes back to the previous history entry when the user came here from inside
// the site; otherwise opens the fallback path (MUSIC main page by default).
export function goBack(fallback = "/music") {
  ensureInitialized();
  if (currentDepth > 0) {
    window.history.back();
    return;
  }
  navigate(fallback);
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    ensureInitialized();
    const onChange = () => {
      const stateDepth = readStateDepth();
      if (pendingPush) {
        pendingPush = false;
        setStateDepth(currentDepth + 1);
      } else if (stateDepth === null) {
        setStateDepth(currentDepth + 1);
      } else {
        currentDepth = stateDepth;
      }
      setRoute(parseHash());
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
