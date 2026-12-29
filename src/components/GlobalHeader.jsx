import { useCart } from "../context/CartContext.jsx";
import { navigate } from "../hooks/useHashRoute.js";
import "./global-header.css";

export default function GlobalHeader() {
  const { count } = useCart();

  const go = (event, path) => {
    event.preventDefault();
    navigate(path);
  };

  return (
    <header className="global-header" aria-label="Site navigation">
      <a
        className="global-header__link"
        href="#/music"
        onClick={(event) => go(event, "/music")}
      >
        MUSIC
      </a>
      <nav className="global-header__right" aria-label="Sections">
        <a
          className="global-header__link"
          href="#/merch"
          onClick={(event) => go(event, "/merch")}
        >
          MERCH
        </a>
        <a
          className="global-header__link"
          href="#/tour"
          onClick={(event) => go(event, "/tour")}
        >
          TOUR
        </a>
        <a
          className="global-header__link"
          href="#/cart"
          onClick={(event) => go(event, "/cart")}
        >
          BAG [{count}]
        </a>
      </nav>
      <a
        className="global-header__cross-link"
        href="#/"
        aria-label="VOGUE home"
        onClick={(event) => go(event, "/")}
      >
        <span className="global-header__cross" aria-hidden="true" />
      </a>
    </header>
  );
}