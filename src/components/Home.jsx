import { getCovers } from "../data/catalog.js";
import TelegramIcon from "./TelegramIcon.jsx";

const BIO = [
  "Творческий путь начался в 2020 году с создания битов, постепенно переросшего в самостоятельное вокальное и музыкальное творчество.",
  "Хип-хоп остаётся основой творчества, но не ограничивает его рамками одного направления. Каждый релиз — от микстейпов до синглов — отражает желание пробовать новое и строить собственный звук.",
];

const STATS = [
  { value: "2020", label: "первые биты" },
  { value: "7", label: "альбомов" },
  { value: "41", label: "синглов" },
];

export default function Home() {
  const covers = getCovers();
  const heroImage = covers.artwork ?? covers.portrait ?? null;

  return (
    <section className="home">
      <div className="home-copy">
        <h1>
          Музыкант из Москвы.
          <br />
          Хип-хоп и музыкальные
          <br />
          эксперименты.
        </h1>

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
          <span>Канал в Telegram</span>
        </a>

        <div className="home-stats" aria-label="Статистика артиста">
          {STATS.map((stat) => (
            <div key={stat.label} className="stat-item">
              <span className="stat-value">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="home-art">
        {heroImage ? (
          <img src={heroImage} alt="VOGUE" className="home-cover" />
        ) : (
          <div className="home-cover placeholder-cover" aria-label="Обложка VOGUE">
            <span>VOGUE</span>
          </div>
        )}
      </div>
    </section>
  );
}
