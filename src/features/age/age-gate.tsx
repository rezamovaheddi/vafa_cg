"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

type Choice = "yes" | "no";
const key = "vafa_age";
function remembered(): Choice | null {
  let cookie: string | undefined,
    local: string | null = null;
  try {
    cookie = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(key + "="))
      ?.slice(key.length + 1);
  } catch {
    /* Storage can be disabled by browser settings. */
  }
  try {
    local = localStorage.getItem(key);
  } catch {
    /* Storage can be disabled by browser settings. */
  }
  if (cookie === "no" || local === "no") return "no";
  return cookie === "yes" || local === "yes" ? "yes" : null;
}
function persist(value: Choice) {
  try {
    document.cookie =
      key +
      "=" +
      value +
      "; Path=/; Max-Age=34560000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  } catch {
    /* Storage can be disabled by browser settings. */
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage can be disabled by browser settings. */
  }
}
export function AgeGate({
  denied,
  children,
}: {
  denied: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("age");
  const brand = useTranslations("brand");
  const [choice, setChoice] = useState<Choice | null>(denied ? "no" : null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    function sync() {
      const value = denied ? "no" : remembered();
      if (value) persist(value);
      setChoice(value);
    }
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [denied]);
  useEffect(() => {
    if (choice !== "yes") title.current?.focus();
  }, [choice]);
  function answer(value: Choice) {
    const final = remembered() === "no" ? "no" : value;
    persist(final);
    setChoice(final);
  }
  if (choice === "yes") return children;
  return (
    <div className="age-screen">
      <section
        className="age-glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="age-title"
      >
        <p className="mb-5 text-gold font-bold">{brand("name")}</p>
        <h1 id="age-title" ref={title} tabIndex={-1}>
          {choice === "no" ? t("denied") : t("question")}
        </h1>
        {choice !== "no" && (
          <div className="age-options">
            <button type="button" onClick={() => answer("yes")}>
              {t("yes")}
            </button>
            <button type="button" onClick={() => answer("no")}>
              {t("no")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
