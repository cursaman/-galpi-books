"use client";
import { useState, useEffect, useRef, useContext, createContext } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export type Connection = { url: string; key: string } | null;
type Session = {
  client: SupabaseClient | null;
  user: User | null;
  loading: boolean;
  failed: boolean;
};
export const Account = createContext<Session>({
  client: null,
  user: null,
  loading: true,
  failed: false,
});
let clientPromise: Promise<SupabaseClient> | undefined;
export function SessionProvider({
  connection,
  children,
}: {
  connection: Connection;
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<Session>({
    client: null,
    user: null,
    loading: !!connection,
    failed: false,
  });
  useEffect(() => {
    if (!connection) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(connection.url, connection.key),
    );
    clientPromise
      .then((client) => {
        if (!active) return;
        const { data } = client.auth.onAuthStateChange((_event, value) => {
          if (active)
            setSession({
              client,
              user: value?.user ?? null,
              loading: false,
              failed: false,
            });
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => {
        if (active)
          setSession({
            client: null,
            user: null,
            loading: false,
            failed: true,
          });
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [connection]);
  // Remount on identity changes so a previous account's library never survives sign-out.
  return (
    <Account.Provider
      key={session.loading ? "loading" : (session.user?.id ?? "guest")}
      value={session}
    >
      {children}
    </Account.Provider>
  );
}

type Entry = {
  book_slug: string;
  saved: boolean;
  saved_at: string | null;
  page_index: number;
  paragraph_index: number;
  read_at: string | null;
};
type Entries = Record<string, Entry>;
const localKey = "galpi:library:v2",
  displayKey = "galpi:display:v2";
const blank = (book_slug: string): Entry => ({
  book_slug,
  saved: false,
  saved_at: null,
  page_index: 0,
  paragraph_index: 0,
  read_at: null,
});
const initial = { dark: false, size: 19 };
function guestBooks(legacy: {
  saved?: string[];
  pages?: Record<string, number>;
}): Entries {
  const stored = localStorage.getItem(localKey);
  if (stored) return JSON.parse(stored);
  const entries: Entries = {};
  const now = Date.now();
  for (const [i, slug] of (legacy.saved ?? []).entries()) {
    entries[slug] = {
      ...blank(slug),
      saved: true,
      saved_at: new Date(now - i).toISOString(),
    };
  }
  for (const [slug, page] of Object.entries(legacy.pages ?? {})) {
    entries[slug] = {
      ...(entries[slug] ?? blank(slug)),
      page_index: page,
      read_at: new Date(now).toISOString(),
    };
  }
  return entries;
}
export function useLibraryState() {
  const { client, user, loading } = useContext(Account);
  const uid = user?.id;
  const [display, setDisplay] = useState(initial);
  const [entries, setEntries] = useState<Entries>({});
  const latest = useRef<Entries>({});
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(0);
  const [revision, reload] = useState(0);
  const writes = useRef(Promise.resolve());
  const version = useRef(0);
  const dirty = useRef(new Map<string, Partial<Entry>>());
  const [unsynced, setUnsynced] = useState(false);

  useEffect(() => {
    if (loading) return;
    let active = true;
    try {
      const old = JSON.parse(localStorage.getItem("galpi:reader:v1") || "{}");
      const config =
        JSON.parse(localStorage.getItem(displayKey) || "null") ?? old;
      setDisplay({
        dark: !!config?.dark,
        size: Math.min(25, Math.max(15, Number(config?.size) || 19)),
      });
      if (!uid) {
        latest.current = guestBooks(old);
        setEntries(latest.current);
      }
    } catch {
      setFailure("이 브라우저에서 저장한 기록을 불러올 수 없습니다.");
    }
    if (!uid || !client) {
      setReady(true);
      return;
    }
    async function refresh() {
      const id = ++version.current;
      await writes.current;
      if (!active || dirty.current.size) return;
      try {
        const { data, error } = await client!
          .from("reader_books")
          .select("book_slug,saved,saved_at,page_index,paragraph_index,read_at")
          .eq("user_id", uid!)
          .limit(1000);
        if (!active || id !== version.current) return;
        if (error) throw error;
        latest.current = Object.fromEntries(
          (data as Entry[]).map((entry) => [entry.book_slug, entry]),
        );
        setEntries(latest.current);
        setReady(true);
        setFailure("");
      } catch {
        if (active && id === version.current)
          setFailure("서재를 불러오지 못했습니다. 연결을 확인해 주세요.");
      }
    }
    void refresh();
    const onFocus = () => {
      if (!document.querySelector("dialog[open]")) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, [client, uid, loading, revision]);

  function update(patch: Partial<typeof initial>) {
    const next = { ...display, ...patch };
    setDisplay(next);
    try {
      localStorage.setItem(displayKey, JSON.stringify(next));
    } catch {
      setFailure("화면 설정은 현재 탭에서만 유지됩니다.");
    }
  }
  function persist(slug: string, patch: Partial<Entry>) {
    if (!ready) return;
    const next = {
      ...latest.current,
      [slug]: { ...(latest.current[slug] ?? blank(slug)), ...patch },
    };
    latest.current = next;
    setEntries(next);
    if (!uid || !client) {
      try {
        localStorage.setItem(localKey, JSON.stringify(next));
      } catch {
        setFailure("서재 변경은 현재 탭에서만 유지됩니다.");
      }
      return;
    }
    version.current++;
    const change = { ...dirty.current.get(slug), ...patch };
    dirty.current.set(slug, change);
    setPending((n) => n + 1);
    writes.current = writes.current.then(async () => {
      try {
        if (dirty.current.get(slug) !== change) return;
        const { error } = await client
          .from("reader_books")
          .upsert(
            { user_id: uid, book_slug: slug, ...change },
            { onConflict: "user_id,book_slug", defaultToNull: false },
          );
        if (error) throw error;
        if (dirty.current.get(slug) === change) dirty.current.delete(slug);
        setUnsynced(dirty.current.size > 0);
      } catch {
        setUnsynced(true);
      } finally {
        setPending((n) => n - 1);
      }
    });
  }
  function retry() {
    if (!dirty.current.size) {
      reload((n) => n + 1);
      return;
    }
    for (const [slug, patch] of dirty.current) persist(slug, patch);
  }
  function toggle(slug: string) {
    const saved = !latest.current[slug]?.saved;
    persist(slug, { saved, saved_at: saved ? new Date().toISOString() : null });
  }
  function remember(slug: string, page: number, paragraph: number) {
    persist(slug, {
      page_index: page,
      paragraph_index: paragraph,
      read_at: new Date().toISOString(),
    });
  }
  function ordered(column: "saved_at" | "read_at") {
    return Object.values(entries)
      .filter((row) => (column === "saved_at" ? row.saved : !!row.read_at))
      .sort((a, b) => Date.parse(b[column] ?? "") - Date.parse(a[column] ?? ""))
      .map((row) => row.book_slug);
  }
  const problem =
    unsynced && !pending ? "서재에 저장하지 못한 변경이 있습니다." : failure;
  return {
    prefs: { ...display, saved: ordered("saved_at") },
    recent: ordered("read_at"),
    entries,
    ready,
    pending,
    problem,
    retry,
    toggle,
    remember,
    update,
  };
}
export const Preferences = createContext<ReturnType<
  typeof useLibraryState
> | null>(null);
export function useLibrary() {
  const value = useContext(Preferences);
  if (!value) throw Error("Missing library provider");
  return value;
}
