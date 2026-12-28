import { useCallback, useMemo, useState } from "react";
import { getCatalog } from "../data/catalog.js";
import { encodeMediaPath } from "../utils/media.js";
import "./music.css";

const FALLBACK_COVER = "/covers/av1.webp";

// Build the release gallery from the existing discography data: albums and
// singles keep their links to tracks; years go from newest to oldest.
function buildYearSections(catalog) {
  const singleCover = catalog.covers?.artwork || FALLBACK_COVER;

  return [...catalog.years]
    .filter((entry) => entry.albums.length > 0 || entry.singles.length > 0)
    .sort((a, b) => b.year - a.year)
    .map((entry) => ({
      year: entry.year,
      releases: [
        ...entry.albums.map((album) => ({
          key: `album:${entry.year}:${album.title}`,
          kind: "album",
          title: album.title,
          cover: album.cover ? encodeMediaPath(album.cover) : singleCover,
          tracks: album.tracks.map((track) => track.title),
        })),
        ...entry.singles.map((single) => ({
          key: `single:${single.id}`,
          kind: "single",
          title: single.releaseTitle || single.displayName || single.title,
          cover: single.cover ? encodeMediaPath(single.cover) : singleCover,
          tracks: [single.title],
        })),
      ],
    }));
}

function ReleaseCard({ release }) {
  const [active, setActive] = useState(false);

  // Hover follows the mouse pointer only and has no timers: active while the
  // pointer is over the card, inactive as soon as it leaves. Touch input is
  // ignored so it never leaves a stuck overlay.
  const handlePointerEnter = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(true);
  }, []);

  const handlePointerLeave = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(false);
  }, []);

  return (
    <article
      className={`music-card${active ? " is-active" : ""}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <img
        className="music-card__cover"
        src={release.cover}
        alt=""
        loading="lazy"
        draggable="false"
      />
      <span className="music-card__shade" aria-hidden="true" />
      <div className="music-card__info">
        <h3 className="music-card__title">{release.title}</h3>
        <ul className="music-card__tracks">
          {release.tracks.map((track, index) => (
            <li className="music-card__track" key={`${track}:${index}`}>
              {track}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export default function MusicPage() {
  const sections = useMemo(() => buildYearSections(getCatalog()), []);

  return (
    <section className="music-page" aria-label="MUSIC">
      {sections.map((section) => (
        <section className="music-year" key={section.year}>
          <h2 className="music-year__title">{section.year}</h2>
          <div className="music-year__grid">
            {section.releases.map((release) => (
              <ReleaseCard key={release.key} release={release} />
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
