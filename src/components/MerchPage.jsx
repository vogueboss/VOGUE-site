import { useCallback, useEffect, useRef, useState } from "react";
import { goBack, navigate } from "../hooks/useHashRoute.js";
import { MERCH_PRODUCTS, findMerchProduct } from "../data/merch.js";
import "./merch.css";

function VideoHero() {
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
    <section className="merch-hero" aria-labelledby="merch-hero-title">
      <video
        ref={videoRef}
        className="merch-hero__video"
        src="/covers/merch.mp4"
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => setBlocked(false)}
        onError={() => setBlocked(false)}
      />
      <span className="merch-hero__shade" aria-hidden="true" />
      <div className="merch-hero__content">
        <h1 id="merch-hero-title" className="merch-hero__title">
          VOGUE OBJECTS
        </h1>
        <p className="merch-hero__subtitle">COLLECTION 001</p>
      </div>
    </section>
  );
}


function MerchCard({ product, offset, cardSize, step, dragging, isActive, onSelect }) {
  const distance = Math.min(Math.abs(offset), 2);
  const scale = 1 - Math.min(distance, 1) * 0.22;
  const opacity = distance >= 1.5 ? 0 : Math.max(0, 1 - distance * 0.45);
  const rotateY = Math.max(-22, Math.min(22, -offset * 18));
  const transform =
    `translate(-50%, -50%) translateX(${(offset * step).toFixed(2)}px) `
    + `scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`;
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
        width: `${cardSize}px`,
        transform,
        opacity,
        zIndex: Math.round(20 - distance * 5),
        transition: dragging
          ? "none"
          : "transform 0.58s cubic-bezier(0.22, 0.8, 0.24, 1), opacity 0.5s ease",
      }}
      aria-label={`${product.title} — ${product.category}`}
      aria-current={isActive ? "true" : undefined}
      tabIndex={isActive ? 0 : -1}
    >
      <div className="merch-card__media">
        {image ? (
          <img
            className="merch-card__image"
            src={image}
            alt={product.title}
            loading="lazy"
            draggable="false"
          />
        ) : null}
        <span className="merch-card__shade" aria-hidden="true" />
        <div className="merch-card__caption">
          <h2 className="merch-card__title">{product.title}</h2>
          <p className="merch-card__category">{product.category}</p>
        </div>
      </div>
    </a>
  );
}

function MerchCatalog() {
  const count = MERCH_PRODUCTS.length;
  const viewportRef = useRef(null);
  const [metrics, setMetrics] = useState({ card: 320, step: 256 });
  const [position, setPosition] = useState(0);
  const [dragDx, setDragDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const positionRef = useRef(0);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const wheelLockRef = useRef(false);
  const wheelTimerRef = useRef(0);

  const activeIndex = ((Math.round(position) % count) + count) % count;

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const measure = () => {
      const containerWidth = element.clientWidth;
      if (!containerWidth) return;
      const viewportWidth = window.innerWidth || containerWidth;
      const card = viewportWidth < 640
        ? Math.max(200, Math.min(300, viewportWidth * 0.62))
        : Math.max(260, Math.min(520, viewportWidth * 0.34));
      setMetrics({ card, step: containerWidth / 2 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 1) return;
      // The wheel over the carousel switches products instead of scrolling the page.
      event.preventDefault();
      if (wheelLockRef.current || Math.abs(delta) < 4) return;
      wheelLockRef.current = true;
      const direction = delta > 0 ? 1 : -1;
      setPosition((value) => Math.max(0, Math.min(count - 1, Math.round(value) + direction)));
      window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = window.setTimeout(() => {
        wheelLockRef.current = false;
      }, 550);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimerRef.current);
    };
  }, []);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      startPos: positionRef.current,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail on some touch devices; dragging still works.
    }
    setDragDx(0);
    setDragging(true);
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    setDragDx(dx);
  };

  const finishDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore release errors.
    }
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    const dx = drag.moved ? dragDx : 0;
    const raw = drag.startPos - dx / metrics.step;
    setDragDx(0);
    setDragging(false);
    setPosition(Math.max(0, Math.min(count - 1, Math.round(raw))));
  };

  const handleCardSelect = (event, product) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    const index = MERCH_PRODUCTS.indexOf(product);
    const delta = index - positionRef.current;
    if (Math.abs(delta) > 0.01) {
      // A side card first moves to the centre; only the centre card opens the product.
      setPosition(Math.max(0, Math.min(count - 1, index)));
      return;
    }
    navigate(`/merch/${product.slug}`);
  };

  const visualPosition = position - dragDx / metrics.step;

  return (
    <section className="merch-catalog" aria-labelledby="merch-catalog-title">
      <div className="merch-catalog__inner">
        <header className="merch-catalog__head">
          <h2 id="merch-catalog-title" className="merch-catalog__title">
            OBJECTS FOR THE UNDERGROUND
          </h2>
          <p className="merch-catalog__categories">APPAREL · RECORDS · LIMITED OBJECTS</p>
        </header>
      </div>
      <div
        ref={viewportRef}
        className={`merch-carousel${dragging ? " is-dragging" : ""}`}
        style={{ "--merch-card-size": `${metrics.card}px` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <div className="merch-carousel__track">
          {MERCH_PRODUCTS.map((product, index) => (
            <MerchCard
              key={product.id}
              product={product}
              offset={index - visualPosition}
              cardSize={metrics.card}
              step={metrics.step}
              dragging={dragging}
              isActive={index === activeIndex}
              onSelect={handleCardSelect}
            />
          ))}
        </div>
      </div>
      <p className="merch-catalog__hint">DRAG · SCROLL · SWIPE</p>
    </section>
  );
}

function BackLink() {
  const handleClick = (event) => {
    event.preventDefault();
    goBack("/merch");
  };
  return (
    <a className="merch-back" href="#/merch" onClick={handleClick}>
      BACK
    </a>
  );
}

function MerchProductView({ product }) {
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
      <BackLink />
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

  if (isProduct) {
    return <MerchProductView product={product} />;
  }

  return (
    <div className="merch-page">
      <VideoHero />
      <MerchCatalog />
    </div>
  );
}
