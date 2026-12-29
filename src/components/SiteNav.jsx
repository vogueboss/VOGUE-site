import { navigate } from "../hooks/useHashRoute.js";
import "./SiteNav.css";

const CROSS_IMAGE = "/decorative/cross.png";

export default function SiteNav() {
  const goHome = (event) => {
    event.preventDefault();
    navigate("/");
  };

  return (
    <nav className="global-nav" aria-label="Навигация">
      <a
        className="global-nav__cross"
        href="#/"
        aria-label="VOGUE — на главную"
        onClick={goHome}
      >
        <img
          className="global-nav__cross-image"
          src={CROSS_IMAGE}
          alt=""
          width={435}
          height={705}
          draggable="false"
        />
      </a>
    </nav>
  );
}
