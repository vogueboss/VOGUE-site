import { navigate } from "../hooks/useHashRoute.js";
import "./SiteNav.css";

const CROSS_IMAGE = "/decorative/cross.png";

const LINKS = [
  { id: "music", label: "MUSIC", href: "/music", side: "start" },
  { id: "merch", label: "MERCH", href: "/merch", side: "end" },
  { id: "tour", label: "TOUR", href: "/tour", side: "end" },
];

export default function SiteNav({ active }) {
  const go = (path) => (event) => {
    event.preventDefault();
    navigate(path);
  };

  const renderLink = (link) => {
    const current = active === link.id;
    return (
      <a
        key={link.id}
        className={`global-nav__link${current ? " is-active" : ""}`}
        href={`#${link.href}`}
        aria-current={current ? "page" : undefined}
        onClick={go(link.href)}
      >
        {link.label}
      </a>
    );
  };

  return (
    <nav className="global-nav" aria-label="Разделы сайта">
      <div className="global-nav__side global-nav__side--start">
        {LINKS.filter((link) => link.side === "start").map(renderLink)}
      </div>
      <a
        className="global-nav__cross"
        href="#/"
        aria-label="VOGUE — на главную"
        onClick={go("/")}
      >
        <img
          className="global-nav__cross-image"
          src={CROSS_IMAGE}
          alt=""
          width={435}
          height={705}
          draggable="false"
        />
      </a>
      <div className="global-nav__side global-nav__side--end">
        {LINKS.filter((link) => link.side === "end").map(renderLink)}
      </div>
    </nav>
  );
}
