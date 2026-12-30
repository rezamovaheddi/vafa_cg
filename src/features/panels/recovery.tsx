"use client";
import { useState, type FormEvent } from "react";
import { api } from "./api";

export function Recovery({
  token,
  done,
}: {
  token: string;
  done: (changed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api(token ? "/auth/reset-password" : "/auth/forgot-password", {
        method: "POST",
        data: token ? { ...data, token } : data,
      });
      if (token) done(true);
      else
        setNotice(
          "اگر این ایمیل برای حسابی ثبت شده باشد، لینک بازیابی ارسال می‌شود.",
        );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="vp-glass vp-blocked">
      <h1>{token ? "انتخاب رمز عبور جدید" : "بازیابی رمز عبور"}</h1>
      <form className="vp-form" onSubmit={submit}>
        {token ? (
          <>
            <label className="vp-field">
              رمز جدید
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
              />
            </label>
            <label className="vp-field">
              تکرار رمز جدید
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
              />
            </label>
          </>
        ) : (
          <label className="vp-field">
            ایمیل
            <input name="email" type="email" autoComplete="email" required />
          </label>
        )}
        {notice && <p role="status">{notice}</p>}
        {error && (
          <p role="alert" className="vp-error">
            {error}
          </p>
        )}
        <button className="vp-primary" disabled={busy || !!notice}>
          {token ? "تغییر رمز" : "ارسال پیوند بازیابی"}
        </button>
      </form>
      <button className="vp-text-button" onClick={() => done(false)}>
        بازگشت به ورود
      </button>
    </main>
  );
}
