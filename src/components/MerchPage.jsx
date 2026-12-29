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

function MerchCard({ product }) {
  const [active, setActive] = useState(false);

  const handlePointerEnter = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(true);
  }, []);

  const handlePointerLeave = useCallback((event) => {
    if (event.pointerType !== "mouse") return;
    setActive(false);
  }, []);

  const handleClick = useCallback((event) => {
    event.preventDefault();
    navigate(`/merch/${product.slug}`);
  }, [product.slug]);

  const image = product.images?.[0];

  return (
    <a
      className={`merch-card${active ? " is-active" : ""}`}
      href={`#/merch/${product.slug}`}
      onClick={handleClick}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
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
      </div>
      <h2 className="merch-card__title">{product.title}</h2>
      <p className="merch-card__category">{product.category}</p>
    </a>
  );
}

function MerchCatalog() {
  return (
    <section className="merch-catalog" aria-labelledby="merch-catalog-title">
      <div className="merch-catalog__inner">
        <header className="merch-catalog__head">
          <h2 id="merch-catalog-title" className="merch-catalog__title">
            OBJECTS FOR THE UNDERGROUND
          </h2>
          <p className="merch-catalog__categories">APPAREL · RECORDS · LIMITED OBJECTS</p>
        </header>
        <div className="merch-grid">
          {MERCH_PRODUCTS.map((product) => (
            <MerchCard key={product.id} product={product} />
          ))}
        </div>
      </div>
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
