const CROSS_IMAGE = "/decorative/cross.png";

export default function NeonCross({ open = false, onToggle, buttonRef }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`site-nav-cross${open ? " is-open" : ""}`}
      aria-label="Открыть VOGUE NAVIGATOR"
      aria-expanded={open}
      onClick={onToggle}
    >
      <span className="site-nav-cross-art" aria-hidden="true">
        <span className="site-nav-cross-breath">
          <span className="site-nav-cross-neon">
            <img
              src={CROSS_IMAGE}
              alt=""
              draggable="false"
            />
          </span>
        </span>
      </span>
    </button>
  );
}
