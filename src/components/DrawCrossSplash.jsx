export default function DrawCrossSplash({ leaving = false, reducedMotion = false }) {
  return (
    <div
      className={`draw-cross-splash${leaving ? " is-leaving" : ""}${reducedMotion ? " is-reduced" : ""}`}
      aria-hidden="true"
    >
      <svg
        className="draw-cross-svg"
        viewBox="0 0 39 67"
        width="clamp(44px, 4.2vw, 88px)"
        aria-hidden="true"
        focusable="false"
      >
        <rect className="draw-cross-vertical" x="16" y="0" width="7" height="67" />
        <rect className="draw-cross-horizontal" x="0" y="17" width="39" height="7" />
      </svg>
    </div>
  );
}