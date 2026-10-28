import { YEARS, getCovers, getYearEntry } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";
import AlbumBlock from "./AlbumBlock.jsx";
import TrackRow from "./TrackRow.jsx";

export default function YearPage({ year }) {
  const entry = getYearEntry(year);
  const albums = entry?.albums ?? [];
  const singles = entry?.singles ?? [];
  const covers = getCovers();
  const currentIndex = YEARS.indexOf(year);
  const prevYear = currentIndex > 0 ? YEARS[currentIndex - 1] : null;
  const nextYear = currentIndex >= 0 && currentIndex < YEARS.length - 1 ? YEARS[currentIndex + 1] : null;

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
          <ol className="singles-list">
            {singles.map((track, index) => (
              <li key={track.id} className="single-list-item">
                {covers.artwork ? (
                  <figure className="single-track-cover">
                    <img src={covers.artwork} alt="" />
                  </figure>
                ) : null}
                <div className="single-track-row">
                  <TrackRow track={track} index={index + 1} compact />
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {(prevYear || nextYear) ? (
        <nav className="year-nav" aria-label="Навигация по годам">
          {prevYear ? (
            <a
              href={`#/${prevYear}`}
              className="year-nav-link year-nav-prev"
              onClick={(event) => {
                event.preventDefault();
                navigate(`/${prevYear}`);
              }}
            >
              ← {prevYear}
            </a>
          ) : (
            <span className="year-nav-link year-nav-disabled" aria-hidden="true">←</span>
          )}

          {nextYear ? (
            <a
              href={`#/${nextYear}`}
              className="year-nav-link year-nav-next"
              onClick={(event) => {
                event.preventDefault();
                navigate(`/${nextYear}`);
              }}
            >
              {nextYear} →
            </a>
          ) : (
            <span className="year-nav-link year-nav-disabled" aria-hidden="true">→</span>
          )}
        </nav>
      ) : null}
    </section>
  );
}
