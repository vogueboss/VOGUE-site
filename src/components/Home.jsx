import { getCovers } from "../data/catalog.js";
import TelegramIcon from "./TelegramIcon.jsx";

const BIO = [
  "VOGUE — музыкант из Москвы, работающий на стыке хип-хопа и музыкальных экспериментов.",
  "Творческий путь начался в 2020 году с создания битов, постепенно переросшего в самостоятельное вокальное исполнение и поиск собственного звучания. Со временем музыка стала пространством для экспериментов с формой, атмосферой и жанровыми границами.",
  "Хип-хоп остаётся основой творчества, но не ограничивает его рамками одного направления. Каждый релиз — отдельный этап музыкального поиска, отражающий изменения в звучании, настроении и творческом подходе.",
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
        <h1>VOGUE</h1>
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
