import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";

export default function Header({ route }) {
  const leftYears = YEARS.slice(0, 3);
  const rightYears = YEARS.slice(3);

  return (
    <header className="site-header site-header-centered">
      <nav className="year-nav year-nav-centered" aria-label="Годы релизов">
        {leftYears.map((year, index) => {
          const active = route.type === "year" && route.year === year;
          return (
            <span className="year-nav-item" key={year}>
              {index > 0 ? <span className="year-nav-slash" aria-hidden="true">/</span> : null}
              <a
                href={`#/${year}`}
                className={active ? "is-active nav-fire" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/${year}`);
                }}
              >
                <span className="nav-text">{year}</span>
                {active ? <span className="nav-fire-glow" aria-hidden="true" /> : null}
              </a>
            </span>
          );
        })}
        <span className="year-nav-item">
          <span className="year-nav-slash" aria-hidden="true">/</span>
          <a
            className={`wordmark wordmark-inline ${route.type === "home" ? "is-active nav-fire nav-fire-vogue" : ""}`}
            href="#/"
            aria-current={route.type === "home" ? "page" : undefined}
            onClick={(event) => {
              event.preventDefault();
              navigate("/");
            }}
          >
            <span className="nav-text">VOGUE</span>
            {route.type === "home" ? <span className="nav-fire-glow" aria-hidden="true" /> : null}
          </a>
        </span>
        {rightYears.map((year, index) => {
          const active = route.type === "year" && route.year === year;
          return (
            <span className="year-nav-item" key={year}>
              <span className="year-nav-slash" aria-hidden="true">/</span>
              <a
                href={`#/${year}`}
                className={active ? "is-active nav-fire" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/${year}`);
                }}
              >
                <span className="nav-text">{year}</span>
                {active ? <span className="nav-fire-glow" aria-hidden="true" /> : null}
              </a>
            </span>
          );
        })}
      </nav>
    </header>
  );
}
