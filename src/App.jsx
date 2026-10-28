import Header from "./components/Header.jsx";
import Home from "./components/Home.jsx";
import Player from "./components/Player.jsx";
import YearPage from "./components/YearPage.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";
import { useHashRoute } from "./hooks/useHashRoute.js";

export default function App() {
  const route = useHashRoute();

  return (
    <PlayerProvider>
      <div className="app-shell">
        <Header route={route} />
        <main>
          {route.type === "home" ? <Home /> : <YearPage year={route.year} />}
        </main>
        <Player />
      </div>
    </PlayerProvider>
  );
}
