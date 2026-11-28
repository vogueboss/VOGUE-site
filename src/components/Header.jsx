import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";

export default function Header({ route }) {
  return (
    <header className="site-header">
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
        <a
          href="#/best"
          className={`nav-flame-link${route.type === "best" ? " is-active" : ""}`}
          aria-label="VOGUE TOP TRACKS"
          aria-current={route.type === "best" ? "page" : undefined}
          onClick={(event) => {
            event.preventDefault();
            navigate("/best");
          }}
        >
          <span className="nav-flame-icon" aria-hidden="true">
            <span className="nav-flame-inner" />
          </span>
        </a>
        {YEARS.map((year) => {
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
              {year}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
