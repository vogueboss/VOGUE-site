import { useCallback, useEffect, useRef, useState } from "react";
import { navigate } from "../hooks/useHashRoute.js";
import "./home.css";

const TILES = [
  {
    id: "music",
    label: "MUSIC",
    href: "/music",
    src: "/covers/main_music.mp4",
    preload: "auto",
    className: "cinema-tile--music",
  },
  {
    id: "merch",
    label: "MERCH",
    href: "/merch",
    src: "/covers/main_merch.mp4",
    preload: "metadata",
    className: "cinema-tile--merch",
  },
  {
    id: "tour",
    label: "TOUR",
    href: "/tour",
    src: "/covers/main_tour.mp4",
    preload: "metadata",
    className: "cinema-tile--tour",
  },
];

function CinemaTile({ tile }) {
  const [active, setActive] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const videoRef = useRef(null);

  // The overlay follows the current mouse position only: it shows while the
  // mouse pointer is inside the tile and hides as soon as the pointer leaves.
  const handlePointerEnter = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(true);
  }, []);

  const handlePointerLeave = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(false);
  }, []);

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

  // Play only while the tile is on screen so the three decoders do not run at
  // the same time when they are stacked below the fold.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (typeof IntersectionObserver !== "function") {
      tryPlay();
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) tryPlay();
          else video.pause();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [tryPlay]);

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

  const handleClick = useCallback(
    (event) => {
      event.preventDefault();
      navigate(tile.href);
    },
    [tile.href],
  );

  return (
    <a
      className={`cinema-tile ${tile.className}${active ? " is-active" : ""}`}
      href={`#${tile.href}`}
      aria-label={`Открыть раздел ${tile.label}`}
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <video
        ref={videoRef}
        className="cinema-tile__video"
        src={tile.src}
        muted
        loop
        playsInline
        autoPlay
        preload={tile.preload}
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => setBlocked(false)}
        onError={() => setBlocked(false)}
      />
      <span className="cinema-tile__shade" aria-hidden="true" />
      <span className="cinema-tile__label" aria-hidden="true">
        {tile.label}
      </span>
    </a>
  );
}

export default function Home() {
  return (
    <section className="cinema-home" aria-label="VOGUE">
      {TILES.map((tile) => (
        <CinemaTile key={tile.id} tile={tile} />
      ))}
    </section>
  );
}
