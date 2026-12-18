import { useMemo } from "react";
import { getCovers, getYearEntry } from "../data/catalog.js";
import { usePlayer } from "../context/PlayerContext.jsx";
import { encodeMediaPath } from "../utils/media.js";
import { CascadeYear } from "./CascadeYear.tsx";
import "./cascade.css";

function buildYearEntry(sourceYearEntry) {
  if (!sourceYearEntry) return null;

  const folderCover = (basePath) => (basePath ? `${basePath}/cover.jpg` : undefined);

  return {
    year: sourceYearEntry.year,
    albums: (sourceYearEntry.albums ?? []).map((album) => ({
      title: album.title,
      // encodeMediaPath, а не encodeURIComponent: название альбома может
      // содержать "&", "," и т.п., которые decodeURI() в dev-сервере не
      // декодирует — иначе обложка не находилась бы (тот же дефект, что у
      // URL треков).
      cover: album.cover
        ? encodeMediaPath(album.cover)
        : folderCover(`/music/${sourceYearEntry.year}/albums/${encodeMediaPath(album.title)}`),
      tracks: (album.tracks ?? []).map((track) => ({
        title: track.title,
        artist: track.artist ?? null,
        src: track.src,
        id: track.id,
      })),
    })),
    singles: (sourceYearEntry.singles ?? []).map((track) => ({
      title: track.title,
      artist: track.artist ?? null,
      src: track.src,
      cover: folderCover(`/music/${sourceYearEntry.year}/singles`),
      id: track.id,
    })),
  };
}

export default function YearPage({ year }) {
  const entry = getYearEntry(year);
  const actualEntry = useMemo(() => buildYearEntry(entry), [entry]);
  const covers = getCovers();
  const fallbackCover = covers.artwork || "/covers/av2.png";
  const { currentTrack, isPlaying, playTrack, toggle } = usePlayer();

  const onPlay = (track) => {
    if (!track) {
      if (currentTrack) toggle();
      return;
    }
    if (track.id) playTrack(track.id);
  };

  if (!actualEntry || (actualEntry.albums.length === 0 && actualEntry.singles.length === 0)) {
    if (year === 2027) {
      return (
        <section className="year-page year-page--coming-soon" aria-label="Новый альбом скоро выйдет">
          <div className="coming-soon-marquee">
            <div className="coming-soon-marquee__track">
              <span>NEW ALBUM COMING SOON · NEW ALBUM COMING SOON · </span>
              <span aria-hidden="true">NEW ALBUM COMING SOON · NEW ALBUM COMING SOON · </span>
            </div>
          </div>
        </section>
      );
    }
    return (
      <section className="year-page">
        <p className="empty-note">Релизы за этот год не найдены.</p>
      </section>
    );
  }

  return (
    <section className="year-page">
      <CascadeYear
        entry={actualEntry}
        fallbackCover={fallbackCover}
        onPlay={onPlay}
        activeId={currentTrack?.id ?? null}
        isPlaying={isPlaying}
      />
    </section>
  );
}
