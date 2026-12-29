import { useCallback, useMemo, useState } from "react";
import { getCatalog } from "../data/catalog.js";
import { usePlayer } from "../context/PlayerContext.jsx";
import { encodeMediaPath } from "../utils/media.js";
import { goBack, navigate } from "../hooks/useHashRoute.js";
import "./music.css";

const FALLBACK_COVER = "/covers/av1.webp";
const HOME_LIMIT = 5;

function albumHref(year, title) {
  return `#/music/album/${year}/${encodeURIComponent(title)}`;
}

function singleHref(id) {
  return `#/music/single/${encodeURIComponent(id)}`;
}

// Build the release lists from the existing discography data. Years go from
// newest to oldest; inside a year the existing release order is kept.
function buildReleases(catalog) {
  const fallbackCover = catalog.covers?.artwork || FALLBACK_COVER;
  const years = [...catalog.years].sort((a, b) => b.year - a.year);
  const albums = [];
  const singles = [];

  for (const entry of years) {
    for (const album of entry.albums || []) {
      albums.push({
        key: `album:${entry.year}:${album.title}`,
        kind: "album",
        year: entry.year,
        title: album.title,
        cover: album.cover ? encodeMediaPath(album.cover) : fallbackCover,
        href: albumHref(entry.year, album.title),
        tracks: album.tracks || [],
      });
    }
    for (const single of entry.singles || []) {
      singles.push({
        key: `single:${single.id}`,
        kind: "single",
        year: entry.year,
        title: single.releaseTitle || single.displayName || single.title,
        cover: single.cover ? encodeMediaPath(single.cover) : fallbackCover,
        href: singleHref(single.id),
        tracks: [single],
      });
    }
  }

  return { albums, singles };
}

function findRelease({ albums, singles }, route) {
  if (route.type === "music-album") {
    const byYear = albums.find(
      (release) => release.title === route.title && (Number.isNaN(route.year) || release.year === route.year),
    );
    return byYear || albums.find((release) => release.title === route.title) || null;
  }
  if (route.type === "music-single") {
    return singles.find((release) => release.tracks[0]?.id === route.id) || null;
  }
  return null;
}

function ReleaseCard({ release }) {
  const [active, setActive] = useState(false);
  const { playTrack } = usePlayer();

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

  // A single card starts its track in the global player instead of opening
  // the single page. Album cards keep the normal link navigation.
  const handleClick = useCallback(
    (event) => {
      if (release.kind !== "single") return;
      event.preventDefault();
      const track = release.tracks[0];
      if (track) playTrack(track.id);
    },
    [playTrack, release],
  );

  return (
    <a
      className={`music-card${active ? " is-active" : ""}`}
      href={release.href}
      onClick={handleClick}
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
      <span className="music-card__title">{release.title}</span>
    </a>
  );
}

function MusicSection({ title, releases, href }) {
  return (
    <section className="music-section">
      <div className="music-section__head">
        <h2 className="music-section__title">{title}</h2>
        <a className="music-section__show-all" href={href}>
          SHOW ALL
        </a>
      </div>
      <div className="music-grid">
        {releases.slice(0, HOME_LIMIT).map((release) => (
          <ReleaseCard key={release.key} release={release} />
        ))}
      </div>
    </section>
  );
}

function MusicListing({ title, releases }) {
  return (
    <section className="music-listing">
      <h1 className="music-listing__title">{title}</h1>
      <div className="music-grid">
        {releases.map((release) => (
          <ReleaseCard key={release.key} release={release} />
        ))}
      </div>
    </section>
  );
}

function MusicReleaseView({ release }) {
  const { currentTrack, isPlaying, playTrack, toggle } = usePlayer();

  if (!release) {
    return (
      <section className="music-release music-release--empty">
        <p className="music-release__empty">Release not found.</p>
      </section>
    );
  }

  return (
    <section className={`music-release${release.kind === "album" ? " music-release--album" : ""}`}>
      <img
        className="music-release__cover"
        src={release.cover}
        alt={release.title}
        draggable="false"
      />
      <h1 className="music-release__title">{release.title}</h1>
      <ol className="music-release__tracks">
        {release.tracks.map((track, index) => {
          const active = currentTrack?.id === track.id;
          const playing = active && isPlaying;
          const label = `${playing ? "Pause" : "Play"}: ${track.title}`;
          return (
            <li className="music-release__item" key={`${track.id}:${index}`}>
              <button
                type="button"
                className={`music-release__track${active ? " is-current" : ""}${playing ? " is-playing" : ""}`}
                onClick={() => {
                  if (active) toggle();
                  else playTrack(track.id);
                }}
                aria-label={label}
              >
                <span>{track.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function BackLink({ onBack }) {
  const handleClick = (event) => {
    event.preventDefault();
    onBack();
  };

  return (
    <a className="music-back" href="#/music" onClick={handleClick}>
      BACK
    </a>
  );
}

export default function MusicPage({ route }) {
  const { albums, singles } = useMemo(() => buildReleases(getCatalog()), []);
  const type = route?.type || "music";

  if (type === "music-albums") {
    return (
      <div className="music-root page-enter" key="music-albums">
        <BackLink onBack={() => navigate("/music")} />
        <MusicListing title="Albums" releases={albums} />
      </div>
    );
  }

  if (type === "music-singles") {
    return (
      <div className="music-root page-enter" key="music-singles">
        <BackLink onBack={() => navigate("/music")} />
        <MusicListing title="Singles" releases={singles} />
      </div>
    );
  }

  if (type === "music-album" || type === "music-single") {
    const release = findRelease({ albums, singles }, route);
    return (
      <div className="music-root page-enter" key={`music-release-${route?.type || "release"}-${route?.title || route?.id || ""}`}>
        <BackLink onBack={() => goBack("/music")} />
        <MusicReleaseView release={release} />
      </div>
    );
  }

  return (
    <div className="music-root page-enter" key="music-home">
      <div className="music-home">
        <MusicSection title="Albums" releases={albums} href="#/music/albums" />
        <MusicSection title="Singles" releases={singles} href="#/music/singles" />
      </div>
    </div>
  );
}
