import { getCovers } from "../data/catalog.js";
import TrackRow from "./TrackRow.jsx";

export default function AlbumBlock({ album }) {
  const covers = getCovers();

  return (
    <article className="album-block">
      <figure className="album-cover">
        {covers.artwork ? (
          <img src={covers.artwork} alt="" />
        ) : (
          <div className="cover-fallback" aria-hidden="true" />
        )}
      </figure>
      <div className="album-body">
        <h3 className="album-title">{album.title}</h3>
        <ol className="tracklist">
          {album.tracks.map((track, index) => (
            <li key={track.id}>
              <TrackRow track={track} index={index + 1} />
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
