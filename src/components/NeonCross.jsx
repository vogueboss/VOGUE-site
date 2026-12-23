const CROSS_IMAGE = "/decorative/cross.png";

export default function NeonCross() {
  return (
    <span className="site-nav-cross" aria-hidden="true">
      <span className="site-nav-cross-art">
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
    </span>
  );
}
