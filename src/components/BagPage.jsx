import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "../context/CartContext.jsx";
import { MERCH_PRODUCTS, SHIPPING_COST, findMerchProduct } from "../data/merch.js";
import { shuffle } from "../utils/scramble.js";
import { navigate } from "../hooks/useHashRoute.js";
import "./bag.css";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function formatMoney(value) {
  if (typeof value !== "number") return "—";
  return `${new Intl.NumberFormat("ru-RU").format(value)} ₽`;
}

function selectedSizeFor(product, item) {
  if (item?.size) return item.size;
  if (!product?.sizes?.length) return null;
  const selected = product.sizes.find((size) => {
    const state = typeof size === "string" ? "available" : size?.state || size?.status;
    return state === "selected";
  });
  if (selected) return typeof selected === "string" ? selected : selected.label || selected.value;
  const first = product.sizes[0];
  return typeof first === "string" ? first : first?.label || first?.value || null;
}

export default function BagPage() {
  const { items, count, updateQuantity, removeItem } = useCart();
  const [removing, setRemoving] = useState(() => new Set());

  const titleRef = useRef(null);
  const subtotalRef = useRef(null);
  const totalRef = useRef(null);

  const rows = useMemo(
    () =>
      items
        .map((item) => {
          const product = findMerchProduct(item.id) || MERCH_PRODUCTS.find((entry) => entry.id === item.id);
          if (!product) return null;
          const quantity = Math.min(9, Math.max(1, Number(item.quantity) || 1));
          const price =
            typeof product.price === "number"
              ? product.price
              : typeof item.price === "number"
                ? item.price
                : null;
          return {
            id: item.id,
            product,
            quantity,
            price,
            size: item.size || selectedSizeFor(product, item),
            key: `${item.id}::${item.size || selectedSizeFor(product, item) || ""}`,
          };
        })
        .filter(Boolean),
    [items],
  );

  const hasAnyPrice = rows.some((row) => row.price !== null);
  const subtotal = rows.reduce((sum, row) => sum + (row.price || 0) * row.quantity, 0);
  const shipping = SHIPPING_COST;
  const total = subtotal + shipping;
  const subtotalText = hasAnyPrice ? formatMoney(subtotal) : "—";
  const shippingText = formatMoney(shipping);
  const totalText = hasAnyPrice ? formatMoney(total) : "—";
  const itemCount = rows.reduce((sum, row) => sum + row.quantity, 0) || count;

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    const text = "Bag";
    title.textContent = text;
    if (prefersReducedMotion()) return;
    shuffle({ text, duration: 0.8, delayResolve: 0.2, fps: 30, onUpdate: (value) => {
      if (titleRef.current) titleRef.current.textContent = value;
    } });
  }, []);

  useEffect(() => {
    const subtotalNode = subtotalRef.current;
    const totalNode = totalRef.current;
    if (!subtotalNode || !totalNode) return;
    if (prefersReducedMotion()) {
      subtotalNode.textContent = subtotalText;
      totalNode.textContent = totalText;
      return;
    }
    shuffle({ text: subtotalText, duration: 0.45, delayResolve: 0.15, fps: 30, onUpdate: (value) => {
      if (subtotalRef.current) subtotalRef.current.textContent = value;
    } });
    window.setTimeout(() => {
      if (!totalRef.current) return;
      shuffle({ text: totalText, duration: 0.45, delayResolve: 0.15, fps: 30, onUpdate: (value) => {
        if (totalRef.current) totalRef.current.textContent = value;
      } });
    }, 500);
  }, [subtotalText, totalText]);

  const increment = useCallback((id, size, quantity) => {
    updateQuantity(id, size, Math.min(9, quantity + 1));
  }, [updateQuantity]);

  const decrement = useCallback((id, size, quantity) => {
    updateQuantity(id, size, Math.max(1, quantity - 1));
  }, [updateQuantity]);

  const handleRemove = useCallback((id, size) => {
    const key = `${id}::${size || ""}`;
    setRemoving((current) => {
      const next = new Set(current);
      next.add(key);
      return next;
    });
    window.setTimeout(() => {
      removeItem(id, size);
      setRemoving((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }, 320);
  }, [removeItem]);

  const handleCheckout = useCallback(() => {
    // Checkout is not implemented in the current architecture. Keep this as
    // the integration point instead of simulating an order.
    if (process.env.NODE_ENV !== "production") {
      console.info("Checkout is not implemented yet.");
    }
  }, []);

  if (rows.length === 0) {
    return (
      <section className="bag-page bag-page--empty page-enter">
        <div className="bag-empty">
          <h1 className="bag-empty__title">Bag is empty</h1>
          <a
            className="bag-empty__link"
            href="#/merch"
            onClick={(event) => {
              event.preventDefault();
              navigate("/merch");
            }}
          >
            Back to merch →
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="bag-page page-enter">
      <div className="bag-shell">
        <div className="bag-list-column">
          <header className="bag-heading">
            <h1 className="bag-title" ref={titleRef}>Bag</h1>
            <span className="bag-count">
              {String(itemCount).padStart(2, "0")} {itemCount === 1 ? "item" : "items"}
            </span>
          </header>
          <div className="bag-rule" aria-hidden="true" />

          <div className="bag-rows">
            {rows.map((row) => {
              const isRemoving = removing.has(row.key);
              return (
                <article
                  key={row.key}
                  className={`bag-row${isRemoving ? " is-removing" : ""}`}
                >
                  <img
                    className="bag-row__thumb"
                    src={row.product.cover || row.product.images?.[0] || row.product.image}
                    alt={row.product.title}
                  />
                  <div className="bag-row__info">
                    <h2 className="bag-row__title">{row.product.title}</h2>
                    <p className="bag-row__meta">
                      № {row.product.number || "—"}
                      {row.size ? ` · Size — ${row.size}` : ""}
                    </p>
                  </div>
                  <div className="bag-row__qty" aria-label="Quantity">
                    <button
                      type="button"
                      className="bag-qty__button"
                      onClick={() => decrement(row.id, row.size, row.quantity)}
                      disabled={row.quantity <= 1}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="bag-qty__value">{String(row.quantity).padStart(2, "0")}</span>
                    <button
                      type="button"
                      className="bag-qty__button"
                      onClick={() => increment(row.id, row.size, row.quantity)}
                      disabled={row.quantity >= 9}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <p className="bag-row__price">
                    {row.price === null ? "—" : formatMoney(row.price * row.quantity)}
                  </p>
                  <button
                    type="button"
                    className="bag-row__remove"
                    onClick={() => handleRemove(row.id, row.size)}
                    aria-label={`Remove ${row.product.title}`}
                  >
                    ✕
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="bag-summary">
          <div className="bag-summary__head">
            <span className="bag-summary__label">Summary</span>
            <span className="bag-summary__season">FW—26</span>
          </div>
          <div className="bag-summary__rule" aria-hidden="true" />

          <div className="bag-summary__row">
            <span>Subtotal</span>
            <span ref={subtotalRef}>{subtotalText}</span>
          </div>
          <div className="bag-summary__row">
            <span>Shipping</span>
            <span>{shippingText}</span>
          </div>
          <div className="bag-summary__row bag-summary__row--total">
            <span>Total</span>
            <span ref={totalRef}>{totalText}</span>
          </div>

          <button type="button" className="bag-checkout" onClick={handleCheckout}>
            <span className="bag-checkout__label">Checkout</span>
            <span className="bag-checkout__arrow">→</span>
          </button>
          <p className="bag-summary__note">Secure payment · Ships in 5–7 days</p>
        </aside>
      </div>
    </section>
  );
}
