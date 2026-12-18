import { useEffect, useState } from "react";

const LANDSCAPE_QUERY = "(orientation: landscape)";

export default function Home() {
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(LANDSCAPE_QUERY).matches
      : false
  );

  useEffect(() => {
    const mql = window.matchMedia(LANDSCAPE_QUERY);
    const onChange = (event) => setIsLandscape(event.matches);
    setIsLandscape(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return (
    <section className="home home--full-photo">
      <img
        className="home-full-photo"
        src={isLandscape ? "/covers/av3.jpg" : "/covers/av3_mobile.jpg"}
        alt=""
      />
    </section>
  );
}
