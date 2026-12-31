import { useCallback, useEffect, useRef, useState } from "react";
import "./tour.css";
import TourTicketsDrawer from "./TourTicketsDrawer.jsx";

// DARKNESS TOUR dates. Existing dates are kept for the first six cities;
// Samara has no confirmed date yet, so the project's missing-value dash is
// used instead of an invented date.
const DATES = [
  { date: "27.02.2027", city: "Moscow", venue: "BASE Club" },
  { date: "06.03.2027", city: "Saint Petersburg", venue: "A2 Green Concert" },
  { date: "20.03.2027", city: "Novosibirsk", venue: "Podzemka" },
  { date: "03.04.2027", city: "Yekaterinburg", venue: "Tele-Club" },
  { date: "17.04.2027", city: "Kazan", venue: "Werk" },
  { date: "08.05.2027", city: "Nizhny Novgorod", venue: "MILO Concert Hall" },
  { date: "—", city: "Samara", venue: "Metelitsa-S" },
];

export default function Tour() {
  const videoRef = useRef(null);
  const heroRef = useRef(null);
  const datesRef = useRef(null);
  const lockRef = useRef(false);
  const lockTimerRef = useRef(0);
  const touchStartYRef = useRef(null);
  const [blocked, setBlocked] = useState(false);
  const [ticketRow, setTicketRow] = useState(null);

  const tryPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    try {
      const result = video.play();
      if (result && typeof result.catch === "function") {
        result
          .then(() => setBlocked(false))
          .catch((error) => {
            if (error && error.name === "NotAllowedError") setBlocked(true);
          });
      }
    } catch {
      setBlocked(true);
    }
  }, []);

  // Autoplay can be denied by the browser: retry on the first user gesture.
  useEffect(() => {
    if (!blocked) return undefined;
    const retry = () => tryPlay();
    window.addEventListener("pointerdown", retry);
    window.addEventListener("keydown", retry);
    return () => {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    };
  }, [blocked, tryPlay]);

  const getScroller = useCallback(() => {
    const target = datesRef.current || heroRef.current;
    if (!target) return null;
    return target.closest("main") || document.scrollingElement;
  }, []);

  const lockFor = useCallback((ms) => {
    lockRef.current = true;
    window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => {
      lockRef.current = false;
    }, ms);
  }, []);

  const animateTo = useCallback((top, duration = null) => {
    const scroller = getScroller();
    if (!scroller || lockRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // A plain smooth scroll keeps the browser's own easing and timing for
    // every transition except the hero-to-dates wheel gesture.
    if (duration === null || reduced) {
      lockFor(reduced ? 120 : 700);
      scroller.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
      return;
    }

    // Slightly slower, cinematic ease-out for the hero-to-dates transition.
    const start = scroller.scrollTop;
    const distance = top - start;
    const startTime = performance.now();
    lockFor(duration + 100);
    const step = (now) => {
      if (lockRef.current === false && now - startTime > duration) {
        // Animation was cancelled by another interaction.
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      scroller.scrollTop = start + distance * eased;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        scroller.scrollTop = top;
        lockRef.current = false;
        window.clearTimeout(lockTimerRef.current);
      }
    };
    requestAnimationFrame(step);
  }, [getScroller, lockFor]);

  // Scrolls only the page scroll container (<main>) so the window itself never
  // scrolls. The native wheel and touch scrolling stay untouched.
  const scrollToDates = useCallback(() => {
    const target = datesRef.current;
    if (!target) return;
    const scroller = getScroller();
    if (!scroller) return;
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    lockFor(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 700);
    scroller.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [getScroller, lockFor]);

  // One wheel gesture on a boundary snaps to the other full-screen section.
  useEffect(() => {
    const scroller = getScroller();
    if (!scroller) return undefined;

    const heroHeight = () => heroRef.current?.offsetHeight || scroller.clientHeight;

    const onWheel = (event) => {
      if (event.ctrlKey || event.defaultPrevented) return;
      if (event.deltaMode === 2) return;
      const unit = event.deltaMode === 1 ? 16 : 1;
      const dy = event.deltaY * unit;
      if (Math.abs(dy) < 1) return;

      if (lockRef.current) {
        event.preventDefault();
        return;
      }

      const top = scroller.scrollTop;
      const boundary = 8;
      const atHero = top <= boundary;
      const atDates = Math.abs(top - heroHeight()) <= boundary;

      if (dy > 0 && atHero) {
        event.preventDefault();
        animateTo(heroHeight(), 1000);
      } else if (dy < 0 && atDates) {
        event.preventDefault();
        animateTo(0, 1000);
      }
    };

    const onTouchStart = (event) => {
      if (event.touches.length === 1) touchStartYRef.current = event.touches[0].clientY;
    };

    const onTouchEnd = (event) => {
      const startY = touchStartYRef.current;
      touchStartYRef.current = null;
      if (startY === null || event.changedTouches.length === 0) return;
      if (lockRef.current) return;
      const endY = event.changedTouches[0].clientY;
      const swipe = startY - endY; // positive = swipe up
      if (Math.abs(swipe) < 40) return;

      const top = scroller.scrollTop;
      const boundary = 8;
      const atHero = top <= boundary;
      const atDates = Math.abs(top - heroHeight()) <= boundary;

      if (swipe > 0 && atHero) animateTo(heroHeight(), 1000);
      else if (swipe < 0 && atDates) animateTo(0, 1000);
    };

    scroller.addEventListener("wheel", onWheel, { passive: false });
    scroller.addEventListener("touchstart", onTouchStart, { passive: true });
    scroller.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      scroller.removeEventListener("wheel", onWheel);
      scroller.removeEventListener("touchstart", onTouchStart);
      scroller.removeEventListener("touchend", onTouchEnd);
      window.clearTimeout(lockTimerRef.current);
    };
  }, [animateTo, getScroller]);

  return (
    <div className="tour-page page-enter">
      <section className="tour-hero" ref={heroRef} aria-labelledby="tour-hero-title">
        <video
          ref={videoRef}
          className="tour-hero__video"
          src="/covers/tour.mp4"
          poster="/covers/tour-poster.jpg"
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          onPlaying={() => setBlocked(false)}
          onError={() => setBlocked(false)}
        />
        <div className="tour-hero__mask">
          <h1 id="tour-hero-title" className="tour-hero__title">
            <span>DARKNESS</span> <span>TOUR</span>
          </h1>
        </div>
        <button
          type="button"
          className="tour-hero__scroll"
          onClick={scrollToDates}
          aria-label="Scroll to tour dates"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" />
          </svg>
        </button>
      </section>

      <section className="tour-dates" ref={datesRef} aria-labelledby="tour-dates-title">
        <div className="tour-dates__inner">
          <header className="tour-dates__head">
            <h2 id="tour-dates-title" className="tour-dates__title">
              Tour dates
            </h2>
          </header>

          <table className="tour-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">City</th>
                <th scope="col">Venue</th>
                <th scope="col">Tickets</th>
              </tr>
            </thead>
            <tbody>
              {DATES.map((row) => (
                <tr key={`${row.date}:${row.city}`} className={ticketRow?.city === row.city ? "is-selected" : undefined}>
                  <td data-label="Date">{row.date}</td>
                  <td data-label="City">{row.city}</td>
                  <td data-label="Venue">{row.venue}</td>
                  <td data-label="Tickets">
                    <button
                      type="button"
                      className="tour-table__tickets"
                      aria-label={`${row.date === "—" ? "Notify me" : "Buy tickets"} — ${row.city}`}
                      onClick={() => setTicketRow(row)}
                    >
                      {row.date === "—" ? "NOTIFY" : "BUY"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {ticketRow ? <TourTicketsDrawer row={ticketRow} onClose={() => setTicketRow(null)} /> : null}
    </div>
  );
}
