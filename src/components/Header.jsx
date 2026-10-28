import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";

export default function Header({ route }) {
  const navItems = ["Об артисте", ...YEARS.map(String)];

  return (
    <header className="site-header">
      <div className="site-brand" aria-label="VOGUE home">
        <a href="#/" onClick={(event) => {
          event.preventDefault();
          navigate("/");
        }}>
          VOGUE
        </a>
      </div>

      <nav className="site-nav" aria-label="Навигация по разделам">
        <a
          href="#/"
          className={route.type === "home" ? "is-active" : ""}
          onClick={(event) => {
            event.preventDefault();
            navigate("/");
          }}
        >
          Об артисте
        </a>

        <span className="site-nav-divider" aria-hidden="true" />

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
