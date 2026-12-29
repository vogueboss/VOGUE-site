import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import GlobalHeader from "./components/GlobalHeader.jsx";
import Home from "./components/Home.jsx";
import MerchPage from "./components/MerchPage.jsx";
import BagPage from "./components/BagPage.jsx";
import MusicPage from "./components/MusicPage.jsx";
import StemPlayer from "./components/StemPlayer.jsx";
import SectionPlaceholder from "./components/SectionPlaceholder.jsx";
import Tour from "./components/Tour.jsx";
import VogueNavigator from "./components/VogueNavigator.jsx";
import YearPage from "./components/YearPage.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { useHashRoute } from "./hooks/useHashRoute.js";
import { useSmoothWheelScroll } from "./hooks/useSmoothWheelScroll.js";

export default function App() {
  const route = useHashRoute();
  const mainRef = useRef(null);
  const navigatorCrossRef = useRef(null);
  const [navigatorOpen, setNavigatorOpen] = useState(false);

  const toggleNavigator = useCallback(() => setNavigatorOpen((value) => !value), []);

  // The navigator panel closes whenever the route changes.
  useEffect(() => {
    setNavigatorOpen(false);
  }, [route.type, route.year, route.title, route.id]);

  useSmoothWheelScroll(mainRef, route.type === "year", route.year);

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

  const isYear = route.type === "year";
  const isHome = route.type === "home";
  const isMusic = route.type.startsWith("music");
  const isTour = route.type === "tour";
  const isMerch = route.type.startsWith("merch");
  const isBag = route.type === "cart";
  const shellClass = isYear
    ? "app-shell"
    : isTour
      ? "app-shell page-tour"
      : isMerch
        ? `app-shell page-merch${route.type === "merch-product" ? " page-merch-product" : ""}`
        : isHome
          ? "app-shell page-home home-cinema"
          : isMusic
            ? "app-shell page-music"
            : "app-shell";

  // MUSIC sub-pages, TOUR and MERCH share the same scrollable <main>; start each
  // one at the top.
  useLayoutEffect(() => {
    if (!isMusic && !isTour && !isMerch && !isBag) return;
    const main = mainRef.current;
    if (main) main.scrollTop = 0;
  }, [isMusic, isTour, isMerch, route.type, route.year, route.title, route.id, route.slug]);

  return (
    <CartProvider>
      <PlayerProvider>
        <GlobalHeader />
        <div className={shellClass}>
          {isYear ? (
            <Header
              route={route}
              navigatorOpen={navigatorOpen}
              onToggleNavigator={toggleNavigator}
              navigatorCrossRef={navigatorCrossRef}
            />
          ) : null}
          <main ref={mainRef} className={navigatorOpen ? "is-navigator-open" : undefined}>
          {isHome ? (
            <Home />
          ) : isMusic ? (
            <MusicPage route={route} />
          ) : isTour ? (
            <Tour />
          ) : isMerch ? (
            <MerchPage route={route} />
          ) : isBag ? (
            <BagPage />
          ) : isYear ? (
            <YearPage year={route.year} key={route.year} />
          ) : (
            <SectionPlaceholder section={route.type} />
          )}
        </main>
        <StemPlayer />
        <VogueNavigator
          open={navigatorOpen}
          onOpenChange={setNavigatorOpen}
          crossRef={navigatorCrossRef}
        />
      </div>
      </PlayerProvider>
    </CartProvider>
  );
}
