import { useEffect, useRef, useState } from "react";
import TraumatizedScramble from "./TraumatizedScramble.jsx";

const LANDSCAPE_QUERY = "(orientation: landscape)";

const HERO_SIZES = "calc(100vw - 30px)";
const AV2_AVIF_SRCSET =
  "/covers/av2-1280.avif 1280w, /covers/av2-1920.avif 1920w, /covers/av2-2560.avif 2560w, /covers/av2-3840.avif 3840w";
const AV2_WEBP_SRCSET =
  "/covers/av2-1280.webp 1280w, /covers/av2-1920.webp 1920w, /covers/av2-2560.webp 2560w, /covers/av2-3840.webp 3840w";
const AV3_AVIF_SRCSET =
  "/covers/av3_mobile-640.avif 640w, /covers/av3_mobile-900.avif 900w, /covers/av3_mobile-1200.avif 1200w";
const AV3_WEBP_SRCSET =
  "/covers/av3_mobile-640.webp 640w, /covers/av3_mobile-900.webp 900w, /covers/av3_mobile-1200.webp 1200w";

// A stalled or failed network request must not keep the cover hidden forever.
const STALL_TIMEOUT_MS = 12000;

export default function Home({ onPhotoReady, scrambleStartToken = 0, scrambleDelay = 300 }) {
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(LANDSCAPE_QUERY).matches
      : false
  );
  const [loadState, setLoadState] = useState("loading");
  const [useFallback, setUseFallback] = useState(false);
  const imgRef = useRef(null);
  const reportedRef = useRef(false);
  const stallTimerRef = useRef(null);

  useEffect(() => {
    const mql = window.matchMedia(LANDSCAPE_QUERY);
    const onChange = (event) => setIsLandscape(event.matches);
    setIsLandscape(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // The selected orientation changed: the browser loads another source, so
  // hide the old one until the new one is decoded.
  useEffect(() => {
    setLoadState("loading");
    setUseFallback(false);
  }, [isLandscape]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return undefined;

    let cancelled = false;

    const reportReady = () => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      onPhotoReady?.();
    };

    const showLoaded = () => {
      if (cancelled) return;
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
      setLoadState("loaded");
      reportReady();
    };

    const showError = () => {
      if (cancelled) return;
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
      setLoadState("error");
      reportReady();
    };

    // Wait for the decode step so the cover never appears half-drawn.
    const revealAfterDecode = () => {
      if (cancelled) return;
      if (typeof img.decode === "function") {
        img.decode().then(showLoaded).catch(() => {
          if (cancelled) return;
          if (img.complete && img.naturalWidth > 0) showLoaded();
          else showError();
        });
      } else if (img.complete && img.naturalWidth > 0) {
        showLoaded();
      } else {
        showError();
      }
    };

    const onLoad = () => revealAfterDecode();
    const onError = () => {
      if (cancelled) return;
      if (!useFallback) {
        // AVIF/WebP failed or is unsupported: switch to the plain image.
        setLoadState("loading");
        setUseFallback(true);
        return;
      }
      showError();
    };

    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);

    if (img.complete && img.naturalWidth > 0) {
      revealAfterDecode();
    } else if (img.complete && img.getAttribute("src")) {
      onError();
    }

    stallTimerRef.current = window.setTimeout(() => {
      if (cancelled) return;
      if (!useFallback) {
        setLoadState("loading");
        setUseFallback(true);
      } else {
        showError();
      }
    }, STALL_TIMEOUT_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
    };
  }, [isLandscape, useFallback, onPhotoReady]);

  const fallbackSrc = isLandscape ? "/covers/av2-fallback.jpg" : "/covers/av3_mobile.jpg";
  const photo = (
    <img
      ref={imgRef}
      className={`home-full-photo home-full-photo--${loadState}`}
      src={fallbackSrc}
      alt=""
      width={isLandscape ? 5060 : 1200}
      height={isLandscape ? 2424 : 1600}
      fetchPriority="high"
      decoding="async"
      draggable={false}
    />
  );

  return (
    <section className="home home--full-photo">
      <div className="home-picture">
        {useFallback ? (
          photo
        ) : (
          <picture>
            <source
              media="(orientation: landscape) and (max-height: 500px) and (max-width: 1199px)"
              type="image/webp"
              srcSet="/covers/mobile_4_1.webp"
              sizes={HERO_SIZES}
              width={3198}
              height={798}
            />
            <source
              media="(orientation: portrait) and (max-width: 1199px) and (max-aspect-ratio: 5/8)"
              type="image/webp"
              srcSet="/covers/mobile_9_16.webp"
              sizes={HERO_SIZES}
              width={1440}
              height={2556}
            />
            <source
              media="(orientation: portrait) and (max-width: 1199px)"
              type="image/webp"
              srcSet="/covers/mobile_4_5.webp"
              sizes={HERO_SIZES}
              width={2046}
              height={2558}
            />
            <source type="image/avif" srcSet={AV2_AVIF_SRCSET} sizes={HERO_SIZES} />
            <source type="image/webp" srcSet={AV2_WEBP_SRCSET} sizes={HERO_SIZES} />
            {photo}
          </picture>
        )}
        <div className="trauma-shade" aria-hidden="true" />
        <div className="trauma-block">
          <TraumatizedScramble
            startToken={scrambleStartToken}
            startDelay={scrambleDelay}
          />
          <span className="trauma-subtitle">ALBUM · 2026 · 6 TRACKS</span>
          <a
            className="trauma-cta"
            href="#/2026"
            aria-label="LISTEN TO THE DARKNESS — альбом TRAUMATIZED 2026"
          >
            <span className="trauma-cta__text">LISTEN TO THE DARKNESS</span>{"  "}
            <span className="trauma-cta__arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
