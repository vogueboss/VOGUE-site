import { useCallback, useEffect, useRef, useState } from "react";
import "./tour.css";

// Demo tour dates. They are placeholders for the layout and are not real
// concerts; the page shows this notice above the table.
const DATES = [
  { date: "27.02.2027", city: "Berlin", venue: "Halle 7", tickets: "TBA" },
  { date: "06.03.2027", city: "Paris", venue: "Salle 9", tickets: "TBA" },
  { date: "20.03.2027", city: "London", venue: "Room 12", tickets: "TBA" },
  { date: "03.04.2027", city: "Warsaw", venue: "Club 5", tickets: "TBA" },
  { date: "17.04.2027", city: "Prague", venue: "Depo 3", tickets: "TBA" },
  { date: "08.05.2027", city: "Vienna", venue: "Saal 2", tickets: "TBA" },
];

export default function Tour() {
  const videoRef = useRef(null);
  const heroRef = useRef(null);
  const datesRef = useRef(null);
  const [blocked, setBlocked] = useState(false);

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

  // Scrolls only the page scroll container (<main>) so the window itself never
  // scrolls. The native wheel and touch scrolling stay untouched.
  const scrollToDates = useCallback(() => {
    const target = datesRef.current;
    if (!target) return;
    const main = target.closest("main");
    const scroller = main || document.scrollingElement;
    if (!scroller) return;
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  }, []);

  return (
    <div className="tour-page">
      <section className="tour-hero" ref={heroRef} aria-labelledby="tour-hero-title">
        <video
          ref={videoRef}
          className="tour-hero__video"
          src="/covers/tour.mp4"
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
        <span className="tour-hero__shade" aria-hidden="true" />
        <h1 id="tour-hero-title" className="tour-hero__title">
          DARKNESS TOUR
        </h1>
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
            <p className="tour-dates__note">Demo dates — not real concerts</p>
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
                <tr key={`${row.date}:${row.city}`}>
                  <td data-label="Date">{row.date}</td>
                  <td data-label="City">{row.city}</td>
                  <td data-label="Venue">{row.venue}</td>
                  <td data-label="Tickets">
                    <span className="tour-table__tickets">{row.tickets}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
