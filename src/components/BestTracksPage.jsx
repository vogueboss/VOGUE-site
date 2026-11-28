import bestTracks from "virtual:vogue-best-tracks";
import { getCovers } from "../data/catalog.js";
import TrackRow from "./TrackRow.jsx";
import "./cascade.css";

export default function BestTracksPage() {
  const cover = getCovers().artwork || "/covers/av2.jpg";

  return (
    <section className="year-page best-tracks-page">
      <div className="vc-section-heading">
        <h1 className="vc-heading">VOGUE TOP TRACKS</h1>
      </div>
      <ol className="tracklist best-tracklist">
        {bestTracks.map((track, index) => (
          <li key={track.id}>
            <TrackRow track={track} index={index + 1} queueId="best" thumb={cover} />
          </li>
        ))}
      </ol>
    </section>
  );
}
