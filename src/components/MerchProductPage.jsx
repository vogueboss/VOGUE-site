import { useCallback, useEffect, useRef, useState } from "react";
import { goBack, navigate } from "../hooks/useHashRoute.js";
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
  const views = Array.isArray(product?.views) && product.views.length
    ? product.views
    : product?.views && typeof product.views === "object"
      ? [
          { label: "FRONT", src: product.views.front },
          { label: "LEFT", src: product.views.left },
          { label: "BACK", src: product.views.back },
          { label: "RIGHT", src: product.views.right },
        ].filter((view) => view.src)
      : product?.cover || product?.images?.[0] || product?.image
        ? [{ label: "FRONT", src: product.cover || product.images?.[0] || product.image }]
        : [];
  const cta = product?.cta || product?.purchase?.label || "COMING SOON";
  const hasRotation = views.length === 4;

  const [selectedSize, setSelectedSize] = useState(
    sizes.find((size) => size.state === "selected")?.label ||
      sizes.find((size) => size.state !== "out")?.label ||
      null,
  );
  const [missingImage, setMissingImage] = useState(null);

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
        shuffle({
          text: `View — ${views[current].label}`,
          duration: 0.7,
          delayResolve: 0.2,
          fps: 30,
          onUpdate: (value) => {
            if (viewRef.current) viewRef.current.innerText = value;
          },
        });
      }

      if (stageRef.current) {
        stageRef.current.setAttribute(
          "aria-label",
          `${title}, view: ${views[current].label}`,
        );
      }
    },
    [hasRotation, title, views],
  );

  useEffect(() => {
    setMissingImage(null);
  }, [product?.id]);

  useEffect(() => {
    views.forEach((view) => {
      const image = new Image();
      image.src = view.src;
    });
  }, [views]);

  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.innerText = title;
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
    if (viewRef.current) {
      viewRef.current.innerText = `View — ${views[0]?.label || "FRONT"}`;
    }
  }, [title, views]);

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
      if (["ArrowDown", "ArrowRight"].includes(event.key)) rotate(1);
      if (["ArrowUp", "ArrowLeft"].includes(event.key)) rotate(-1);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hasRotation, rotate]);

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
          className="merch-product-stage"
          ref={stageRef}
          aria-label={`${title}, view: ${views[0].label}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {missingImage ? (
            <p className="merch-product-missing mono">Image not found: {missingImage}</p>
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
              src={views[0].src}
              alt={title}
              draggable="false"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                setMissingImage(views[0].src);
                console.error(`MERCH image failed to load: ${views[0].src}`);
              }}
            />
          )}
        </section>

        {hasRotation ? (
          <div className="merch-product-view mono" ref={viewRef}>
            View — {views[0].label}
          </div>
        ) : (
          <div className="merch-product-view mono">View — {views[0].label}</div>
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
                  className={
                    "merch-product-size" +
                    (size.state === "out" ? " is-out" : "") +
                    (selectedSize === size.label ? " is-selected" : "")
                  }
                  onClick={() => {
                    if (size.state !== "out") setSelectedSize(size.label);
                  }}
                >
                  {size.label}
                </span>
              ))}
            </div>
          ) : null}

          <button type="button" className="merch-product-button">
            {cta}
          </button>
        </aside>
      </main>
    </div>
  );
}