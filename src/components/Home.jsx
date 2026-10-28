import { getCovers } from "../data/catalog.js";
import TelegramIcon from "./TelegramIcon.jsx";

const BIO = [
  "музыкант из Москвы, работающий на стыке хип-хопа и музыкальных экспериментов.",
  "Творческий путь начался в 2020 году с создания битов, постепенно переросшего в самостоятельное вокальное и музыкальное дело.",
  "Хип-хоп остаётся основой творчества, но не ограничивает его рамками одного направления. Каждый релиз — от импровизационного сета до полноценной работы — отражает желание экспериментировать, искать новые формы и не останавливаться на достигнутом.",
];

export default function Home() {
  const covers = getCovers();

  return (
    <section className="home">
      {covers.portrait ? (
        <figure className="home-photo">
          <img src={covers.portrait} alt="Портрет VOGUE" />
        </figure>
      ) : (
        <p className="empty-note">Портрет av не найден в проекте.</p>
      )}
      <div className="home-copy">
        <h1>VOGUE –</h1>
        <div className="bio">
          {BIO.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <a
          className="telegram-link"
          href="https://t.me/voguebosss"
          target="_blank"
          rel="noopener noreferrer"
        >
          <TelegramIcon className="telegram-icon" />
          <span>TELEGRAM</span>
          <span className="telegram-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      </div>
    </section>
  );
}
