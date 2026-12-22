"use client";
import { useContext, useRef, useState } from "react";
import { UserRound, X, LogOut, BookOpen } from "lucide-react";
import { Account, useLibrary } from "./state";

export function AccountButton() {
  const { client, user, failed } = useContext(Account);
  const { pending, problem } = useLibrary();
  const dialog = useRef<HTMLDialogElement>(null);
  const [join, setJoin] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  if (failed)
    return (
      <a className="login" href="/library">
        다시 연결
      </a>
    );
  if (!client) return null;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    setBusy(true);
    setMessage("");
    try {
      const result = join
        ? await client.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: location.origin + "/library" },
          })
        : await client.auth.signInWithPassword({ email, password });
      if (result.error) {
        setMessage(
          result.error.status === 429
            ? "요청이 많습니다. 잠시 후 다시 시도해 주세요."
            : join
              ? "가입하지 못했습니다. 이메일과 비밀번호 조건을 확인해 주세요."
              : "이메일과 비밀번호 또는 이메일 인증 여부를 확인해 주세요.",
        );
        return;
      }
      form.reset();
      if (join && !result.data.session) {
        setJoin(false);
        setMessage("메일함에서 인증 링크를 확인한 뒤 로그인해 주세요.");
      } else dialog.current?.close();
    } catch {
      setMessage("연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="login"
        aria-label={user ? "계정 관리" : "로그인"}
        onClick={() => {
          setMessage("");
          setJoin(false);
          dialog.current?.showModal();
        }}
      >
        <UserRound size={18} />
        <span>{user ? "내 계정" : "로그인"}</span>
      </button>
      <dialog
        className="accountModal"
        ref={dialog}
        aria-labelledby="account-title"
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <div className="modalHead">
          <BookOpen size={28} />
          <button
            aria-label="계정 창 닫기"
            onClick={() => dialog.current?.close()}
          >
            <X size={22} />
          </button>
        </div>
        <h2 id="account-title">
          {user ? "내 계정" : join ? "이메일로 가입하기" : "갈피 로그인"}
        </h2>
        {user ? (
          <>
            <p>{user.email}</p>
            {problem && (
              <p role="alert">
                저장 오류가 있습니다. 로그아웃하면 동기화되지 않은 변경이 사라질
                수 있어요.
              </p>
            )}
            <button
              className="primary"
              disabled={busy || !!pending}
              onClick={async () => {
                setBusy(true);
                try {
                  const { error } = await client.auth.signOut({
                    scope: "local",
                  });
                  if (error) throw error;
                  dialog.current?.close();
                } catch {
                  setMessage("로그아웃하지 못했습니다. 다시 시도해 주세요.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <LogOut size={17} />
              로그아웃
            </button>
          </>
        ) : (
          <>
            <p>
              로그인하면 다른 기기에서도 같은 서재에서 이어 읽을 수 있어요.
              비회원 기록은 이 기기에 따로 남아요.
            </p>
            <form onSubmit={submit} key={String(join)}>
              <label>
                이메일
                <input
                  required
                  type="email"
                  autoComplete="email"
                  name="email"
                  placeholder="reader@example.com"
                  maxLength={254}
                />
              </label>
              <label>
                비밀번호
                <input
                  required
                  type="password"
                  name="password"
                  minLength={join ? 8 : 1}
                  placeholder={
                    join ? "8자 이상 입력하세요" : "비밀번호를 입력하세요"
                  }
                  autoComplete={join ? "new-password" : "current-password"}
                />
              </label>
              <button className="primary" disabled={busy}>
                {busy ? "확인 중…" : join ? "가입하기" : "이메일로 로그인"}
              </button>
            </form>
            <button
              className="switchMode"
              disabled={busy}
              onClick={() => {
                setJoin(!join);
                setMessage("");
              }}
            >
              {join ? "이미 계정이 있어요" : "이메일로 가입하기"}
            </button>
          </>
        )}
        {message && <p role="status">{message}</p>}
      </dialog>
    </>
  );
}
