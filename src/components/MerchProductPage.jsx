import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { goBack } from "../hooks/useHashRoute.js";
import { useCart } from "../context/CartContext.jsx";
import { shuffle } from "../utils/scramble.js";
import "./merch-product.css";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function normalizeSize(size) {
  if (typeof size === "string") {
    return { label: size, state: "available" };
  }
  return {
    label: size?.label || size?.value || "",
    state: size?.state || size?.status || "available",
  };
}

function BackLink({ onClick }) {
  const handleClick = (event) => {
    event.preventDefault();
    if (onClick) onClick();
    else goBack("/merch");
  };
  return (
    <a className="merch-product-back" href="#/merch" onClick={handleClick}>
      BACK
    </a>
  );
}

export default function MerchProductPage({ product, onBack }) {
  const reducedMotion = prefersReducedMotion();
  const title = product?.title || "";
  const number = product?.number || "—";
  const category = product?.category || "";
  const season = product?.season || "—";
  const specs = Array.isArray(product?.specs) ? product.specs : [];
  const sizes = Array.isArray(product?.sizes) ? product.sizes.map(normalizeSize) : [];
  const views = useMemo(() => {
    if (Array.isArray(product?.views) && product.views.length) {
      return product.views;
    }
    if (product?.views && typeof product.views === "object") {
      return [
        { label: "FRONT", src: product.views.front },
        { label: "LEFT", src: product.views.left },
        { label: "BACK", src: product.views.back },
        { label: "RIGHT", src: product.views.right },
      ].filter((view) => view.src);
    }
    const fallback = product?.cover || product?.images?.[0] || product?.image;
    return fallback ? [{ label: "FRONT", src: fallback }] : [];
  }, [product]);
  const cta = product?.cta || product?.purchase?.label || "ADD TO BAG";
  const hasRotation = views.length === 4;
  const price = typeof product?.price === "number" ? product.price : null;

  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [sizeHint, setSizeHint] = useState(false);
  const [dragging, setDragging] = useState(false);
  const addLockRef = useRef(false);
  const dragRef = useRef(null);

  const formatPrice = useCallback((value) => {
    if (typeof value !== "number") return "—";
    return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
  }, []);

  const [selectedSize, setSelectedSize] = useState(
    sizes.find((size) => size.state === "selected")?.label ||
      sizes.find((size) => size.state !== "out")?.label ||
      null,
  );

  const handleAddToBag = useCallback(() => {
    if (addLockRef.current) return;
    const requiresSize = sizes.length > 0;
    if (requiresSize && !selectedSize) {
      setSizeHint(true);
      window.setTimeout(() => setSizeHint(false), 2000);
      return;
    }
    addLockRef.current = true;
    addItem(product, { size: selectedSize, quantity: 1 });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
    window.setTimeout(() => {
      addLockRef.current = false;
    }, 400);
  }, [addItem, product, selectedSize, sizes.length]);

  const [missingImage, setMissingImage] = useState(null);
  const [ready, setReady] = useState(false);

  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const viewRef = useRef(null);
  const viewImagesRef = useRef([]);
  const stepRef = useRef(0);
  const lockRef = useRef(0);
  const touchStartRef = useRef(null);

  const mod4 = (value) => ((value % 4) + 4) % 4;

  const rotate = useCallback(
    (direction) => {
      if (!hasRotation) return;
      const images = viewImagesRef.current;
      if (!images.length) return;

      const previous = mod4(stepRef.current);
      stepRef.current += direction;
      const current = mod4(stepRef.current);

      images.forEach((image) => {
        if (image) image.className = "";
      });

      if (images[previous]) {
        images[previous].className = direction > 0 ? "outL" : "outR";
      }

      const nextImage = images[current];
      if (nextImage) {
        nextImage.style.transition = "none";
        nextImage.className = direction > 0 ? "outR" : "outL";
        // Force the browser to apply the starting state before animating.
        nextImage.offsetWidth;
        nextImage.style.transition = "";
        nextImage.className = "on";
      }

      if (viewRef.current) {
        const viewText = `View — ${views[current].label}`;
        if (reducedMotion) {
          viewRef.current.innerText = viewText;
        } else {
          shuffle({
            text: viewText,
            duration: 0.7,
            delayResolve: 0.2,
            fps: 30,
            onUpdate: (value) => {
              if (viewRef.current) viewRef.current.innerText = value;
            },
          });
        }
      }

      if (stageRef.current) {
        stageRef.current.setAttribute(
          "aria-label",
          `${title}, view: ${views[current].label}`,
        );
      }
    },
    [hasRotation, title, views, reducedMotion],
  );

  useEffect(() => {
    setMissingImage(null);
    setReady(false);
  }, [product?.id]);

  // Preload all four views; reveal the mannequin once the first image loads.
  useEffect(() => {
    let cancelled = false;
    views.forEach((view, index) => {
      const image = new Image();
      const handleLoad = () => {
        if (cancelled) return;
        if (index === 0) setReady(true);
      };
      const handleError = () => {
        if (cancelled) return;
        if (index === 0) {
          setMissingImage(view.src);
          console.error(`MERCH image failed to load: ${view.src}`);
        }
      };
      image.onload = handleLoad;
      image.onerror = handleError;
      image.src = view.src;
      if (image.complete && image.naturalWidth > 0) {
        handleLoad();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [views]);

  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.innerText = title;
      if (!reducedMotion) {
        shuffle({
          text: title,
          duration: 1,
          delayResolve: 0.2,
          fps: 30,
          onUpdate: (value) => {
            if (titleRef.current) titleRef.current.innerText = value;
          },
        });
      }
    }
    if (viewRef.current) {
      viewRef.current.innerText = `View — ${views[0]?.label || "FRONT"}`;
    }
  }, [title, views, reducedMotion]);

  useEffect(() => {
    const onWheel = (event) => {
      if (!hasRotation) return;
      if (window.innerWidth <= 760) return;
      if (Math.abs(event.deltaY) < 4) return;
      if (Date.now() < lockRef.current) return;
      event.preventDefault();
      lockRef.current = Date.now() + 650;
      rotate(event.deltaY > 0 ? 1 : -1);
    };

    const onKeyDown = (event) => {
      if (!hasRotation) return;
      const target = event.target;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (["ArrowDown", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        rotate(1);
      }
      if (["ArrowUp", "ArrowLeft"].includes(event.key)) {
        event.preventDefault();
        rotate(-1);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hasRotation, rotate]);

  const handleDragStart = useCallback((event) => {
    if (event.pointerType === "touch") return;
    if (event.button !== 0) return;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      moved: false,
      hasRotated: false,
    };
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail; dragging still works.
    }
    event.preventDefault();
  }, []);

  const handleDragMove = useCallback(
    (event) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.hasRotated) return;
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) < 50) return;
      rotate(dx < 0 ? 1 : -1);
      drag.hasRotated = true;
      drag.moved = true;
      event.preventDefault();
    },
    [rotate],
  );

  const handleDragEnd = useCallback((event) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (event && drag.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      if (event) event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore release errors.
    }
  }, []);

  useEffect(() => {
    const reset = () => {
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener("pointerup", reset);
    window.addEventListener("pointercancel", reset);
    return () => {
      window.removeEventListener("pointerup", reset);
      window.removeEventListener("pointercancel", reset);
    };
  }, []);

  const handleTouchStart = useCallback((event) => {
    touchStartRef.current = event.touches[0]?.clientX ?? null;
  }, []);

  const handleTouchEnd = useCallback(
    (event) => {
      if (touchStartRef.current === null) return;
      const endX = event.changedTouches[0]?.clientX ?? touchStartRef.current;
      const delta = touchStartRef.current - endX;
      touchStartRef.current = null;
      if (Math.abs(delta) > 30) {
        rotate(delta > 0 ? 1 : -1);
      }
    },
    [rotate],
  );

  if (!product) {
    return (
      <section className="merch-product-page merch-product-page--empty">
        <p className="merch-product-empty">Product not found.</p>
      </section>
    );
  }

  return (
    <div className="merch-product-page">
      <BackLink onClick={onBack} />
      <main className="merch-product-main">
        <section
          className={
            "merch-product-stage" + (ready ? " is-ready" : "") + (dragging ? " is-dragging" : "")
          }
          ref={stageRef}
          aria-label={`${title}, view: ${views[0]?.label || "FRONT"}`}
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onDragStart={(event) => event.preventDefault()}
        >
          {missingImage ? (
            <p className="merch-product-missing mono">
              Image not found: {missingImage}
            </p>
          ) : null}
          {hasRotation ? (
            views.map((view, index) => (
              <img
                key={`${view.label}-${index}`}
                ref={(element) => {
                  viewImagesRef.current[index] = element;
                }}
                className={index === 0 ? "on" : ""}
                src={view.src}
                alt={`${title} — ${view.label}`}
                draggable="false"
                onLoad={() => {
                  if (index === 0) setReady(true);
                }}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                  setMissingImage(view.src);
                  console.error(`MERCH image failed to load: ${view.src}`);
                }}
              />
            ))
          ) : (
            <img
              className="on"
              src={views[0]?.src}
              alt={title}
              draggable="false"
              onLoad={() => setReady(true)}
              onError={(event) => {
                event.currentTarget.style.display = "none";
                setMissingImage(views[0]?.src);
                console.error(`MERCH image failed to load: ${views[0]?.src}`);
              }}
            />
          )}
        </section>

        {hasRotation ? (
          <div className="merch-product-view mono" ref={viewRef}>
            View — {views[0]?.label || "FRONT"}
          </div>
        ) : (
          <div className="merch-product-view mono">
            View — {views[0]?.label || "FRONT"}
          </div>
        )}

        <aside className="merch-product-info">
          <div className="merch-product-number mono">
            <span>№ {number}</span>
            <span>{category}</span>
            <span>{season}</span>
          </div>
          <h1 className="merch-product-title" ref={titleRef}>
            {title}
          </h1>

          {specs.length ? (
            <table className="merch-product-specs mono">
              <tbody>
                {specs.map((spec, index) => (
                  <tr key={`${spec.label}-${index}`}>
                    <td>{spec.label}</td>
                    <td>{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {sizes.length ? (
            <div className="merch-product-sizes" role="radiogroup">
              {sizes.map((size) => (
                <span
                  key={size.label}
                  role="radio"
                  aria-checked={selectedSize === size.label}
                  aria-disabled={size.state === "out"}
                  tabIndex={size.state === "out" ? -1 : 0}
                  className={
                    "merch-product-size" +
                    (size.state === "out" ? " is-out" : "") +
                    (selectedSize === size.label ? " is-selected" : "")
                  }
                  onClick={() => {
                    if (size.state !== "out") setSelectedSize(size.label);
                  }}
                  onKeyDown={(event) => {
                    if (
                      (event.key === "Enter" || event.key === " ") &&
                      size.state !== "out"
                    ) {
                      event.preventDefault();
                      setSelectedSize(size.label);
                    }
                  }}
                >
                  {size.label}
                </span>
              ))}
            </div>
          ) : null}

          {sizeHint ? (
            <p className="merch-product-hint">Select a size</p>
          ) : null}

          <button
            type="button"
            className="merch-product-button"
            onClick={handleAddToBag}
            disabled={added}
          >
            <span className="merch-product-button-label">
              {added ? "ADDED TO BAG" : cta}
            </span>
            {price !== null ? (
              <span className="merch-product-button-price">{formatPrice(price)}</span>
            ) : null}
          </button>
        </aside>
      </main>
    </div>
  );
}
