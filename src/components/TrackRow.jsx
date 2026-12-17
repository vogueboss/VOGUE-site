import { usePlayer } from "../context/PlayerContext.jsx";
import { useDuration } from "../hooks/useDurations.js";
import { formatTime, padIndex } from "../utils/media.js";

export default function TrackRow({ track, index, compact, queueId = "catalog", thumb }) {
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const duration = useDuration(track.src);
  const active = currentTrack?.id === track.id;
  const playing = active && isPlaying;
  const label = playing ? `Пауза: ${track.displayName}` : `Воспроизвести: ${track.displayName}`;

  return (
    <div className={`track-row${active ? " is-current" : ""}${compact ? " is-compact" : ""}`}>
      <span className="track-num">{padIndex(index)}</span>
      <button
        type="button"
        className="track-play"
        onClick={() => playTrack(track.id, queueId)}
        aria-label={label}
      >
        {playing ? (
          <span className="icon-pause" aria-hidden="true" />
        ) : (
          <span className="icon-play" aria-hidden="true" />
        )}
      </button>
      {thumb ? <img className="track-thumb" src={thumb} alt="" /> : null}
      <button type="button" className="track-title" onClick={() => playTrack(track.id, queueId)}>
        <span className="track-title-copy">
          <span className="track-title-main">
            {track.displayName}
          </span>
        </span>
        {playing ? <span className="now-playing" aria-hidden="true" /> : null}
      </button>
      <span className="track-time">{formatTime(duration)}</span>
    </div>
  );
}
