"use client";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useState, useRef, useEffect, useContext, createContext } from "react";
import {
  BookOpen,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  Moon,
  Sun,
  Search,
  X,
  ArrowLeft,
  Minus,
  Plus,
  LibraryBig,
  Sparkles,
} from "lucide-react";
import { books, type Book } from "./data";

const initial = {
  dark: false,
  saved: [] as string[],
  pages: {} as Record<string, number>,
  size: 19,
};
type Prefs = typeof initial;
const Preferences = createContext<{
  prefs: Prefs;
  update: (v: Partial<Prefs>) => void;
  ready: boolean;
}>({ prefs: initial, update: () => {}, ready: false });
const key = "galpi:reader:v1";
const HasPreviousPage = createContext(false);
const path = (b: Book) => "/books/" + b.slug;
export function Shell({ children }: { children: React.ReactNode }) {
  const route = usePathname();
  const firstRoute = useRef(route);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => {
    if (route !== firstRoute.current) setNavigated(true);
  }, [route]);
  const [prefs, setPrefs] = useState(initial);
  const [ready, setReady] = useState(false);
  const [warning, warn] = useState(false);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(key) || "null");
      if (p && Array.isArray(p.saved) && p.pages)
        setPrefs({ ...initial, ...p });
    } catch {
      warn(true);
    }
    setReady(true);
  }, []);
  function update(v: Partial<Prefs>) {
    const next = { ...prefs, ...v };
    setPrefs(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  return (
    <Preferences.Provider value={{ prefs, update, ready }}>
      <div className={prefs.dark ? "site dark" : "site"}>
        <Header />
        {warning && (
          <p role="alert">
            브라우저 저장소를 사용할 수 없어 변경 사항은 이 탭에서만 유지됩니다.
          </p>
        )}
        <main className="wrap">
          <HasPreviousPage.Provider value={navigated}>
            {children}
          </HasPreviousPage.Provider>
        </main>
        <footer className="wrap">
          갈피 &nbsp; 전자책 미리보기{" "}
          <span>이곳의 책과 작가는 모두 가상입니다.</span>
        </footer>
      </div>
    </Preferences.Provider>
  );
}

function Header() {
  const route = usePathname(),
    router = useRouter();
  const { prefs, update } = useContext(Preferences);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(""),
    [active, show] = useState(false);
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement !== field.current &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        field.current?.focus();
      }
      if (e.key === "Escape") field.current?.blur();
    }
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);
  const results = books.filter((b) =>
    (b.title + b.author)
      .replaceAll(" ", "")
      .includes(query.replaceAll(" ", "")),
  );
  return (
    <header>
      <div className="wrap top">
        <Link href="/" className="logo" aria-label="갈피 홈">
          <svg
            width="36"
            height="34"
            viewBox="0 0 38 34"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M1 5Q1 3 3 3Q11 3 17.5 8V32Q10 27 2 27Q1 27 1 25Z" />
            <path d="M20 8Q26 3 35 3Q37 3 37 5V25Q37 27 35 27Q26 27 20 32Z" />
            <path d="M26 5V18L29 15L32 17V3Z" fill="white" />
          </svg>
          갈피
        </Link>
        <nav>
          {[
            ["/", "홈"],
            ["/browse", "둘러보기"],
            ["/library", "내 서재"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={route === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (results.length) {
              field.current?.blur();
              router.push(query.trim() ? path(results[0]) : "/browse");
            }
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) show(false);
          }}
          className="search"
        >
          <Search size={20} />
          <input
            type="search"
            ref={field}
            aria-label="도서명 또는 저자 검색"
            placeholder="도서명, 저자 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => show(true)}
          />
          {!query && <kbd>/</kbd>}
          {active && (
            <div className="results">
              <b>{query ? "검색 결과" : "추천 도서"}</b>
              {results.map((b) => (
                <Link
                  key={b.slug}
                  href={path(b)}
                  onClick={() => {
                    show(false);
                    setQuery("");
                  }}
                >
                  <span>{b.title}</span>
                  {b.author}
                </Link>
              ))}
              {!results.length && <p>일치하는 책이 없습니다.</p>}
            </div>
          )}
        </form>
        <button
          className="theme"
          aria-label={prefs.dark ? "밝은 모드" : "어두운 모드"}
          onClick={() => update({ dark: !prefs.dark })}
        >
          {prefs.dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </header>
  );
}
function Cover({ book, priority = false }: { book: Book; priority?: boolean }) {
  return (
    <span className="cover">
      <Image
        src={"/book" + book.cover + ".webp"}
        unoptimized
        priority={priority}
        width={508}
        height={508}
        alt={book.title + " 표지"}
      />
    </span>
  );
}
function Save({ book, compact = false }: { book: Book; compact?: boolean }) {
  const { prefs, update } = useContext(Preferences),
    saved = prefs.saved.includes(book.slug);
  const label = saved ? "서재에서 빼기" : "서재에 담기";
  return (
    <button
      className={"save" + (saved ? " saved" : "")}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      onClick={() =>
        update({
          saved: saved
            ? prefs.saved.filter((id) => id !== book.slug)
            : [book.slug, ...prefs.saved],
        })
      }
    >
      <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
      {!compact && label}
    </button>
  );
}
function Read({ book }: { book: Book }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { prefs, update } = useContext(Preferences);
  const index = prefs.pages[book.slug] || 0;
  function go(i: number) {
    update({ pages: { ...prefs.pages, [book.slug]: i } });
    ref.current?.querySelector("article")?.scrollTo(0, 0);
  }
  return (
    <>
      <button className="primary" onClick={() => ref.current?.showModal()}>
        <BookOpen size={19} />
        {index ? "이어 읽기" : "미리 읽기"}
      </button>
      <dialog
        ref={ref}
        aria-label={book.title + " 미리 읽기"}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" && index < book.pages.length - 1)
            go(index + 1);
          if (e.key === "ArrowLeft" && index) go(index - 1);
        }}
      >
        <div className="reader">
          <div className="toolbar">
            <b>{book.title}</b>
            <button
              aria-label="글자 작게"
              disabled={prefs.size <= 15}
              onClick={() => update({ size: prefs.size - 2 })}
            >
              <Minus size={16} />
            </button>
            가
            <button
              aria-label="글자 크게"
              disabled={prefs.size >= 25}
              onClick={() => update({ size: prefs.size + 2 })}
            >
              <Plus size={16} />
            </button>
            <button aria-label="닫기" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </div>
          <article style={{ fontSize: prefs.size }}>
            <small>{book.author} 지음</small>
            <h2>{book.chapter}</h2>
            {book.pages[index].split("\n\n").map((p) => (
              <p key={p}>{p}</p>
            ))}
            {index === book.pages.length - 1 && (
              <div className="end">
                미리 읽기가 끝났습니다.
                <Save book={book} />
              </div>
            )}
          </article>
          <div className="pager">
            <button disabled={!index} onClick={() => go(index - 1)}>
              <ChevronLeft size={17} />
              이전
            </button>
            <span aria-live="polite">
              {index + 1} / {book.pages.length}
            </span>
            {index < book.pages.length - 1 ? (
              <button onClick={() => go(index + 1)}>
                다음
                <ChevronRight size={17} />
              </button>
            ) : (
              <button onClick={() => go(0)}>처음으로</button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
function Hero() {
  const [slide, set] = useState(0),
    b = books[slide];
  return (
    <section className={"hero slide" + slide} aria-label="오늘의 추천 도서">
      <div className="blurb" key={b.slug}>
        <div className="pick">
          <Sparkles size={17} fill="currentColor" />
          오늘의 추천 도서
        </div>
        <h1>
          <Link href={path(b)}>{b.title}</Link>
        </h1>
        <p>{b.line}</p>
        <div className="actions">
          <Read book={b} />
          <Save book={b} compact />
        </div>
      </div>
      <Link
        className="feature"
        href={path(b)}
        aria-label={b.title + " 상세 보기"}
      >
        <Cover book={b} priority />
      </Link>
      <div className="slides">
        <button
          aria-label="이전 추천 도서"
          onClick={() => set((slide + 2) % 3)}
        >
          <ChevronLeft size={18} />
        </button>
        <span aria-live="polite">0{slide + 1}</span>
        <div className="track">
          <i style={{ width: ((slide + 1) / 3) * 100 + "%" }} />
        </div>
        03
        <button
          aria-label="다음 추천 도서"
          onClick={() => set((slide + 1) % 3)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
export function Catalog({ mode }: { mode: "home" | "browse" | "library" }) {
  const { prefs, ready } = useContext(Preferences),
    [category, filter] = useState("전체");
  const home = mode === "home",
    library = mode === "library";
  const order = library
    ? prefs.saved.map((id) => books.find((b) => b.slug === id)!).filter(Boolean)
    : home
      ? [1, 2, 3, 4, 5, 0].map((i) => books[i])
      : books;
  const items = order.filter(
    (b) => category === "전체" || b.category === category,
  );
  const Heading = home ? "h2" : "h1";
  return (
    <>
      {home && <Hero />}
      <section className="catalog">
        <div className="sectionTitle">
          <Heading>
            {home ? "에디터 추천" : library ? "내 서재" : "둘러보기"}
          </Heading>
          {home && (
            <Link href="/browse">
              전체 보기
              <ChevronRight size={17} />
            </Link>
          )}
        </div>
        {library && (
          <p className="note">이 브라우저에 저장한 책 {items.length}권</p>
        )}
        {mode === "browse" && (
          <div className="filters">
            {["전체", "소설", "에세이", "자연", "SF"].map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => filter(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="grid">
          {items.map((b) => (
            <Link className="card" key={b.slug} href={path(b)}>
              <Cover book={b} />
              <h3>{b.title}</h3>
              <span>{b.author}</span>
              {library && prefs.pages[b.slug] > 0 && (
                <small>
                  읽던 곳 {prefs.pages[b.slug] + 1} / {b.pages.length}
                </small>
              )}
            </Link>
          ))}
        </div>
        {library && ready && !items.length && (
          <div className="empty">
            <LibraryBig size={38} />
            <h2>아직 서재가 비어 있어요</h2>
            <p>책의 책갈피 버튼을 눌러 여기에 담아 보세요.</p>
            <Link className="primary" href="/browse">
              도서 둘러보기
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
export function Detail({ book }: { book: Book }) {
  const router = useRouter();
  const hasPrevious = useContext(HasPreviousPage);
  return (
    <>
      <button
        className="back"
        onClick={() => {
          if (hasPrevious) router.back();
          else router.push("/browse");
        }}
      >
        <ArrowLeft size={19} />
        돌아가기
      </button>
      <section className="detail">
        <Cover book={book} priority />
        <div>
          <b>{book.category}</b>
          <h1>{book.title}</h1>
          <span>{book.author} 지음</span>
          <p>{book.intro}</p>
          <div className="actions">
            <Read book={book} />
            <Save book={book} />
          </div>
        </div>
      </section>
    </>
  );
}
