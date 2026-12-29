import NeonCross from "./NeonCross.jsx";
import { useCart } from "../context/CartContext.jsx";
import { navigate, useHashRoute } from "../hooks/useHashRoute.js";
import "./global-header.css";

export default function GlobalHeader({
  navigatorOpen = false,
  onToggleNavigator,
  navigatorCrossRef,
  showCross = true,
}) {
  const route = useHashRoute();
  const { count } = useCart();

  const isMusic = route.type === "music" || route.type.startsWith("music-");
  const isMerch = route.type === "merch" || route.type.startsWith("merch-");
  const isTour = route.type === "tour" || route.type.startsWith("tour-");
  const isCart = route.type === "cart";

  const go = (event, path) => {
    event.preventDefault();
    navigate(path);
  };

  return (
    <header
      className={`global-header${showCross ? " global-header--has-cross" : ""}`}
      aria-label="Site navigation"
    >
      <a
        className={`global-header__link${isMusic ? " is-active" : ""}`}
        href="#/music"
        onClick={(event) => go(event, "/music")}
      >
        MUSIC
      </a>
      <nav className="global-header__right" aria-label="Sections">
        <a
          className={`global-header__link${isMerch ? " is-active" : ""}`}
          href="#/merch"
          onClick={(event) => go(event, "/merch")}
        >
          MERCH
        </a>
        <a
          className={`global-header__link${isTour ? " is-active" : ""}`}
          href="#/tour"
          onClick={(event) => go(event, "/tour")}
        >
          TOUR
        </a>
        <a
          className={`global-header__link${isCart ? " is-active" : ""}`}
          href="#/cart"
          onClick={(event) => go(event, "/cart")}
        >
          BAG [{count}]
        </a>
        {showCross ? (
          <NeonCross
            open={navigatorOpen}
            onToggle={onToggleNavigator}
            buttonRef={navigatorCrossRef}
          />
        ) : null}
      </nav>
    </header>
  );
}