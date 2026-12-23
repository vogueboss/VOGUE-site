import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";
import NeonCross from "./NeonCross.jsx";

export default function Header({ route, navigatorOpen = false, onToggleNavigator, navigatorCrossRef }) {
  const showCross = route.type === "year" || route.type === "home";
  return (
    <header className={`site-header${showCross ? " site-header--has-cross" : ""}`}>
      <div className="site-brand" aria-label="VOGUE home">
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            navigate("/");
          }}
        >
          VOGUE
        </a>
      </div>

      <nav className="site-nav" aria-label="Навигация по разделам">
        {YEARS.filter((year) => year < 2026).map((year) => {
          const active = route.type === "year" && route.year === year;
          return (
            <a
              key={year}
              href={`#/${year}`}
              className={active ? "is-active" : ""}
              aria-current={active ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                navigate(`/${year}`);
              }}
            >
              <span className="year-roll">
                <span className="year-roll__track">
                  <span className="year-roll__text">{year}</span>
                  <span className="year-roll__text" aria-hidden="true">{year}</span>
                </span>
              </span>
            </a>
          );
        })}
        <span className="site-nav-featured-years">
          {YEARS.filter((year) => year >= 2026).map((year) => {
            const active = route.type === "year" && route.year === year;
            return (
              <a
                key={year}
                href={`#/${year}`}
                className={active ? "is-active" : ""}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/${year}`);
                }}
              >
                <span className="year-roll">
                  <span className="year-roll__track">
                    <span className="year-roll__text">{year}</span>
                    <span className="year-roll__text" aria-hidden="true">{year}</span>
                  </span>
                </span>
              </a>
            );
          })}
        </span>
      </nav>
      {showCross ? (
        <NeonCross
          open={navigatorOpen}
          onToggle={onToggleNavigator}
          buttonRef={navigatorCrossRef}
        />
      ) : null}
    </header>
  );
}
