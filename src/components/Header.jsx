import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";
import NeonCross from "./NeonCross.jsx";

export default function Header({ route }) {
  const entrance =
    route.type === "home"
    && typeof window !== "undefined"
    && !sessionStorage.getItem("vogue-home-entrance-played");

  return (
    <header className="site-header">
      <div className={`site-brand${entrance ? " is-entering" : ""}`} aria-label="VOGUE home">
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            navigate("/");
          }}
        >
          {"VOGUE".split("").map((letter, index) => (
            <span key={`${letter}-${index}`} style={{ "--logo-index": index }}>
              {letter}
            </span>
          ))}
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
              {year}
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
                {year}
              </a>
            );
          })}
          {route.type === "year" ? (
            <NeonCross />
          ) : null}
        </span>
      </nav>
    </header>
  );
}
