import "./home.css";

export default function Home() {
  return (
    <section className="cinema-home" aria-label="VOGUE">
      <div className="cinema-tile cinema-tile--photo" aria-hidden="true">
        <img
          className="cinema-tile__photo"
          src="/covers/home_1.png"
          alt=""
          draggable="false"
        />
      </div>
      <div className="cinema-tile cinema-tile--photo" aria-hidden="true">
        <img
          className="cinema-tile__photo"
          src="/covers/home_2.png"
          alt=""
          draggable="false"
        />
      </div>
    </section>
  );
}