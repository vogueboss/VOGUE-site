import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import Home from "./components/Home.jsx";
import DrawCrossSplash from "./components/DrawCrossSplash.jsx";
import Player from "./components/Player.jsx";
import YearPage from "./components/YearPage.jsx";
import VogueNavigator from "./components/VogueNavigator.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { useHashRoute } from "./hooks/useHashRoute.js";
import { useSmoothWheelScroll } from "./hooks/useSmoothWheelScroll.js";

const REDUCED_MOTION =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Tracks whether the user has left the home page during this page load, so the
// full "Кино" intro only runs on the first home visit.
let hasNavigatedAway = false;

export default function App() {
  const route = useHashRoute();
  const shellRef = useRef(null);
  const mainRef = useRef(null);
  const initialHomeRef = useRef(route.type === "home");
  const introStartRef = useRef(0);
  const splashStartRef = useRef(0);

  const handlePhotoReady = useCallback(() => setPhotoReady(true), []);

  const [splashActive, setSplashActive] = useState(() => initialHomeRef.current);
  const [splashLeaving, setSplashLeaving] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const navigatorCrossRef = useRef(null);

  const toggleNavigator = useCallback(() => setNavigatorOpen((value) => !value), []);

  // The navigator panel closes whenever the route changes.
  useEffect(() => {
    setNavigatorOpen(false);
  }, [route.type, route.year]);

  const [introMode, setIntroMode] = useState(() =>
    REDUCED_MOTION ? "none" : initialHomeRef.current ? "full" : "none",
  );
  const [introPhase, setIntroPhase] = useState(() =>
    REDUCED_MOTION || !initialHomeRef.current ? "done" : "pending",
  );
  const [photoReady, setPhotoReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [curtainsVisible, setCurtainsVisible] = useState(false);

  useSmoothWheelScroll(mainRef, route.type === "year", route.year);

  useEffect(() => {
    if (REDUCED_MOTION) {
      setIntroMode("none");
      setIntroPhase("done");
      return;
    }

    if (route.type === "home") {
      if (initialHomeRef.current && !hasNavigatedAway) {
        setSplashActive(true);
        setSplashLeaving(false);
        splashStartRef.current = performance.now();
        if (!REDUCED_MOTION) {
          setIntroMode("full");
          setIntroPhase("pending");
          setPhotoReady(false);
          setFontsReady(false);
        } else {
          setIntroMode("none");
          setIntroPhase("done");
        }
      } else {
        setSplashActive(false);
        setSplashLeaving(false);
        if (!REDUCED_MOTION) {
          setIntroMode("light");
          setIntroPhase("pending");
        } else {
          setIntroMode("none");
          setIntroPhase("done");
        }
      }
    } else {
      hasNavigatedAway = true;
      setSplashActive(false);
      setSplashLeaving(false);
      setIntroMode("none");
      setIntroPhase("done");
    }
  }, [route.type]);

  // Year pages share the same scrollable <main>. Reset it only when the year
  // changes, after the new page commits and once more after the rise animation
  // has started, so the previous year's scroll position cannot be restored.
  useLayoutEffect(() => {
    if (route.type !== "year") return;
    const main = mainRef.current;
    if (!main) return;

    main.scrollTop = 0;
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      main.scrollTop = 0;
      secondFrame = requestAnimationFrame(() => {
        main.scrollTop = 0;
      });
    });

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [route.type, route.year]);

  useEffect(() => {
    if (!splashActive || !REDUCED_MOTION) return;
    const timer = window.setTimeout(() => setSplashActive(false), 600);
    return () => window.clearTimeout(timer);
  }, [splashActive]);

  useEffect(() => {
    if (introMode !== "full" || introPhase !== "pending") return;
    let cancelled = false;
    const ready = document.fonts?.ready;
    if (ready && typeof ready.then === "function") {
      ready.then(() => {
        if (!cancelled) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, [introMode, introPhase]);

  useEffect(() => {
    if (introMode !== "full" || introPhase !== "pending" || !splashActive) return;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      introStartRef.current = performance.now();
      setIntroPhase("running");
      setSplashLeaving(true);
      window.setTimeout(() => setSplashActive(false), 250);
    };
    const elapsed = performance.now() - splashStartRef.current;
    const minRemaining = Math.max(0, 1300 - elapsed);
    const maxRemaining = Math.max(0, 2500 - elapsed);
    const ready = photoReady && (fontsReady || document.fonts?.status === "loaded");
    const delay = ready ? minRemaining : maxRemaining;
    const timer = window.setTimeout(start, delay);
    return () => window.clearTimeout(timer);
  }, [introMode, introPhase, splashActive, photoReady, fontsReady]);

  useEffect(() => {
    if (introMode !== "light" || introPhase !== "pending") return;
    const frame = window.requestAnimationFrame(() => {
      introStartRef.current = performance.now();
      setIntroPhase("running");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [introMode, introPhase]);

  useEffect(() => {
    if (introPhase !== "running") return;
    const duration = introMode === "full" ? 2200 : 1200;
    const timer = window.setTimeout(() => setIntroPhase("done"), duration);
    return () => window.clearTimeout(timer);
  }, [introPhase, introMode]);

  useEffect(() => {
    if (introMode !== "full" || introPhase !== "running") {
      setCurtainsVisible(false);
      return;
    }
    setCurtainsVisible(true);
    const timer = window.setTimeout(() => setCurtainsVisible(false), 1200);
    return () => {
      window.clearTimeout(timer);
      setCurtainsVisible(false);
    };
  }, [introMode, introPhase]);

  const shellClass = `app-shell${route.type === "home" ? " page-home" : ""}${
    introPhase === "running" && introMode === "full" ? " intro-full" : ""
  }${introPhase === "running" && introMode === "light" ? " intro-light" : ""}`;

  const scrambleStartToken =
    introPhase === "running" || introPhase === "done"
      ? introStartRef.current
      : 0;
  const scrambleDelay = introMode === "full" ? 700 : 300;

  return (
    <PlayerProvider>
      <div className={shellClass} ref={shellRef}>
        <Header
          route={route}
          navigatorOpen={navigatorOpen}
          onToggleNavigator={toggleNavigator}
          navigatorCrossRef={navigatorCrossRef}
        />
        <main ref={mainRef} className={navigatorOpen ? "is-navigator-open" : undefined}>
          {route.type === "home" ? (
            <Home
              introMode={introMode}
              introPhase={introPhase}
              onPhotoReady={handlePhotoReady}
              scrambleStartToken={scrambleStartToken}
              scrambleDelay={scrambleDelay}
            />
          ) : (
            <YearPage year={route.year} key={route.year} />
          )}
        </main>
        <Player />
        <VogueNavigator
          open={navigatorOpen}
          onOpenChange={setNavigatorOpen}
          crossRef={navigatorCrossRef}
        />
        {splashActive ? (
          <DrawCrossSplash leaving={splashLeaving} reducedMotion={REDUCED_MOTION} />
        ) : null}
        {curtainsVisible ? (
          <div className="intro-curtains" aria-hidden="true">
            <div className="intro-curtain intro-curtain--top" />
            <div className="intro-curtain intro-curtain--bottom" />
          </div>
        ) : null}
      </div>
    </PlayerProvider>
  );
}