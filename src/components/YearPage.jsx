import { getCovers, getYearEntry } from "../data/catalog.js";
import AlbumBlock from "./AlbumBlock.jsx";
import TrackRow from "./TrackRow.jsx";

export default function YearPage({ year }) {
  const entry = getYearEntry(year);
  const albums = entry?.albums ?? [];
  const singles = entry?.singles ?? [];
  const covers = getCovers();

  if (!entry || (albums.length === 0 && singles.length === 0)) {
    return (
      <section className="year-page">
        <p className="empty-note">Релизы за этот год не найдены.</p>
      </section>
    );
  }

  return (
    <section className="year-page">
      {albums.length > 0 ? (
        <div className="release-section">
          <h2>ALBUMS</h2>
          {albums.map((album) => (
            <AlbumBlock key={album.title} album={album} />
          ))}
        </div>
      ) : null}
      {singles.length > 0 ? (
        <div className="release-section singles-section">
          <h2>SINGLES</h2>
          <div className="singles-block">
            {covers.artwork ? (
              <figure className="singles-cover">
                <img src={covers.artwork} alt="VOGUE" />
              </figure>
            ) : null}
            <ol className="singles-list">
              {singles.map((track, index) => (
                <li key={track.id}>
                  <TrackRow track={track} index={index + 1} compact />
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </section>
  );
}
