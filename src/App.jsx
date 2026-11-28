import Header from "./components/Header.jsx";
import Home from "./components/Home.jsx";
import Player from "./components/Player.jsx";
import BestTracksPage from "./components/BestTracksPage.jsx";
import YearPage from "./components/YearPage.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { useHashRoute } from "./hooks/useHashRoute.js";

export default function App() {
  const route = useHashRoute();
  const shellClass = route.type === "home" ? "app-shell page-home" : "app-shell";

  return (
    <PlayerProvider>
      <div className={shellClass}>
        <Header route={route} />
        <main>
          {route.type === "home" ? (
            <Home />
          ) : route.type === "best" ? (
            <BestTracksPage />
          ) : (
            <YearPage year={route.year} />
          )}
        </main>
        <Player />
      </div>
    </PlayerProvider>
  );
}
