import { useEffect, useState } from "react";
import { useDuration } from "../hooks/useDurations.js";
import { formatTime } from "../utils/media.js";

export type Track = { title: string; artist: string | null; src?: string; id?: string };
export type Album = { title: string; cover?: string; tracks: Track[] };
export type YearEntry = { year: number; albums: Album[]; singles: (Track & { cover?: string })[] };

type PlayState = { current: string | null; isPlaying: boolean; toggle: (id: string, t: Track) => void };

const pad = (n: number) => String(n).padStart(2, "0");

function albumMeta(album: Album, year: number) {
  const releaseType = ((album.tracks[0] as Track & { releaseType?: string })?.releaseType ?? "album").toUpperCase();
  return `${releaseType} · ${year} · ${album.tracks.length} TRACKS`;
}

function SafeImage({
  src,
  alt,
  className,
  style,
  fallback,
}: {
  src?: string;
  alt: string;
  className?: string;
  style?: Record<string, string | number>;
  fallback: string;
}) {
  const [imageSrc, setImageSrc] = useState(src || fallback);

  useEffect(() => {
    setImageSrc(src || fallback);
  }, [src, fallback]);

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      style={style}
      onError={() => setImageSrc(fallback)}
    />
  );
}

function Eq() {
  return (
    <span className="vc-eq" aria-hidden="true">
      {[0, 0.2, 0.4].map((d) => <span key={d} style={{ animationDelay: `${d}s` }} />)}
    </span>
  );
}

function Row({ id, idx, t, play, thumb, fallback }: { id: string; idx: number; t: Track & { cover?: string }; play: PlayState; thumb?: string; fallback: string }) {
  const currentId = t.id ?? id;
  const resolvedCurrent = play.current ?? null;
  const selected = resolvedCurrent === currentId;
  const showPause = selected && play.isPlaying;
  const duration = useDuration(t.src);

  return (
    <button
      type="button"
      onClick={() => play.toggle(currentId, t)}
      className={`vc-row ${selected ? "is-selected" : ""} ${showPause ? "is-playing" : ""}`}
    >
                  <span className={`vc-idx-wrap${showPause ? " is-playing" : ""}`}>
        <span className="vc-idx">{pad(idx)}</span>
        {showPause ? <Eq /> : null}
        {thumb ? null : (
          <span
            className="vc-row-play"
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              play.toggle(currentId, t);
            }}
          >
            {showPause ? <span className="vc-icon-pause" /> : <span className="vc-icon-play" />}
          </span>
        )}
      </span>
      {thumb ? (
        <span className="vc-thumb-wrap">
          <span
            className="vc-row-play"
            aria-hidden="true"
            onClick={(e) => {
              e.stopPropagation();
              play.toggle(currentId, t);
            }}
          >
            {showPause ? <span className="vc-icon-pause" /> : <span className="vc-icon-play" />}
          </span>
          <SafeImage src={thumb} alt="" className="vc-thumb" fallback={fallback} />
        </span>
      ) : null}
      <span className="vc-meta">
        <span className="vc-title">{t.title}</span>
        {t.artist ? <span className="vc-artist">{t.artist}</span> : null}
      </span>
      <span className="vc-duration">{duration ? formatTime(duration) : "–:––"}</span>
    </button>
  );
}

function CascadeCover({
  src,
  alt,
  fallback,
  compactLayout = false,
}: {
  src: string;
  alt: string;
  fallback: string;
  compactLayout?: boolean;
}) {
  const images = [2, 1, 0].map((i) => (
    <SafeImage
      key={i}
      src={src}
      alt={i === 0 ? alt : ""}
      className={`vc-cascade-img${i === 0 ? " vc-cascade-img--main" : ""}`}
      fallback={fallback}
      style={{ left: `${i * 23}%`, top: `${i * 14}%`, zIndex: 3 - i, ["--vc-d" as string]: `${i * 14}px` }}
    />
  ));

  return (
    <div className="vc-cascade">
      {compactLayout ? <div className="vc-cascade-frame">{images}</div> : images}
    </div>
  );
}

export function CascadeYear({
  entry,
  fallbackCover,
  onPlay,
  activeId,
  isPlaying = false,
}: {
  entry: YearEntry;
  fallbackCover: string;
  onPlay?: (t: Track | null) => void;
  activeId?: string | null;
  isPlaying?: boolean;
}) {
  const [current, setCurrent] = useState<string | null>(activeId ?? null);
  const hasAlbums = entry.albums.length > 0;

  useEffect(() => {
    if (activeId !== undefined) setCurrent(activeId ?? null);
  }, [activeId]);

  const play: PlayState = {
    current: activeId ?? current,
    isPlaying,
    toggle: (id, t) => {
      const next = (activeId ?? current) === id ? null : id;
      setCurrent(next);
      onPlay?.(next ? t : null);
    },
  };

  const singlesColumns = (() => {
    if (entry.singles.length === 0) return [];
    const splitIndex = Math.ceil(entry.singles.length / 2);
    return [entry.singles.slice(0, splitIndex), entry.singles.slice(splitIndex)];
  })();

  return (
    <div className="vc-root">
      {hasAlbums ? (
        <>
          <div className="vc-section-heading">
            <h2 className="vc-heading">ALBUMS</h2>
          </div>

          {entry.albums.map((a, ai) => (
            <article
              key={a.title}
              className={`vc-album vc-rise${entry.year === 2026 && a.title === "TRAUMATIZED" ? " vc-album--traumatized-2026" : ""}`}
              style={{ animationDelay: `${ai * 0.08}s` }}
            >
              <CascadeCover
                src={a.cover ?? fallbackCover}
                alt={a.title}
                fallback={fallbackCover}
                compactLayout={entry.year === 2026 && a.title === "TRAUMATIZED"}
              />
              <div>
                <h3 className="vc-h">{a.title}</h3>
                <p className="vc-kicker vc-album-meta">{albumMeta(a, entry.year)}</p>
                <div className="vc-list">
                  {a.tracks.map((t, i) => (
                    <Row
                      key={`${a.title}-${i}`}
                      id={`${a.title}-${i}`}
                      idx={i + 1}
                      t={t}
                      play={play}
                      fallback={fallbackCover}
                    />
                  ))}
                </div>
              </div>
            </article>
          ))}
        </>
      ) : null}

      {entry.singles.length > 0 && (
        <section className="vc-singles-wrap vc-rise">
          <div className="vc-section-heading vc-section-heading--singles">
            <h2 className="vc-heading">SINGLES</h2>
          </div>

          <div className="vc-singles-grid">
            {singlesColumns.map((column, columnIndex) => (
              <div key={`single-col-${columnIndex}`} className="vc-singles-list">
                {column.map((t, i) => (
                  <Row
                    key={`s-${columnIndex}-${i}`}
                    id={`s-${columnIndex}-${i}`}
                    idx={columnIndex * Math.ceil(entry.singles.length / 2) + i + 1}
                    t={t}
                    play={play}
                    thumb={t.cover ?? fallbackCover}
                    fallback={fallbackCover}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
