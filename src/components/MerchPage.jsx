import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { goBack, navigate } from "../hooks/useHashRoute.js";
import { MERCH_PRODUCTS, findMerchProduct } from "../data/merch.js";
import "./merch.css";

const CARD_MOVE_MS = 1100;
const SCRAMBLE_MS = CARD_MOVE_MS;
const FADE_MS = 500;
const GLYPHS = Array.from("ABCDEFGHKMNRSTWXZ0123456789");

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function MerchBackground() {
  const videoRef = useRef(null);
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

  return (
    <div className="merch-background" aria-hidden="true">
      <video
        ref={videoRef}
        className="merch-background__video"
        src="/covers/merch.mp4"
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
        onPlaying={() => setBlocked(false)}
        onError={() => setBlocked(false)}
      />
      <span className="merch-background__shade" />
    </div>
  );
}

function ScrambleTitle({ text, token }) {
  const titleRef = useRef(null);
  const letterRefs = useRef([]);
  const glyphRefs = useRef([]);
  const rafRef = useRef(0);
  const chars = Array.from(text);

  useLayoutEffect(() => {
    // Split the title into words so they can be decoded one after another,
    // from left to right. Spaces are kept as layout placeholders only.
    const words = [];
    let currentWord = [];
    chars.forEach((char, index) => {
      if (char === " ") {
        if (currentWord.length) {
          words.push(currentWord);
          currentWord = [];
        }
        return;
      }
      const el = letterRefs.current[index];
      const gl = glyphRefs.current[index];
      if (el && gl) currentWord.push({ index, char, el, gl });
    });
    if (currentWord.length) words.push(currentWord);

    const letters = words.flat();

    const reset = () => {
      letters.forEach(({ char, el, gl }) => {
        el.style.opacity = "1";
        el.style.transform = "none";
        gl.textContent = char;
      });
    };

    cancelAnimationFrame(rafRef.current);
    if (!token || prefersReducedMotion()) {
      reset();
      return undefined;
    }

    const title = titleRef.current;
    if (!title || letters.length === 0) return undefined;

    letters.forEach(({ el }) => {
      el.style.opacity = "0";
      el.style.transform = "none";
    });

    // Each word is decoded independently, from its centre to its edges.
    // Words are handled strictly in order: the next one starts only after
    // the previous one is fully decoded. While a word waits, its glyphs
    // keep changing on every random tick.
    const titleRect = title.getBoundingClientRect();
    const centerX = titleRect.left + titleRect.width / 2;
    // Split the total scramble time across the words so the whole title is
    // decoded exactly when the carousel card finishes its move.
    const wordDuration = SCRAMBLE_MS / Math.max(1, words.length);
    const fixDuration = wordDuration * 0.42;
    let wordOffset = 0;
    for (const wordLetters of words) {
      const visibleCount = wordLetters.length;
      const distances = wordLetters.map((_, k) => (
        Math.abs(k + 0.5 - visibleCount / 2) - 0.5
      ));
      const maxDistance = Math.max(0, ...distances);
      const step = maxDistance > 0 ? (wordDuration - fixDuration) / maxDistance : 0;
      wordLetters.forEach((item, k) => {
        const rect = item.el.getBoundingClientRect();
        const letterCenter = rect.left + rect.width / 2;
        item.shift = centerX - letterCenter;
        item.startAt = wordOffset + distances[k] * step;
        item.fixAt = item.startAt + fixDuration;
      });
      wordOffset += wordDuration;
    }
    const totalDuration = wordOffset;

    const start = performance.now();
    let lastRandom = 0;
    let done = false;
    let fallback = 0;

    const finish = () => {
      if (done) return;
      done = true;
      reset();
    };

    const tick = (now) => {
      const elapsed = now - start;
      const randomTick = now - lastRandom >= 16;
      if (randomTick) lastRandom = now;
      let allFixed = true;

      for (const item of letters) {
        if (elapsed >= item.fixAt) {
          item.el.style.opacity = "1";
          item.el.style.transform = "none";
          item.gl.textContent = item.char;
          continue;
        }
        allFixed = false;
        if (randomTick) {
          item.gl.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        if (elapsed < item.startAt) {
          // Keep not-yet-decoded letters visible and clustered at the centre,
          // so every word is filled with scrambling glyphs from the start.
          item.el.style.opacity = "1";
          item.el.style.transform = `translateX(${item.shift.toFixed(2)}px)`;
          continue;
        }
        const local = Math.min(1, Math.max(0, (elapsed - item.startAt) / fixDuration));
        const eased = 1 - Math.pow(1 - local, 3);
        item.el.style.opacity = String(Math.min(1, local * 3.5));
        item.el.style.transform = `translateX(${(item.shift * (1 - eased)).toFixed(2)}px)`;
      }

      if (elapsed >= totalDuration || allFixed) {
        finish();
        rafRef.current = 0;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    // Guarantees the final title even when animation frames are throttled.
    fallback = window.setTimeout(() => {
      cancelAnimationFrame(rafRef.current);
      finish();
    }, totalDuration + 180);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(fallback);
    };
  }, [text, token]);

  return (
    <h2 ref={titleRef} className="merch-title" aria-label={text} aria-live="polite">
      {chars.map((char, index) => (
        <span
          key={`${char}:${index}`}
          className={`merch-title__char${char === " " ? " is-space" : ""}`}
          ref={(element) => {
            letterRefs.current[index] = element;
          }}
          aria-hidden="true"
        >
          <span className="merch-title__sizer">{char === " " ? "\u00A0" : char}</span>
          {char !== " " ? (
            <span
              className="merch-title__glyph"
              ref={(element) => {
                glyphRefs.current[index] = element;
              }}
            >
              {char}
            </span>
          ) : null}
        </span>
      ))}
    </h2>
  );
}

function calculateMetrics(width, height) {
  if (!width || !height) return { card: 320, step: 400 };
  const mobile = width < 640;
  const card = mobile
    ? width * 0.65
    : Math.min(height * 0.52, width * 0.8);
  const step = mobile ? width * 0.58 : width / 2;
  return { card, step };
}

function MerchCard({
  product,
  offset,
  step,
  dragging,
  isActive,
  onSelect,
}) {
  const distance = Math.abs(offset);
  // Matches the reference carousel: the center card is full size, the direct
  // neighbors sit at half size, and cards two steps away collapse to zero.
  const scale = distance <= 1
    ? 1 - distance * 0.5
    : Math.max(0, 0.5 * (2 - distance));
  const opacity = Math.max(0, 1 - distance / 3);
  const transform =
    `translate(-50%, -50%) translateX(${(offset * step).toFixed(2)}px) `
    + `scale(${scale.toFixed(3)})`;
  const image = product.images?.[0];

  const handleClick = (event) => {
    event.preventDefault();
    onSelect(event, product);
  };

  return (
    <a
      className={`merch-card${isActive ? " is-active" : ""}`}
      href={`#/merch/${product.slug}`}
      onClick={handleClick}
      onDragStart={(event) => event.preventDefault()}
      style={{
        transform,
        opacity,
        zIndex: Math.round(20 - Math.min(distance, 2) * 5),
        transition: dragging
          ? "none"
          : `transform ${CARD_MOVE_MS}ms ease, opacity ${CARD_MOVE_MS}ms ease`,
      }}
      aria-label={`${product.title} — Купить`}
      aria-current={isActive ? "true" : undefined}
      tabIndex={isActive ? 0 : -1}
      data-product-id={product.id}
    >
      <div className="merch-card__media">
        {image ? (
          <img
            className="merch-card__image"
            src={image}
            alt={product.title}
            draggable="false"
            onDragStart={(event) => event.preventDefault()}
          />
        ) : null}
        <span className="merch-card__overlay" aria-hidden="true">
          <span className="merch-card__buy">Купить</span>
        </span>
      </div>
    </a>
  );
}

function MerchCarousel({ initialProductId, onOpenProduct }) {
  const count = MERCH_PRODUCTS.length;
  const initialIndex = Math.max(
    0,
    MERCH_PRODUCTS.findIndex((item) => item.id === initialProductId),
  );
  const viewportRef = useRef(null);
  const [metrics, setMetrics] = useState(() => calculateMetrics(
    typeof window !== "undefined" ? window.innerWidth : 0,
    typeof window !== "undefined" ? window.innerHeight : 0,
  ));
  const [position, setPosition] = useState(initialIndex);
  const [dragDx, setDragDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [titleIndex, setTitleIndex] = useState(initialIndex);
  const [titleToken, setTitleToken] = useState(0);

  const positionRef = useRef(initialIndex);
  const metricsRef = useRef(metrics);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const lockRef = useRef(false);
  const lockTimerRef = useRef(0);

  const activeIndex = ((Math.round(position) % count) + count) % count;
  const lastActiveRef = useRef(activeIndex);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      const next = calculateMetrics(width, height);
      setMetrics((current) => (
        Math.abs(current.card - next.card) < 0.01 && Math.abs(current.step - next.step) < 0.01
          ? current
          : next
      ));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(lockTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (lastActiveRef.current === activeIndex) return;
    lastActiveRef.current = activeIndex;
    setTitleIndex(activeIndex);
    setTitleToken((value) => value + 1);
  }, [activeIndex]);

  const lockInteractions = useCallback((duration) => {
    lockRef.current = true;
    window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => {
      lockRef.current = false;
    }, duration);
  }, []);

  const stepBy = useCallback((direction) => {
    if (lockRef.current) return;
    setPosition((value) => Math.round(value) + direction);
    lockInteractions(prefersReducedMotion() ? 150 : CARD_MOVE_MS + 60);
  }, [lockInteractions]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 1) return;
      event.preventDefault();
      if (Math.abs(delta) < 4) return;
      stepBy(delta > 0 ? 1 : -1);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [stepBy]);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (lockRef.current) return;
    const cardElement = event.target?.closest?.(".merch-card");
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
      axis: null,
      startPos: positionRef.current,
      productId: cardElement?.getAttribute("data-product-id") || null,
      dx: 0,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail on some touch devices; dragging still works.
    }
    event.currentTarget.classList.add("is-dragging");
    setDragDx(0);
    setDragging(true);
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (drag.pointerType === "touch" && !drag.axis) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
        dragRef.current = null;
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 250);
        setDragging(false);
        event.currentTarget.classList.remove("is-dragging");
        return;
      }
      if (Math.abs(dx) > 6) drag.axis = "x";
    }

    if (Math.abs(dx) > 6) drag.moved = true;
    drag.dx = dx;
    setDragDx(dx);
  };

  const finishDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    event.currentTarget.classList.remove("is-dragging");
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore release errors.
    }
    const cancelled = event.type === "pointercancel";
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 160);
    }
    const dx = drag.moved ? drag.dx : 0;
    const raw = drag.startPos - dx / metricsRef.current.step;
    setDragDx(0);
    setDragging(false);
    setPosition(Math.round(raw));
    lockInteractions(prefersReducedMotion() ? 150 : CARD_MOVE_MS + 60);

    // The pointer is captured by the carousel, so a native click can target
    // the carousel instead of the card. Open the pressed card on pointerup
    // when the gesture was a clean click.
    if (!cancelled && !drag.moved && drag.productId) {
      const product = MERCH_PRODUCTS.find((item) => item.id === drag.productId);
      if (product) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 250);
        onOpenProduct(product);
      }
    }
  };

  const handleCardSelect = (event, product) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    onOpenProduct(product);
  };

  const visualPosition = position - dragDx / metricsRef.current.step;
  const currentTitle = MERCH_PRODUCTS[titleIndex]?.title || "";
  const activeVirtualIndex = Math.round(position);
  // A linear window of virtual indices around the current position. Cards
  // move one step left or right only; hidden cards at |offset| > 2 enter and
  // leave outside the viewport, so no card crosses the whole carousel.
  const windowCenter = Math.round(visualPosition);
  const virtualSlots = [];
  for (let virtualIndex = windowCenter - 3; virtualIndex <= windowCenter + 3; virtualIndex += 1) {
    const productIndex = ((virtualIndex % count) + count) % count;
    virtualSlots.push({ virtualIndex, product: MERCH_PRODUCTS[productIndex] });
  }

  return (
    <div
      ref={viewportRef}
      className="merch-carousel"
      style={{ "--merch-card-size": `${metrics.card}px` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <ScrambleTitle text={currentTitle} token={titleToken} />
      <div className="merch-carousel__track">
        {virtualSlots.map(({ virtualIndex, product }) => (
          <MerchCard
            key={virtualIndex}
            product={product}
            offset={virtualIndex - visualPosition}
            step={metrics.step}
            dragging={dragging}
            isActive={virtualIndex === activeVirtualIndex}
            onSelect={handleCardSelect}
          />
        ))}
      </div>
    </div>
  );
}

function BackLink({ fallback = "/merch", href = "#/merch", onClick }) {
  const handleClick = (event) => {
    event.preventDefault();
    if (onClick) onClick();
    else goBack(fallback);
  };
  return (
    <a className="merch-back" href={href} onClick={handleClick}>
      BACK
    </a>
  );
}

function MerchProductView({ product, onBack }) {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);

  if (!product) {
    return (
      <section className="merch-product merch-product--empty">
        <p className="merch-product__empty">Product not found.</p>
      </section>
    );
  }

  const images = product.images?.length ? product.images : [];
  const currentImage = images[activeImage] || images[0];

  return (
    <div className="merch-product-root">
      <BackLink onClick={onBack} />
      <section className="merch-product" aria-labelledby="merch-product-title">
        <div className="merch-product__gallery">
          <div className="merch-product__main">
            {currentImage ? (
              <img
                className="merch-product__image"
                src={currentImage}
                alt={product.title}
                draggable="false"
              />
            ) : null}
          </div>
          {images.length > 1 ? (
            <div className="merch-product__thumbs">
              {images.map((src, index) => (
                <button
                  type="button"
                  key={`${src}:${index}`}
                  className={`merch-product__thumb${index === activeImage ? " is-active" : ""}`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={src} alt="" draggable="false" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="merch-product__details">
          <p className="merch-product__category">{product.category}</p>
          <h1 id="merch-product-title" className="merch-product__title">
            {product.title}
          </h1>
          <p className="merch-product__description">{product.description}</p>

          {product.sizes?.length ? (
            <div className="merch-product__sizes" role="group" aria-label="Size">
              {product.sizes.map((size) => (
                <button
                  type="button"
                  key={size}
                  className={`merch-product__size${selectedSize === size ? " is-selected" : ""}`}
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={selectedSize === size}
                >
                  {size}
                </button>
              ))}
            </div>
          ) : null}

          <div className="merch-product__purchase">
            <span className="merch-product__purchase-label">
              {product.purchase?.label || "COMING SOON"}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function MerchPage({ route }) {
  const isProduct = route?.type === "merch-product";
  const product = isProduct ? findMerchProduct(route.slug) : null;
  const selectedIdRef = useRef(product?.id || null);
  const [phase, setPhase] = useState("idle");
  const actionRef = useRef(null);
  const transitionTimerRef = useRef(0);
  const reducedMotion = prefersReducedMotion();
  const fadeDuration = reducedMotion ? 0 : FADE_MS;

  useEffect(() => {
    if (isProduct && product) selectedIdRef.current = product.id;
  }, [isProduct, product]);

  useEffect(() => {
    return () => {
      window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const startTransition = useCallback((action) => {
    if (phase !== "idle") return;
    if (fadeDuration === 0) {
      action.run();
      return;
    }
    actionRef.current = action;
    setPhase("out");
    window.clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = window.setTimeout(() => {
      setPhase("wait");
      action.run();
    }, fadeDuration);
  }, [fadeDuration, phase]);

  useEffect(() => {
    if (phase !== "wait") return undefined;
    const action = actionRef.current;
    if (!action) return undefined;
    const ready = action.kind === "open"
      ? isProduct && product?.id === action.productId
      : !isProduct;
    if (!ready) return undefined;
    setPhase("in");
    return undefined;
  }, [phase, isProduct, product, route?.type, route?.slug]);

  useEffect(() => {
    if (phase !== "in") return undefined;
    const timer = window.setTimeout(() => {
      actionRef.current = null;
      setPhase("idle");
    }, fadeDuration);
    return () => window.clearTimeout(timer);
  }, [phase, fadeDuration]);

  const openProduct = useCallback((nextProduct) => {
    selectedIdRef.current = nextProduct.id;
    startTransition({
      kind: "open",
      productId: nextProduct.id,
      run: () => navigate(`/merch/${nextProduct.slug}`),
    });
  }, [startTransition]);

  const backToMerch = useCallback(() => {
    startTransition({
      kind: "back",
      run: () => goBack("/merch"),
    });
  }, [startTransition]);

  return (
    <>
      {isProduct ? (
        <MerchProductView product={product} onBack={backToMerch} />
      ) : (
        <div className="merch-page">
          <MerchBackground />
          <MerchCarousel
            initialProductId={selectedIdRef.current}
            onOpenProduct={openProduct}
          />
        </div>
      )}
      <div
        className={`merch-transition is-${phase}`}
        aria-hidden="true"
      />
    </>
  );
}
