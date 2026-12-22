"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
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
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { matches, type Book } from "./books";
import {
  Account,
  Preferences,
  useLibraryState,
  useLibrary,
} from "./library/state";
import { AccountButton } from "./library/account";
const Books = createContext<Book[]>([]);
const HasPreviousPage = createContext(false);
const path = (b: Book) => "/books/" + b.slug;
export function Shell({
  children,
  books,
}: {
  children: React.ReactNode;
  books: Book[];
}) {
  const route = usePathname();
  const firstRoute = useRef(route);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => {
    if (route !== firstRoute.current) setNavigated(true);
  }, [route]);
  const state = useLibraryState();
  const { prefs, problem, retry } = state;
  const { user } = useContext(Account);
  return (
    <Books.Provider value={books}>
      <Preferences.Provider value={state}>
        <div className={prefs.dark ? "site dark" : "site"}>
          <Header />
          {problem && (
            <p role="alert" className="syncAlert">
              {problem} {user && <button onClick={retry}>다시 시도</button>}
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
    </Books.Provider>
  );
}

function Header() {
  const books = useContext(Books);
  const route = usePathname(),
    router = useRouter();
  const { prefs, update } = useLibrary();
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
  const results = books.filter((b) => matches(b, query));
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
            field.current?.blur();
            show(false);
            router.push(
              query.trim()
                ? "/browse?q=" + encodeURIComponent(query.trim())
                : "/browse",
            );
            setQuery("");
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
            maxLength={80}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => show(true)}
          />
          {!query && <kbd>/</kbd>}
          {active && (
            <div className="results">
              <b>{query ? "검색 결과" : "추천 도서"}</b>
              {results.slice(0, 6).map((b) => (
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
              {!results.length && (
                <>
                  <p>일치하는 책이 없습니다.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      field.current?.focus();
                    }}
                  >
                    검색어 지우기
                  </button>
                </>
              )}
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
        <AccountButton />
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
        fill
        alt={book.title + " 표지"}
      />
    </span>
  );
}
function Save({ book, compact = false }: { book: Book; compact?: boolean }) {
  const { prefs, toggle, ready } = useLibrary(),
    saved = prefs.saved.includes(book.slug);
  const label = saved ? "서재에서 빼기" : "서재에 담기";
  return (
    <button
      className={"save" + (saved ? " saved" : "")}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      disabled={!ready}
      onClick={() => toggle(book.slug)}
    >
      <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
      {!compact && label}
    </button>
  );
}
function Read({ book }: { book: Book }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const route = usePathname();
  const { prefs, update, entries, remember, ready, pending, problem } =
    useLibrary();
  const entry = entries[book.slug];
  const saved = entry?.page_index ?? 0;
  const paragraph = entry?.paragraph_index ?? 0;
  const scroller = useRef<HTMLElement>(null);
  const target = useRef(0);
  const targetScroll = useRef(0);
  const index =
    Number.isInteger(saved) && saved > 0
      ? Math.min(saved, (pages.length || book.page_count) - 1)
      : 0;
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    async function load() {
      try {
        const res = await fetch("/api/preview/" + book.slug, {
          signal: ctrl.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("unavailable");
        const data = await res.json();
        if (!data.pages?.length) throw new Error("empty");
        if (!ctrl.signal.aborted) {
          setPages(data.pages);
          remember(book.slug, index, paragraph);
        }
      } catch {
        if (!ctrl.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => ctrl.abort();
  }, [book.slug, open]);
  function go(i: number) {
    target.current = 0;
    remember(book.slug, i, 0);
  }
  useEffect(() => {
    const el = scroller.current;
    if (!el || !pages.length || !open) return;
    if (target.current > 0)
      el.querySelectorAll("p")[target.current]?.scrollIntoView({
        block: "start",
      });
    else el.scrollTop = 0;
    targetScroll.current = el.scrollTop;
  }, [pages, index, open]);
  return (
    <>
      <button
        className="primary"
        disabled={!ready}
        onClick={() => {
          target.current = paragraph;
          setFailed(false);
          setPages([]);
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <BookOpen size={19} />
        {entry?.read_at ? "이어 읽기" : "미리 읽기"}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        aria-label={book.title + " 미리 읽기"}
        onKeyDown={(e) => {
          if (!pages.length) return;
          if (e.key === "ArrowRight" && index < pages.length - 1) go(index + 1);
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
          {!pages.length ? (
            <div className="empty" role="status">
              {failed
                ? "미리 읽기를 불러오지 못했습니다. 창을 닫고 다시 시도해 주세요."
                : "책을 펼치는 중입니다…"}
            </div>
          ) : (
            <>
              <div className="readProgress">
                <span
                  style={{ width: ((index + 1) / pages.length) * 100 + "%" }}
                />
              </div>
              <article
                style={{ fontSize: prefs.size + "px" }}
                ref={scroller}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  if (Math.abs(el.scrollTop - targetScroll.current) < 5) return;
                  const line = el.getBoundingClientRect().top + 65;
                  const next = Array.from(
                    el.querySelectorAll("p"),
                  ).findLastIndex((p) => p.getBoundingClientRect().top <= line);
                  if (next >= 0 && next !== paragraph) {
                    targetScroll.current = el.scrollTop;
                    remember(book.slug, index, next);
                  }
                }}
              >
                <small>{book.author} 지음</small>
                <h2>{book.chapter}</h2>
                {pages[index].split("\n\n").map((p, i) => (
                  <p className="passage" key={i}>
                    <button
                      aria-label={i + 1 + "번째 문단에 책갈피"}
                      aria-pressed={i === paragraph}
                      title="여기서 이어 읽기"
                      onClick={() => {
                        targetScroll.current = scroller.current?.scrollTop ?? 0;
                        remember(book.slug, index, i);
                      }}
                    >
                      <Bookmark
                        size={17}
                        fill={i === paragraph ? "currentColor" : "none"}
                      />
                    </button>
                    {p}
                  </p>
                ))}
                {index === pages.length - 1 && (
                  <div className="end">
                    미리 읽기가 끝났습니다.
                    <Save book={book} />
                    <button
                      className="toDetail"
                      onClick={() => {
                        ref.current?.close();
                        if (route !== path(book)) router.push(path(book));
                      }}
                    >
                      도서 상세로 돌아가기
                      <ChevronRight size={17} />
                    </button>
                  </div>
                )}
              </article>
              <div role="status" className="readStatus">
                {problem ||
                  (pending
                    ? "저장 중…"
                    : paragraph + 1 + "번째 문단에 책갈피를 꽂았어요")}
              </div>
              <div className="pager">
                <button disabled={!index} onClick={() => go(index - 1)}>
                  <ChevronLeft size={17} />
                  이전
                </button>
                <span aria-live="polite">
                  {index + 1} / {pages.length}
                </span>
                {index < pages.length - 1 ? (
                  <button onClick={() => go(index + 1)}>
                    다음
                    <ChevronRight size={17} />
                  </button>
                ) : (
                  <button onClick={() => go(0)}>처음으로</button>
                )}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
function Hero() {
  const books = useContext(Books).slice(0, 3);
  const [slide, set] = useState(0),
    b = books[slide] ?? books[0];
  if (!b) return null;
  return (
    <section className={"hero slide" + b.cover} aria-label="오늘의 추천 도서">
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
      {books.length > 1 && (
        <div className="slides">
          <button
            aria-label="이전 추천 도서"
            onClick={() => set((slide + books.length - 1) % books.length)}
          >
            <ChevronLeft size={18} />
          </button>
          <span aria-live="polite">0{slide + 1}</span>
          <div className="track">
            <i style={{ width: ((slide + 1) / books.length) * 100 + "%" }} />
          </div>
          0{books.length}
          <button
            aria-label="다음 추천 도서"
            onClick={() => set((slide + 1) % books.length)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
export function Browse() {
  const params = useSearchParams();
  return (
    <Catalog
      mode="browse"
      query={params.get("q")?.trim().slice(0, 80) || ""}
      genre={params.get("genre") || "전체"}
      sort={params.get("sort") || ""}
    />
  );
}
export function Catalog({
  mode,
  query = "",
  genre = "전체",
  sort = "",
}: {
  mode: "home" | "browse" | "library";
  query?: string;
  genre?: string;
  sort?: string;
}) {
  const { prefs, ready, recent, entries, pending, problem } = useLibrary();
  const { user, client } = useContext(Account);
  const [history, setHistory] = useState(false);
  const books = useContext(Books);
  const genres = ["전체", ...new Set(books.map((b) => b.category))];
  const category = genres.includes(genre) ? genre : "전체";
  const sorting = sort === "title" || sort === "author" ? sort : "";
  function change(q: string, g: string, s: string) {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (g !== "전체") p.set("genre", g);
    if (s) p.set("sort", s);
    window.history.replaceState(
      null,
      "",
      p.size ? "/browse?" + p.toString() : "/browse",
    );
  }
  const home = mode === "home",
    library = mode === "library";
  const order = library
    ? (history ? recent : prefs.saved)
        .map((id) => books.find((b) => b.slug === id)!)
        .filter(Boolean)
    : home
      ? [...books.slice(1, 6), ...books.slice(0, 1)]
      : books;
  const items = order.filter(
    (b) =>
      (category === "전체" || b.category === category) && matches(b, query),
  );
  if (sorting) items.sort((a, b) => a[sorting].localeCompare(b[sorting], "ko"));
  const Heading = home ? "h2" : "h1";
  return (
    <>
      {home && <Hero />}
      <section className="catalog">
        <div className="sectionTitle">
          <Heading>
            {home ? "에디터 추천" : library ? "내 서재" : "둘러보기"}
          </Heading>
          {mode === "browse" && (
            <label className="ordering">
              <select
                aria-label="도서 정렬"
                value={sorting}
                onChange={(e) => change(query, category, e.target.value)}
              >
                <option value="">추천순</option>
                <option value="title">제목순</option>
                <option value="author">저자순</option>
              </select>
              <ChevronDown size={17} />
            </label>
          )}
          {home && (
            <Link href="/browse">
              전체 보기
              <ChevronRight size={17} />
            </Link>
          )}
        </div>
        {library && (
          <>
            <div className="shelfInfo">
              <span>
                {user
                  ? pending
                    ? "저장 중…"
                    : problem
                      ? "동기화 확인 필요"
                      : "계정 서재"
                  : client
                    ? "비회원 기록은 이 브라우저에 저장됩니다."
                    : "이 브라우저에 저장된 서재입니다."}
              </span>
            </div>
            <div className="shelfTabs" role="group" aria-label="서재 보기">
              <button aria-pressed={!history} onClick={() => setHistory(false)}>
                담은 책{" "}
                <span>
                  {
                    prefs.saved.filter((id) => books.some((b) => b.slug === id))
                      .length
                  }
                </span>
              </button>
              <button aria-pressed={history} onClick={() => setHistory(true)}>
                최근 읽은 책{" "}
                <span>
                  {
                    recent.filter((id) => books.some((b) => b.slug === id))
                      .length
                  }
                </span>
              </button>
            </div>
            {!ready && !problem && (
              <p role="status">서재를 불러오는 중입니다…</p>
            )}
          </>
        )}
        {mode === "browse" && (
          <>
            <div className="filters" role="group" aria-label="장르 선택">
              {genres.map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => change(query, c, sorting)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="summary">
              {query && (
                <button
                  className="term"
                  aria-label="검색어 삭제"
                  onClick={() => change("", category, sorting)}
                >
                  <span>{query}</span>
                  <X size={16} />
                </button>
              )}
              <span role="status">
                {query ? "검색 결과 " : "전체 "}
                <b>{items.length}권</b>
              </span>
              {(!!query || category !== "전체" || sorting) && (
                <button
                  className="reset"
                  onClick={() => change("", "전체", "")}
                >
                  <RotateCcw size={15} />
                  초기화
                </button>
              )}
            </div>
          </>
        )}
        {!library && !items.length && (
          <div className="empty">
            <Search size={36} />
            <h2>
              {books.length
                ? "조건에 맞는 책이 없어요"
                : "아직 공개된 책이 없어요"}
            </h2>
            {!!books.length && (
              <>
                <p>검색어를 바꾸거나 다른 장르를 선택해 보세요.</p>
                <button
                  className="primary"
                  onClick={() => change("", "전체", "")}
                >
                  모든 책 보기
                </button>
              </>
            )}
          </div>
        )}
        <div className="grid">
          {items.map((b) => (
            <div key={b.slug} className="shelfItem">
              <Link className="card" href={path(b)}>
                <Cover book={b} />
                <h3>{b.title}</h3>
                <span>{b.author}</span>
                {library && entries[b.slug]?.read_at && (
                  <small>
                    {Math.min(entries[b.slug].page_index + 1, b.page_count)} /{" "}
                    {b.page_count}쪽 &nbsp;{" "}
                    {entries[b.slug].paragraph_index + 1}번째 문단
                  </small>
                )}
              </Link>
              {library && (
                <>
                  <Save book={b} compact />
                  {entries[b.slug]?.read_at && <Read book={b} />}
                </>
              )}
            </div>
          ))}
        </div>
        {library && ready && !items.length && (
          <div className="empty">
            <LibraryBig size={38} />
            <h2>
              {history ? "최근 읽은 책이 없어요" : "아직 서재가 비어 있어요"}
            </h2>
            <p>
              {history
                ? "책을 미리 읽으면 여기에 기록됩니다."
                : "책의 책갈피 버튼을 눌러 여기에 담아 보세요."}
            </p>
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
  const books = useContext(Books);
  const related = books
    .filter((b) => b.slug !== book.slug)
    .sort(
      (a, b) =>
        Number(b.category === book.category) -
        Number(a.category === book.category),
    )
    .slice(0, 3);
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
          <div className="excerpt">
            <BookOpen size={17} />
            {book.chapter}
            <span>{book.page_count}쪽 미리 읽기</span>
          </div>
          <div className="actions">
            <Read key={book.slug} book={book} />
            <Save book={book} />
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="also">
          <h2>함께 읽기 좋은 책</h2>
          <div>
            {related.map((b) => (
              <Link key={b.slug} href={path(b)}>
                <Cover book={b} />
                <div>
                  <h3>{b.title}</h3>
                  <p>{b.author}</p>
                </div>
                <ChevronRight size={18} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
