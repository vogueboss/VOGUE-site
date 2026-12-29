import "./home.css";

export default function SectionPlaceholder({ section }) {
  const title = (section || "").toUpperCase();
  return (
    <section className="section-placeholder">
      <h1 className="section-placeholder__title">{title}</h1>
    </section>
  );
}
