import { useEffect, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { flattenQueue, getCatalog } from "../data/catalog.js";
import { VOGUE_BIO } from "../data/bio.js";

const OPTIONS = [
  { id: "bio", label: "Биография VOGUE" },
  { id: "best", label: "Лучшие треки" },
  { id: "lyrics", label: "Поиск по тексту" },
];

function normalizeText(value) {
  return value.toLocaleLowerCase("ru").replace(/[ё]/g, "е");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }) {
  const terms = [...new Set(query.trim().split(/\s+/).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  if (terms.length === 0) return text;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "giu");
  return text.split(pattern).map((part, index) =>
    pattern.test(part) ? <mark key={`${part}-${index}`}>{part}</mark> : part,
  );
}

function fragmentFor(text, query) {
  const normalized = normalizeText(text);
  const firstTerm = normalizeText(query.trim().split(/\s+/)[0] || "");
  if (!firstTerm) return text.slice(0, 180);
  const position = normalized.indexOf(firstTerm);
  if (position < 0) return text.slice(0, 180);
  const start = Math.max(0, position - 70);
  const end = Math.min(text.length, position + 180);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export default function VogueNavigator() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [lyricsIndex, setLyricsIndex] = useState([]);
  const [bestIndex, setBestIndex] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [awaitingSearch, setAwaitingSearch] = useState(false);
  const messagesRef = useRef(null);
  const { playTrack } = usePlayer();

  useEffect(() => {
    Promise.all([
      fetch("/music/lyrics-index.json").then((response) => response.ok ? response.json() : []),
      fetch("/music/best-index.json").then((response) => response.ok ? response.json() : []),
    ])
      .then(([lyrics, best]) => {
        setLyricsIndex(lyrics);
        setBestIndex(best);
      })
      .catch(() => {
        setLyricsIndex([]);
        setBestIndex([]);
      });
  }, []);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          role: "navigator",
          text: "Привет. Я навигатор VOGUE. Что тебя интересует?",
          options: true,
        },
      ]);
    }
  }, [open, messages.length]);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, expandedId]);

  const addMessage = (role, text, extra = {}) => {
    setMessages((current) => [...current, { role, text, ...extra }]);
  };

  const showOptions = () => {
    setAwaitingSearch(false);
    setMessages((current) => [
      ...current,
      { role: "navigator", text: "Выбери раздел:", options: true },
    ]);
  };

  const showBiography = () => {
    addMessage("user", "Биография VOGUE");
    addMessage("navigator", VOGUE_BIO.join("\n\n"));
    setAwaitingSearch(false);
  };

  const showBestTracks = async () => {
    addMessage("user", "Лучшие треки");
    let tracks = bestIndex;
    if (tracks.length === 0) {
      try {
        const response = await fetch("/music/best-index.json");
        tracks = response.ok ? await response.json() : [];
        setBestIndex(tracks);
      } catch {
        tracks = [];
      }
    }
    if (tracks.length === 0) {
      addMessage("navigator", "Папка лучших треков пока пустая.");
      setAwaitingSearch(false);
      return;
    }
    addMessage("navigator", "Лучшие треки:", { best: tracks });
    setAwaitingSearch(false);
  };

  const startLyricsSearch = () => {
    addMessage("user", "Поиск по тексту");
    addMessage("navigator", "Введи слово или фразу для поиска в текстах песен.");
    setAwaitingSearch(true);
  };

  const searchLyrics = async (query) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    addMessage("user", cleaned);

    let index = lyricsIndex;
    if (index.length === 0) {
      try {
        const response = await fetch("/music/lyrics-index.json");
        index = response.ok ? await response.json() : [];
        setLyricsIndex(index);
      } catch {
        index = [];
      }
    }

    const words = normalizeText(cleaned).split(/\s+/).filter(Boolean);
    const matches = index.filter((entry) => {
      const text = normalizeText(entry.text);
      return words.every((word) => text.includes(word));
    });

    if (matches.length === 0) {
      addMessage("navigator", "Ничего не нашёл. Попробуй изменить поисковый запрос.");
      setAwaitingSearch(false);
      return;
    }

    addMessage("navigator", `Найдено совпадений: ${matches.length}`, {
      results: matches,
      query: cleaned,
    });
    setAwaitingSearch(false);
  };

  const routeQuery = (query) => {
    const normalized = normalizeText(query);
    if (normalized.includes("биограф") || normalized.includes("кто такой vogue") || normalized.includes("кто такой вог")) {
      showBiography();
      return;
    }
    if (normalized.includes("лучшие трек") || normalized.includes("топ трек")) {
      showBestTracks();
      return;
    }
    if (normalized.includes("поиск") || normalized.includes("текст")) {
      startLyricsSearch();
      return;
    }
    searchLyrics(query);
  };

  const handleOption = (id) => {
    if (id === "bio") showBiography();
    if (id === "best") showBestTracks();
    if (id === "lyrics") startLyricsSearch();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const query = input.trim();
    if (!query) return;
    setInput("");
    if (awaitingSearch) searchLyrics(query);
    else routeQuery(query);
  };

  const playBestTrack = (track) => {
    const catalog = getCatalog();
    const queue = flattenQueue(catalog);
    const normalizedTitle = normalizeText(track.title);
    const catalogTrack = queue.find((item) => normalizeText(item.title || "") === normalizedTitle);
    if (catalogTrack) playTrack(catalogTrack.id);
    else addMessage("navigator", `Трек «${track.title}» найден в папке BEST, но не найден в общем каталоге.`);
  };

  return (
    <>
      <button
        type="button"
        className={`navigator-fab${open ? " is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Закрыть навигатор" : "Открыть навигатор"}
        aria-expanded={open}
      >
        {open ? (
          <span className="navigator-close-icon" aria-hidden="true">×</span>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 4h16v12H8l-4 4V4Zm3 4h10M7 12h7" />
          </svg>
        )}
      </button>

      <aside className={`navigator-panel${open ? " is-open" : ""}`} aria-label="VOGUE NAVIGATOR" aria-hidden={!open}>
        <header className="navigator-header">
          <h2>VOGUE NAVIGATOR</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть">×</button>
        </header>

        <div className="navigator-messages" ref={messagesRef}>
          {messages.map((message, index) => (
            <div className={`navigator-message navigator-message-${message.role}`} key={`${message.role}-${index}`}>
              {message.text ? (
                <div className="navigator-message-text">
                  {message.text.split("\n").map((line, lineIndex) =>
                    line ? <p key={lineIndex}>{line}</p> : null,
                  )}
                </div>
              ) : null}

              {message.options ? (
                <div className="navigator-options">
                  {OPTIONS.map((option) => (
                    <button type="button" key={option.id} onClick={() => handleOption(option.id)}>
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}

              {message.best ? (
                <div className="navigator-best-list">
                  {message.best.map((track) => (
                    <button type="button" key={track.id} onClick={() => playBestTrack(track)}>
                      <span>{track.title}</span>
                      {track.artist ? <small>{track.artist}</small> : null}
                    </button>
                  ))}
                </div>
              ) : null}

              {message.results ? (
                <div className="navigator-results">
                  {message.results.map((entry) => {
                    const expanded = expandedId === entry.id;
                    return (
                      <article className="navigator-result" key={entry.id}>
                        <button
                          type="button"
                          className="navigator-result-summary"
                          onClick={() => setExpandedId(expanded ? null : entry.id)}
                          aria-expanded={expanded}
                        >
                          <strong>{entry.title}</strong>
                          <span>{entry.album || "Сингл"} · {entry.year || "Год не указан"}</span>
                          <small>
                            <HighlightedText text={fragmentFor(entry.text, message.query)} query={message.query} />
                          </small>
                        </button>
                        {expanded ? (
                          <div className="navigator-full-text">
                            {entry.text.split("\n").map((line, lineIndex) => (
                              <p key={lineIndex}>
                                {line ? <HighlightedText text={line} query={message.query} /> : "\u00A0"}
                              </p>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                  <button type="button" className="navigator-more" onClick={showOptions}>
                    Вернуться к вариантам
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <form className="navigator-form" onSubmit={handleSubmit}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={awaitingSearch ? "Слово или фраза…" : "Напиши запрос…"}
            aria-label="Запрос навигатора"
          />
          <button type="submit" aria-label="Отправить">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m3 11 17-8-8 17-2-7-7-2Zm7 2 10-10" />
            </svg>
          </button>
        </form>
      </aside>
    </>
  );
}
