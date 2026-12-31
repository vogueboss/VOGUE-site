import { useCallback, useMemo, useState } from "react";
import { getCatalog } from "../data/catalog.js";
import { usePlayer } from "../context/PlayerContext.jsx";
import { encodeMediaPath, formatTime, padIndex } from "../utils/media.js";
import { useDuration } from "../hooks/useDurations.js";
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
      <span className="music-card__title">
        <span className="music-card__name">{release.title}</span>
        <span className="music-card__year">{release.year}</span>
      </span>
    </a>
  );
}

function MusicSection({ title, releases, href }) {
  const [selectedYear, setSelectedYear] = useState("ALL");
  const years = useMemo(
    () => [...new Set(releases.map((release) => release.year))].sort((a, b) => b - a),
    [releases],
  );
  const filtered =
    selectedYear === "ALL" ? releases : releases.filter((release) => release.year === selectedYear);
  const showAllHref = selectedYear === "ALL" ? href : `${href}?year=${selectedYear}`;

  return (
    <section className="music-section">
      <div className="music-section__head">
        <h2 className="music-section__title">{title}</h2>
      </div>
      <div className="music-section__controls">
        <div className="music-filters" role="group" aria-label={`${title} year filter`}>
          {["ALL", ...years].map((option) => (
            <button
              key={option}
              type="button"
              className={`music-filter${selectedYear === option ? " is-active" : ""}`}
              aria-pressed={selectedYear === option}
              onClick={() => setSelectedYear(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <a className="music-section__show-all" href={showAllHref}>
          SHOW ALL
        </a>
      </div>
      <div className="music-grid">
        {filtered.slice(0, HOME_LIMIT).map((release) => (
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

// Album page track row: number, title and duration in one clickable row.
// Duration comes from the shared durations store; an unknown duration shows
// an empty value instead of a 0:00 placeholder.
function AlbumTrackRow({ track, index, active, onSelect }) {
  const duration = useDuration(track.src);
  const durationLabel = Number.isFinite(duration) && duration > 0 ? formatTime(duration) : "";
  const label = `${active ? "Pause" : "Play"}: ${track.title}`;

  return (
    <li className="album-page__item">
      <button
        type="button"
        className={`album-page__track${active ? " is-current" : ""}`}
        onClick={() => onSelect(track, active)}
        aria-label={label}
      >
        <span className="album-page__num">{padIndex(index)}</span>
        <span className="album-page__name">{track.title}</span>
        <span className="album-page__dur">{durationLabel}</span>
      </button>
    </li>
  );
}

function AlbumReleaseView({ release }) {
  const { currentTrack, playTrack, toggle } = usePlayer();
  const onSelect = (track, active) => {
    if (active) toggle();
    else playTrack(track.id);
  };

  return (
    <section className="album-page">
      <div className="album-page__media">
        <img
          className="album-page__cover"
          src={release.cover}
          alt={release.title}
          draggable="false"
        />
      </div>
      <div className="album-page__info">
        <h1 className="album-page__title">{release.title}</h1>
        <div className="album-page__meta">
          <span>ALBUM · {release.year} · {release.tracks.length} TRACKS</span>
        </div>
        <ol className="album-page__tracks">
          {release.tracks.map((track, index) => (
            <AlbumTrackRow
              key={`${track.id}:${index}`}
              track={track}
              index={index + 1}
              active={currentTrack?.id === track.id}
              onSelect={onSelect}
            />
          ))}
        </ol>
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

  if (release.kind === "album") {
    return <AlbumReleaseView release={release} />;
  }

  return (
    <section className="music-release">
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
    const visibleAlbums = route.year ? albums.filter((release) => release.year === route.year) : albums;
    return (
      <div className="music-root page-enter" key="music-albums">
        <BackLink onBack={() => navigate("/music")} />
        <MusicListing title="Albums" releases={visibleAlbums} />
      </div>
    );
  }

  if (type === "music-singles") {
    const visibleSingles = route.year ? singles.filter((release) => release.year === route.year) : singles;
    return (
      <div className="music-root page-enter" key="music-singles">
        <BackLink onBack={() => navigate("/music")} />
        <MusicListing title="Singles" releases={visibleSingles} />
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
