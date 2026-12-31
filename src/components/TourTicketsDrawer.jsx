import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTourEvent } from "../data/tourTickets.js";
import "./tour-tickets.css";

const STEPS = ["TICKETS", "DETAILS", "PAYMENT"];
const MAX_TICKETS = 8;
const MAX_SEATS = 6;

function formatPrice(value) {
  return `${value.toLocaleString("ru-RU")} ₽`;
}

function Radio({ checked }) {
  return <span className={`tt-radio${checked ? " is-checked" : ""}`} aria-hidden="true" />;
}

function Counter({ value, min = 1, max, onDecrement, onIncrement }) {
  return (
    <div className="tt-counter">
      <button type="button" className="tt-counter__button" onClick={onDecrement} disabled={value <= min} aria-label="Decrease tickets">
        −
      </button>
      <span className="tt-counter__value">{value}</span>
      <button type="button" className="tt-counter__button" onClick={onIncrement} disabled={value >= max} aria-label="Increase tickets">
        +
      </button>
    </div>
  );
}

function SeatMap({ event, selected, onToggle }) {
  const taken = new Set(event.balcony.taken);
  return (
    <div className="tt-seatmap">
      <div className="tt-seatmap__stage">STAGE</div>
      <div className="tt-seatmap__rows">
        {event.balcony.rows.map((row) => (
          <div className="tt-seatmap__row" key={row}>
            <span className="tt-seatmap__row-label">{row}</span>
            <div className="tt-seatmap__seats">
              {Array.from({ length: event.balcony.seatsPerRow }, (_, index) => {
                const number = index + 1;
                const id = `${row}${number}`;
                const isTaken = taken.has(id);
                const isSelected = selected.includes(id);
                const isAisle = number === event.balcony.aisleAfter;
                return (
                  <span className="tt-seatmap__cell" key={id}>
                    {isAisle ? <span className="tt-seatmap__aisle" aria-hidden="true" /> : null}
                    <button
                      type="button"
                      className={`tt-seat${isTaken ? " is-taken" : ""}${isSelected ? " is-selected" : ""}`}
                      disabled={isTaken || (!isSelected && selected.length >= MAX_SEATS)}
                      onClick={() => onToggle(id)}
                      aria-label={`Row ${row}, seat ${number}${isTaken ? ", taken" : isSelected ? ", selected" : ""}`}
                    >
                      {number}
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="tt-seatmap__legend">
        <span><i className="tt-legend__box tt-legend__box--free" /> Free</span>
        <span><i className="tt-legend__box tt-legend__box--taken" /> Taken</span>
        <span><i className="tt-legend__box tt-legend__box--yours" /> Yours</span>
      </div>
      <p className="tt-seatmap__selected">
        {selected.length === 0
          ? "No seats selected"
          : selected.map((seat) => `Row ${seat[0]} · ${seat.slice(1)}`).join(" / ")}
      </p>
    </div>
  );
}

export default function TourTicketsDrawer({ row, onClose }) {
  const event = useMemo(() => getTourEvent(row), [row]);
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState("");
  const [counts, setCounts] = useState({});
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [details, setDetails] = useState({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyStatus, setNotifyStatus] = useState("");
  const panelRef = useRef(null);

  const category = event.categories.find((item) => item.id === categoryId) || null;

  useEffect(() => {
    const main = document.querySelector("main");
    const previousOverflow = main ? main.style.overflow : "";
    const previousPaddingRight = main ? main.style.paddingRight : "";
    if (main) main.style.overflow = "hidden";
    const handleKey = (keyboardEvent) => {
      if (keyboardEvent.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      if (main) {
        main.style.overflow = previousOverflow;
        main.style.paddingRight = previousPaddingRight;
      }
    };
  }, [onClose]);

  useEffect(() => {
    if (step < 1 || step > 2) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const timerLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const ticketCount = categoryId === "balcony" ? selectedSeats.length : counts[categoryId] || 0;
  const total = category ? category.price * Math.max(ticketCount, 1) : 0;

  const canContinueTickets =
    Boolean(category) &&
    (categoryId === "balcony" ? selectedSeats.length > 0 : (counts[categoryId] || 0) > 0);

  const handleCategoryChange = (nextId) => {
    setCategoryId(nextId);
    if (nextId !== "balcony" && !counts[nextId]) {
      setCounts((current) => ({ ...current, [nextId]: 1 }));
    }
  };

  const handleCountChange = (nextId, delta) => {
    setCounts((current) => {
      const categoryData = event.categories.find((item) => item.id === nextId);
      const currentCount = current[nextId] || 1;
      const max = Math.min(MAX_TICKETS, categoryData?.remaining || MAX_TICKETS);
      const nextCount = Math.min(max, Math.max(1, currentCount + delta));
      return { ...current, [nextId]: nextCount };
    });
  };

  const handleSeatToggle = (seatId) => {
    setSelectedSeats((current) =>
      current.includes(seatId)
        ? current.filter((seat) => seat !== seatId)
        : current.length >= MAX_SEATS
          ? current
          : [...current, seatId],
    );
  };

  const validateDetails = () => {
    const nextErrors = {};
    if (!details.name.trim()) nextErrors.name = "Full name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())) nextErrors.email = "Enter a valid email";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleDetailsContinue = () => {
    if (!validateDetails()) return;
    setStep(2);
  };

  const handleNotify = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail.trim())) {
      setNotifyStatus("Enter a valid email");
      return;
    }
    setNotifyStatus("Notify backend is not connected");
  };

  const reset = useCallback(() => {
    setStep(0);
    setCategoryId("");
    setCounts({});
    setSelectedSeats([]);
    setDetails({ name: "", email: "", phone: "" });
    setErrors({});
    setPaymentMethod("card");
    setSecondsLeft(10 * 60);
    setNotifyEmail("");
    setNotifyStatus("");
  }, []);

  const close = () => {
    reset();
    onClose();
  };

  if (!row) return null;

  return (
    <div className="tt-drawer-root">
      <button type="button" className="tt-backdrop" onClick={close} aria-label="Close ticket panel" />
      <aside className="tt-drawer" ref={panelRef} aria-label={`Tickets for ${event.city}`}>
        <header className="tt-drawer__header">
          <div className="tt-steps">
            {STEPS.map((label, index) => (
              <span
                key={label}
                className={`tt-step${index === step ? " is-current" : ""}${index < step ? " is-done" : ""}${index > step ? " is-future" : ""}`}
              >
                {String(index + 1).padStart(2, "0")} {label}
              </span>
            ))}
          </div>
          <button type="button" className="tt-close" onClick={close} aria-label="Close">
            ×
          </button>
        </header>

        <div className="tt-drawer__title-block">
          <h2 className="tt-drawer__city">{event.city.toUpperCase()}</h2>
          <p className="tt-drawer__meta">
            {event.hasDate ? `${event.date} · ${event.venue.toUpperCase()}` : "DATE TO BE ANNOUNCED · VENUE TO BE ANNOUNCED"}
          </p>
        </div>

        {step >= 1 && step <= 2 ? (
          <div className="tt-timer" aria-live="polite">
            PREVIEW HOLD {timerLabel}
          </div>
        ) : null}

        <div className="tt-drawer__body">
          <p className="tt-preview-note">PREVIEW DATA · BOOKING BACKEND NOT CONNECTED</p>

          {!event.hasDate ? (
            <section className="tt-panel">
              <p className="tt-mono tt-mono--muted">DATE TO BE ANNOUNCED</p>
              <h3 className="tt-heading">GET THE DATE FIRST</h3>
              <p className="tt-text">Leave your email and we will tell you when the date is confirmed.</p>
              <label className="tt-field">
                <span className="tt-field__label">EMAIL</span>
                <input
                  type="email"
                  className="tt-field__input"
                  value={notifyEmail}
                  onChange={(keyboardEvent) => setNotifyEmail(keyboardEvent.target.value)}
                  placeholder="name@example.com"
                />
              </label>
              {notifyStatus ? <p className="tt-error">{notifyStatus}</p> : null}
              <button type="button" className="tt-button tt-button--primary" onClick={handleNotify}>
                NOTIFY ME
              </button>
            </section>
          ) : null}

          {event.hasDate && step === 0 ? (
            <section className="tt-panel">
              <div className="tt-categories">
                {event.categories.map((item) => {
                  const checked = categoryId === item.id;
                  return (
                    <div key={item.id} className={`tt-category${item.soldOut ? " is-sold-out" : ""}`}>
                      <button
                        type="button"
                        className="tt-category__main"
                        disabled={item.soldOut}
                        onClick={() => handleCategoryChange(item.id)}
                      >
                        <Radio checked={checked} />
                        <span className="tt-category__text">
                          <span className="tt-category__name">{item.name}</span>
                          <span className="tt-category__description">{item.description}</span>
                        </span>
                        <span className="tt-category__price">{formatPrice(item.price)}</span>
                      </button>
                      {item.soldOut ? <span className="tt-badge tt-badge--sold-out">SOLD OUT</span> : null}
                      {item.fewLeft ? <span className="tt-badge tt-badge--few-left">FEW LEFT</span> : null}

                      {checked && item.id !== "balcony" ? (
                        <div className="tt-category__counter">
                          <Counter
                            value={counts[item.id] || 1}
                            max={Math.min(MAX_TICKETS, item.remaining || MAX_TICKETS)}
                            onDecrement={() => handleCountChange(item.id, -1)}
                            onIncrement={() => handleCountChange(item.id, 1)}
                          />
                          <span className="tt-category__remaining">{item.remaining} left</span>
                        </div>
                      ) : null}

                      {checked && item.id === "balcony" ? (
                        <SeatMap event={event} selected={selectedSeats} onToggle={handleSeatToggle} />
                      ) : null}
                      <div className="tt-divider" />
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                className="tt-button tt-button--primary"
                disabled={!canContinueTickets}
                onClick={() => setStep(1)}
              >
                CONTINUE
              </button>
            </section>
          ) : null}

          {event.hasDate && step === 1 ? (
            <section className="tt-panel">
              <label className="tt-field">
                <span className="tt-field__label">FULL NAME</span>
                <input
                  type="text"
                  className={`tt-field__input${errors.name ? " is-error" : ""}`}
                  value={details.name}
                  onChange={(keyboardEvent) => setDetails((current) => ({ ...current, name: keyboardEvent.target.value }))}
                />
                {errors.name ? <span className="tt-field__error">{errors.name}</span> : null}
              </label>
              <label className="tt-field">
                <span className="tt-field__label">EMAIL — TICKETS GO HERE</span>
                <input
                  type="email"
                  className={`tt-field__input${errors.email ? " is-error" : ""}`}
                  value={details.email}
                  onChange={(keyboardEvent) => setDetails((current) => ({ ...current, email: keyboardEvent.target.value }))}
                />
                {errors.email ? <span className="tt-field__error">{errors.email}</span> : null}
              </label>
              <label className="tt-field">
                <span className="tt-field__label">PHONE (+7) — OPTIONAL</span>
                <input
                  type="tel"
                  className="tt-field__input"
                  value={details.phone}
                  onChange={(keyboardEvent) => setDetails((current) => ({ ...current, phone: keyboardEvent.target.value }))}
                />
              </label>
              <p className="tt-notice">Entry 18+. Ticket is personal: bring your ID.</p>
              <button type="button" className="tt-button tt-button--primary" onClick={handleDetailsContinue}>
                CONTINUE
              </button>
            </section>
          ) : null}

          {event.hasDate && step === 2 ? (
            <section className="tt-panel">
              <div className="tt-payment-switch">
                <button
                  type="button"
                  className={`tt-payment-switch__button${paymentMethod === "card" ? " is-active" : ""}`}
                  onClick={() => setPaymentMethod("card")}
                >
                  CARD
                </button>
                <button
                  type="button"
                  className={`tt-payment-switch__button${paymentMethod === "sbp" ? " is-active" : ""}`}
                  onClick={() => setPaymentMethod("sbp")}
                >
                  SBP
                </button>
              </div>

              <div className="tt-summary">
                <div className="tt-summary__row">
                  <span>{category?.name} × {ticketCount}</span>
                  <span>{formatPrice(total)}</span>
                </div>
                {categoryId === "balcony" ? (
                  <div className="tt-summary__row tt-summary__row--muted">
                    <span>{selectedSeats.map((seat) => `Row ${seat[0]} · ${seat.slice(1)}`).join(", ")}</span>
                    <span />
                  </div>
                ) : null}
                <div className="tt-summary__row tt-summary__row--muted">
                  <span>Service fee</span>
                  <span>0 ₽</span>
                </div>
              </div>

              {paymentMethod === "card" ? (
                <div className="tt-payment-card">
                  <p className="tt-text">Card data must be entered through the payment provider component. This project does not collect or store card numbers or CVC.</p>
                </div>
              ) : (
                <div className="tt-payment-sbp">
                  <p className="tt-text">QR code must be generated by the payment provider for this transaction.</p>
                </div>
              )}

              <p className="tt-error">Payment provider is not connected.</p>
              <button type="button" className="tt-button tt-button--disabled" disabled>
                {paymentMethod === "card" ? `PAY ${formatPrice(total)}` : "WAITING FOR PAYMENT"}
              </button>
            </section>
          ) : null}
        </div>

        {event.hasDate && step < 2 ? (
          <footer className="tt-drawer__footer">
            <button type="button" className="tt-button tt-button--ghost" onClick={() => (step === 0 ? close() : setStep(step - 1))}>
              {step === 0 ? "CLOSE" : "BACK"}
            </button>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
