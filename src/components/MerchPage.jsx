import { useCallback, useEffect, useRef, useState } from "react";
import { goBack, navigate } from "../hooks/useHashRoute.js";
import { MERCH_PRODUCTS, findMerchProduct } from "../data/merch.js";
import "./merch.css";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const quartOut = (t) => Math.pow(t - 1, 3) * (1 - t) + 1;
const quadInOut = (t) => {
  let x = t / 0.5;
  if (x < 1) return 0.5 * x * x;
  x -= 1;
  return -0.5 * (x * (x - 2) - 1);
};
const GLYPHS = Array.from(
  " !#$&%()*+0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuüvwxyz{|}~",
);

let shuffleId = 0;
function shuffle({ text = "", duration = 1, delay = 0, delayResolve = 0.2, fps = 30, onUpdate }) {
  const my = ++shuffleId;
  const chars = text.split("");
  const frame = 1000 / fps;
  const start = Date.now();
  let last = Date.now();

  const tick = () => {
    if (my !== shuffleId) return;
    if (Date.now() - last < frame) {
      requestAnimationFrame(tick);
      return;
    }
    last = Date.now();
    const D = (last - start) * 0.001 / duration;
    const O = quartOut(clamp01(D - delay));
    let k = clamp01(D - delay - delayResolve) / (1 - delayResolve);
    k = quadInOut(k);
    const shown = Math.round(O * text.length);
    const resolved = Math.round(k * text.length);
    let out = "";
    for (let i = 0; i < text.length; i++) {
      let c = chars[i];
      if (i >= shown) c = " ";
      if (c !== " " && i >= resolved) {
        c = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      out += c;
    }
    const done = O >= 1;
    if (done) out = text;
    if (onUpdate) onUpdate(out);
    if (!done) requestAnimationFrame(tick);
  };

  tick();
}

function bezier(x1, y1, x2, y2) {
  const A = (a, b) => 1 - 3 * b + 3 * a;
  const B = (a, b) => 3 * b - 6 * a;
  const C = (a) => 3 * a;
  const calc = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const slope = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const s = slope(t, x1, x2);
      if (!s) break;
      t -= (calc(t, x1, x2) - x) / s;
    }
    return calc(t, y1, y2);
  };
}

const ease = bezier(0.25, 0.1, 0.25, 1);

function wrapIndex(value, count) {
  let result = ((value % count) + count) % count;
  if (result >= count / 2) result -= count;
  return result;
}

function readStoredIndex(count) {
  try {
    const value = Number(localStorage.getItem("~vogueMerch"));
    if (!Number.isFinite(value)) return 0;
    return ((Math.round(value) % count) + count) % count;
  } catch {
    return 0;
  }
}

function BackLink({ onClick }) {
  const handleClick = (event) => {
    event.preventDefault();
    if (onClick) onClick();
    else goBack("/merch");
  };
  return (
    <a className="merch-back" href="#/merch" onClick={handleClick}>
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
              {images.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  className={
                    "merch-product__thumb" + (index === activeImage ? " is-active" : "")
                  }
                  onClick={() => setActiveImage(index)}
                  aria-label={`Показать фото ${index + 1}`}
                >
                  <img src={image} alt="" draggable="false" />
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
            <div className="merch-product__sizes" aria-label="Размеры">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={
                    "merch-product__size" + (selectedSize === size ? " is-selected" : "")
                  }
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

function MerchBackground() {
  const [videoSrc, setVideoSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const extensions = ["mp4", "webm", "mov", "m4v", "ogv"];
    (async () => {
      for (const extension of extensions) {
        const url = `/merch/merch.${extension}`;
        try {
          const response = await fetch(url, { method: "HEAD" });
          if (!cancelled && response.ok) {
            setVideoSrc(url);
            return;
          }
        } catch {
          // Try the next supported extension.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!videoSrc) return null;

  return (
    <div className="merch-background" aria-hidden="true">
      <video
        className="merch-background__video"
        src={videoSrc}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
      />
      <span className="merch-background__shade" />
    </div>
  );
}

function MerchCarousel({ items, initialIndex, onOpenProduct }) {
  const count = items.length;
  const reducedMotion = prefersReducedMotion();
  const [activeTitle, setActiveTitle] = useState(items[initialIndex]?.title || "");

  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const captionRef = useRef(null);
  const cardRefs = useRef([]);

  const posRef = useRef(initialIndex);
  const activeRef = useRef(initialIndex);
  const dragRef = useRef(null);
  const animRef = useRef(null);
  const suppressClickRef = useRef(false);
  const virtualIndicesRef = useRef(items.map((_, index) => index));

  const render = useCallback(() => {
    const cards = cardRefs.current;
    if (!cards.length) return;
    const vw = window.innerWidth;
    const off = vw * 0.4675;
    const virtualIndices = virtualIndicesRef.current;
    cards.forEach((card, index) => {
      if (!card) return;
      let virtual = virtualIndices[index];
      if (typeof virtual !== "number") virtual = index;
      let distance = virtual - posRef.current;
      while (distance < -1.5) {
        virtual += count;
        distance = virtual - posRef.current;
      }
      while (distance > 1.5) {
        virtual -= count;
        distance = virtual - posRef.current;
      }
      virtualIndices[index] = virtual;
      const absolute = Math.abs(distance);
      const scale =
        absolute <= 1
          ? 1 - absolute * 0.5
          : 0.5 - 0.15 * (absolute - 1);
      const x =
        absolute <= 1
          ? distance * off
          : Math.sign(distance) * (off + (absolute - 1) * vw * 0.3);
      const opacity =
        absolute <= 1
          ? 1 - absolute * 0.22
          : Math.max(0, 0.78 - (absolute - 1) * 1.56);
      card.style.transform = `translateX(${x}px) scale(${scale})`;
      card.style.opacity = String(opacity);
      card.style.zIndex = String(Math.round(10 - absolute * 4));
      card.classList.toggle("is-active", absolute < 0.5);
    });
  }, [count]);

  const runCaption = useCallback(
    (text) => {
      const caption = captionRef.current;
      if (!caption) return;
      if (reducedMotion) {
        caption.innerText = text;
        return;
      }
      shuffle({
        text,
        duration: 0.75,
        delay: 0,
        delayResolve: 0.2,
        fps: 30,
        onUpdate: (value) => {
          if (captionRef.current) captionRef.current.innerText = value;
        },
      });
    },
    [reducedMotion],
  );

  const goTo = useCallback(
    (target) => {
      const from = posRef.current;
      const startTime = performance.now();
      const duration = reducedMotion ? 300 : 750;
      const nextIndex = ((Math.round(target) % count) + count) % count;

      if (nextIndex !== activeRef.current) {
        activeRef.current = nextIndex;
        setActiveTitle(items[nextIndex]?.title || "");
        try {
          localStorage.setItem("~vogueMerch", String(nextIndex));
        } catch {
          // Ignore storage errors.
        }
        runCaption(items[nextIndex]?.title || "");
      }

      if (animRef.current) cancelAnimationFrame(animRef.current);
      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        posRef.current = from + (target - from) * ease(progress);
        render();
        if (progress < 1) {
          animRef.current = requestAnimationFrame(step);
        } else {
          animRef.current = null;
        }
      };
      animRef.current = requestAnimationFrame(step);
    },
    [count, items, reducedMotion, render, runCaption],
  );

  useEffect(() => {
    const initial = readStoredIndex(count);
    posRef.current = initial;
    activeRef.current = initial;
    setActiveTitle(items[initial]?.title || "");
    render();
    runCaption(items[initial]?.title || "");
    try {
      localStorage.setItem("~vogueMerch", String(initial));
    } catch {
      // Ignore storage errors.
    }

    const onKeyDown = (event) => {
      if (event.key === "ArrowRight") goTo(Math.round(posRef.current) + 1);
      if (event.key === "ArrowLeft") goTo(Math.round(posRef.current) - 1);
    };

    let wheelLock = 0;
    const onWheel = (event) => {
      const delta =
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      if (Math.abs(delta) < 6) return;
      if (Date.now() < wheelLock) return;
      wheelLock = Date.now() + 700;
      if (delta > 0) goTo(Math.round(posRef.current) + 1);
      else goTo(Math.round(posRef.current) - 1);
    };

    const onMouseMove = (event) => {
      const track = trackRef.current;
      if (!track) return;
      const rotateY = (event.clientX - window.innerWidth / 2) / 150;
      const rotateX = (window.innerHeight / 2 - event.clientY) / 150;
      track.style.transform = `rotateY(${rotateY}deg) rotateX(${rotateX}deg)`;
    };

    const onResize = () => render();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("resize", onResize);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
    };
  }, [count, items, goTo, render, runCaption]);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (dragRef.current) return;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    const cardElement = event.target?.closest?.(".merch-card");
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      p: posRef.current,
      moved: false,
      dx: 0,
      productId: cardElement?.getAttribute("data-product-id") || null,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail on some devices; dragging still works.
    }
    event.currentTarget.classList.add("is-dragging");
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    drag.dx = dx;
    posRef.current = drag.p - dx / (window.innerWidth * 0.4675);
    render();
  };

  const handlePointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    event.currentTarget.classList.remove("is-dragging");
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore release errors.
    }

    const dx = drag.moved ? drag.dx : 0;
    const raw = drag.p - dx / (window.innerWidth * 0.4675);
    let target = Math.round(raw);
    if (drag.moved && Math.abs(raw - drag.p) > 0.12 && target === Math.round(drag.p)) {
      target += Math.sign(raw - drag.p);
    }
    if (!drag.moved || Math.abs(dx) < 4) {
      target = Math.round(drag.p);
    }

    posRef.current = raw;
    render();
    suppressClickRef.current = drag.moved;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 160);
    goTo(target);

    if (!drag.moved && drag.productId && onOpenProduct) {
      const product = items.find((item) => item.id === drag.productId);
      if (product) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 250);
        onOpenProduct(product);
      }
    }
  };

  const handleCardClick = (event, product) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (onOpenProduct) onOpenProduct(product);
  };

  return (
    <div
      ref={stageRef}
      className="merch-carousel"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div ref={trackRef} className="merch-track">
        {items.map((product, index) => (
          <button
            key={product.id}
            type="button"
            className="merch-card"
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
            data-product-id={product.id}
            onClick={(event) => handleCardClick(event, product)}
            aria-label={product.title}
          >
            <div className="merch-card__media">
              <img
                className="merch-card__image"
                src={product.images?.[0] || product.image}
                alt={product.title}
                draggable="false"
              />
              <span className="merch-card__overlay" aria-hidden="true">
                <span className="merch-card__buy">BUY</span>
              </span>
            </div>
          </button>
        ))}
      </div>
      <div className="merch-caption">
        <h3 ref={captionRef} aria-live="polite" aria-label={activeTitle} />
      </div>
      <button
        type="button"
        className="merch-zone merch-zone--prev"
        onClick={() => goTo(Math.round(posRef.current) - 1)}
        aria-label="Предыдущий"
      />
      <button
        type="button"
        className="merch-zone merch-zone--next"
        onClick={() => goTo(Math.round(posRef.current) + 1)}
        aria-label="Следующий"
      />
      <div className="merch-dot" aria-hidden="true" />
    </div>
  );
}

export default function MerchPage({ route }) {
  const isProduct = route?.type === "merch-product";
  const product = isProduct ? findMerchProduct(route.slug) : null;
  const selectedIdRef = useRef(product?.id || MERCH_PRODUCTS[0]?.id || null);
  const [phase, setPhase] = useState("idle");
  const actionRef = useRef(null);
  const transitionTimerRef = useRef(0);
  const reducedMotion = prefersReducedMotion();
  const fadeDuration = reducedMotion ? 0 : 500;

  useEffect(() => {
    if (isProduct && product) selectedIdRef.current = product.id;
  }, [isProduct, product]);

  useEffect(() => {
    return () => {
      window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const startTransition = useCallback(
    (action) => {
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
    },
    [fadeDuration, phase],
  );

  useEffect(() => {
    if (phase !== "wait") return undefined;
    const action = actionRef.current;
    if (!action) return undefined;
    const ready =
      action.kind === "open"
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

  const openProduct = useCallback(
    (nextProduct) => {
      selectedIdRef.current = nextProduct.id;
      startTransition({
        kind: "open",
        productId: nextProduct.id,
        run: () => navigate(`/merch/${nextProduct.slug}`),
      });
    },
    [startTransition],
  );

  const backToMerch = useCallback(() => {
    startTransition({
      kind: "back",
      run: () => goBack("/merch"),
    });
  }, [startTransition]);

  const initialIndex = Math.max(
    0,
    MERCH_PRODUCTS.findIndex((item) => item.id === selectedIdRef.current),
  );

  return (
    <>
      {isProduct ? (
        <MerchProductView product={product} onBack={backToMerch} />
      ) : (
        <div className="merch-page">
          <MerchBackground />
          <MerchCarousel
            items={MERCH_PRODUCTS}
            initialIndex={initialIndex}
            onOpenProduct={openProduct}
          />
        </div>
      )}
      <div className={`merch-transition is-${phase}`} aria-hidden="true" />
    </>
  );
}
