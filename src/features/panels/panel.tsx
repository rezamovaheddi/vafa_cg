"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  ArrowDownLeft,
  ArrowUpLeft,
  BookOpen,
  Boxes,
  ChartNoAxesCombined,
  CircleHelp,
  Eye,
  EyeOff,
  Heart,
  House,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingBag,
  Sun,
  UserRound,
} from "lucide-react";
import { api, ApiError, type User } from "./api";
import { Recovery } from "./recovery";
import { Workspace } from "./workspace";

const customer = [
  ["overview", "نمای کلی", House],
  ["orders", "سفارش‌ها", Package],
  ["wishlist", "علاقه‌مندی‌ها", Heart],
  ["profile", "پروفایل", UserRound],
  ["catalog", "کتاب‌فروشی", BookOpen],
  ["cart", "سبد خرید", ShoppingBag],
  ["addresses", "آدرس‌ها", Package],
  ["payments", "پرداخت‌ها", ChartNoAxesCombined],
  ["notifications", "اعلان‌ها", Menu],
  ["support", "پشتیبانی", CircleHelp],
] as const;
const staff = [
  ["overview", "نمای کلی", House],
  ["products", "محصولات", BookOpen],
  ["orders", "سفارش‌ها", Package],
  ["inventory", "موجودی", Boxes],
  ["categories", "دسته‌بندی‌ها", Menu],
  ["reports", "گزارش فروش", ChartNoAxesCombined],
  ["users", "کاربران", UserRound],
  ["payments", "پرداخت‌ها", ShoppingBag],
  ["discounts", "کوپن‌ها", ShoppingBag],
  ["shipping", "ارسال", Package],
  ["support", "پشتیبانی", CircleHelp],
  ["audit", "فعالیت‌ها", Menu],
  ["profile", "تنظیمات حساب", UserRound],
] as const;

export function Field({
  label,
  name,
  type = "text",
  value,
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  value?: string | number;
  required?: boolean;
}) {
  return (
    <label className="vp-field">
      <span>{label}</span>
      <input name={name} type={type} required={required} defaultValue={value} />
    </label>
  );
}

function watchHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export function Panel({ area }: { area: "account" | "admin" }) {
  const admin = area === "admin";
  const hash = useSyncExternalStore(
    watchHash,
    () => window.location.hash,
    () => "",
  );
  const token = new URLSearchParams(hash.slice(1)).get("reset") || "";
  const [forgot, setForgot] = useState(false);
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [tab, setTab] = useState("overview");
  const [more, setMore] = useState(false);
  const [dark, setDark] = useState(false);
  const [message, setMessage] = useState("");
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let active = true;
    api<User>("/me")
      .then((value) => {
        if (active) setUser(value);
      })
      .catch((error) => {
        if (!active) return;
        setUser(null);
        if (!(error instanceof ApiError) || error.status !== 401)
          setOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const links = admin
    ? staff.filter(
        ([key]) =>
          user?.role === "admin" ||
          ![
            "users",
            "payments",
            "discounts",
            "shipping",
            "audit",
            "support",
          ].includes(key),
      )
    : customer;
  const choose = (key: string) => {
    setTab(key);
    setMore(false);
    setMessage("");
  };
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      choose("overview");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  return (
    <div className="vp" data-theme={dark ? "dark" : "light"}>
      <header className="vp-header">
        <Link className="vp-brand" href="/fa">
          <span className="vp-mark">V</span>
          <span>
            <b>VAFA</b>
            <small>استودیو فروشگاه</small>
          </span>
        </Link>
        <div className="vp-tools">
          <Link className="vp-link" href={admin ? "/account" : "/admin"}>
            {admin ? "حساب مشتری" : "پنل مدیریت"} <ArrowUpLeft size={15} />
          </Link>
          <button
            className="vp-icon"
            onClick={() => setDark(!dark)}
            aria-label={dark ? "پوسته روشن" : "پوسته تاریک"}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {user && (
            <button className="vp-icon" onClick={logout} aria-label="خروج">
              <LogOut size={20} />
            </button>
          )}
        </div>
      </header>
      {(hash === "#payment=paid" || hash === "#payment=failed") && (
        <p className="vp-glass vp-card" role="status">
          {hash === "#payment=paid"
            ? "پرداخت تأیید شد. جزئیات را در سفارش‌ها ببینید."
            : "پرداخت تأیید نشد. وضعیت سفارش را بررسی کنید."}
        </p>
      )}
      {token || forgot ? (
        <Recovery
          token={token}
          done={(changed) => {
            if (token) location.hash = "";
            setForgot(false);
            if (changed) {
              setUser(null);
              setMessage("رمز عبور تغییر کرد. دوباره وارد شوید.");
            }
          }}
        />
      ) : user === undefined ? (
        <div className="vp-skeleton" aria-label="در حال بارگذاری" />
      ) : !user ? (
        <Auth
          admin={admin}
          onUser={(value) => {
            setUser(value);
            if (!admin) {
              const requested = new URLSearchParams(location.search).get("next");
              window.location.assign(requested?.startsWith("/") ? requested : "/");
            }
          }}
          offline={offline}
          onForgot={() => setForgot(true)}
        />
      ) : admin && user.role === "customer" ? (
        <section className="vp-glass vp-blocked">
          <h1>دسترسی مدیریت</h1>
          <p>این بخش برای مدیران و فروشندگان است.</p>
          <Link className="vp-primary" href="/account">
            حساب مشتری <ArrowDownLeft size={16} />
          </Link>
        </section>
      ) : (
        <div className="vp-shell">
          <aside className="vp-sidebar vp-glass">
            <div className="vp-identity">
              <span className="vp-avatar">{user.name[0]}</span>
              <div>
                <strong>{user.name}</strong>
                <small>
                  {admin
                    ? user.role === "admin"
                      ? "مدیر فروشگاه"
                      : "فروشنده"
                    : "حساب مشتری"}
                </small>
              </div>
            </div>
            <nav aria-label="بخش‌های پنل">
              {links.map(([key, label, Icon]) => (
                <button
                  key={key}
                  aria-current={tab === key ? "page" : undefined}
                  onClick={() => choose(key)}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </nav>
          </aside>
          <main className="vp-main" id="panel-content">
            <Workspace
              key={tab}
              tab={tab}
              user={user}
              admin={admin}
              choose={choose}
              notify={setMessage}
              updateUser={setUser}
            />
          </main>
          {more && (
            <nav className="vp-more vp-glass" aria-label="بخش‌های بیشتر">
              {links.slice(4).map(([key, label, Icon]) => (
                <button key={key} onClick={() => choose(key)}>
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </nav>
          )}
          <nav className="vp-bottom vp-glass" aria-label="ناوبری موبایل">
            {links.slice(0, 4).map(([key, label, Icon]) => (
              <button
                key={key}
                aria-current={tab === key ? "page" : undefined}
                onClick={() => choose(key)}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            ))}
            <button onClick={() => setMore(!more)} aria-expanded={more}>
              <Menu size={20} />
              <span>بیشتر</span>
            </button>
          </nav>
        </div>
      )}
      {message && (
        <div className="vp-toast" role="status">
          {message}
          <button aria-label="بستن" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

function Auth({
  admin,
  onUser,
  offline,
  onForgot,
}: {
  admin: boolean;
  onUser: (user: User) => void;
  offline: boolean;
  onForgot: () => void;
}) {
  const [register, setRegister] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    offline ? "ارتباط با سرور برقرار نشد." : "",
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    try {
      onUser(
        await api<User>(register ? "/auth/register" : "/auth/login", {
          method: "POST",
          data: {
            ...Object.fromEntries(fields),
            remember: fields.has("remember"),
          },
        }),
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="vp-auth">
      {admin && <section className="vp-auth-art">
        <div className="vp-orbit vp-orbit-a" />
        <div className="vp-orbit vp-orbit-b" />
        <div className="vp-orbit vp-orbit-c" />
        <span className="vp-art-mark">V</span>
        <div className="vp-art-copy">
          <span>VAFA STUDIO</span>
          <h2>{admin ? "فروشگاه در یک نگاه" : "کتاب‌های بعدی شما"}</h2>
        </div>
      </section>}
      <section className="vp-auth-form vp-glass">
        <span className="vp-kicker">
          {admin ? "پنل مدیریت" : "فضای شخصی وفا"}
        </span>
        <h1>{register ? "ایجاد حساب" : "خوش آمدید"}</h1>
        <p>
          {register
            ? "اطلاعات حساب جدید خود را وارد کنید."
            : "برای دسترسی به پنل، وارد حساب خود شوید."}
        </p>
        <form className="vp-form" onSubmit={submit}>
          {register && <Field name="name" label="نام و نام خانوادگی" />}
          <Field
            name="email"
            label={admin ? "ایمیل یا نام کاربری" : "ایمیل"}
            type={admin ? "text" : "email"}
          />
          <label className="vp-field">
            <span>رمز عبور</span>
            <span className="vp-password">
              <input
                name="password"
                dir="ltr"
                type={show ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 10 : 1}
                maxLength={72}
                required
              />
              <button
                type="button"
                className="vp-icon"
                aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </span>
          </label>
          {register && (
            <>
              <Field name="birth_date" type="date" label="تاریخ تولد (میلادی)" />
              <Field name="confirm" label="تکرار رمز عبور" type="password" />
              <Field
                name="phone"
                label="شماره تلفن (اختیاری)"
                type="tel"
                required={false}
              />
            </>
          )}
          <label className="vp-check">
            <input name="remember" type="checkbox" /> مرا به خاطر بسپار
          </label>
          {error && (
            <p className="vp-error" role="alert">
              {error}
            </p>
          )}
          <button className="vp-primary" disabled={busy}>
            {busy ? "در حال پردازش…" : register ? "ثبت‌نام" : "ورود به پنل"}
            <ArrowDownLeft size={19} />
          </button>
        </form>
        {!register && (
          <button className="vp-text-button" onClick={onForgot}>
            رمز عبور را فراموش کرده‌ام
          </button>
        )}
        {!admin && (
          <button
            className="vp-text-button"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "حساب دارید؟ وارد شوید" : "حساب ندارید؟ ثبت‌نام کنید"}
          </button>
        )}
      </section>
    </main>
  );
}
