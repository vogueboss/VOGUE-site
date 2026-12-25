import { useCallback, useEffect, useRef, useState } from "react";
import { YEARS } from "../data/catalog.js";
import { navigate } from "../hooks/useHashRoute.js";
import NeonCross from "./NeonCross.jsx";

export default function Header({ route, navigatorOpen = false, onToggleNavigator, navigatorCrossRef }) {
  const showCross = route.type === "year" || route.type === "home";
  const headerRef = useRef(null);
  const [rollingYear, setRollingYear] = useState(null);
  const prevYearRef = useRef(route?.type === "year" ? route.year : null);
  const rollTimerRef = useRef(null);
  const userClickRef = useRef(false);

  const rollYear = useCallback((year) => {
    if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    setRollingYear((previous) => {
      if (previous === year) {
        window.requestAnimationFrame(() => setRollingYear(year));
        return null;
      }
      return year;
    });
    rollTimerRef.current = window.setTimeout(() => {
      setRollingYear(null);
      rollTimerRef.current = null;
    }, 450);
    prevYearRef.current = year;
  }, []);

  useEffect(() => {
    const current = route?.type === "year" ? route.year : null;
    if (current === null) {
      if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
      setRollingYear(null);
      prevYearRef.current = null;
      userClickRef.current = false;
      return;
    }
    if (current !== prevYearRef.current) {
      if (!userClickRef.current) {
        rollYear(current);
      } else {
        prevYearRef.current = current;
      }
    } else {
      prevYearRef.current = current;
    }
    userClickRef.current = false;
  }, [route?.type, route?.year, rollYear]);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => {
      if (window.innerWidth >= 1200) {
        document.documentElement.style.removeProperty("--header-h");
        return;
      }
      const h = el.getBoundingClientRect().height;
      if (h > 0) document.documentElement.style.setProperty("--header-h", `${Math.round(h * 100) / 100}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      document.documentElement.style.removeProperty("--header-h");
    };
  }, []);
  return (
    <header ref={headerRef} className={`site-header${showCross ? " site-header--has-cross" : ""}`}>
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
              className={`${active ? "is-active" : ""}${rollingYear === year ? " is-rolling" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                userClickRef.current = true;
                rollYear(year);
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
                className={`${active ? "is-active" : ""}${rollingYear === year ? " is-rolling" : ""}`}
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
