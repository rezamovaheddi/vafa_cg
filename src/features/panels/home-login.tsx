"use client";

import { useState, type FormEvent } from "react";
import { Link, useRouter } from "@/config/routing";
import { ArrowDownLeft, Eye, EyeOff } from "lucide-react";
import { api, type User } from "./api";

export function HomeLogin() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    try {
      setUser(await api<User>("/auth/login", {
        method: "POST",
        data: { email: fields.get("email"), password: fields.get("password"), remember: fields.has("remember") },
      }));
      const returnTo = new URLSearchParams(window.location.search).get("next");
      router.push(returnTo?.startsWith("/") ? returnTo : "/");
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (user) return <section className="vp-home-login vp-glass" aria-live="polite">
    <span className="vp-kicker">حساب کاربری</span>
    <h2>خوش آمدی، {user.name}</h2>
    <button className="vp-primary" onClick={() => router.push("/account")}>ورود به پنل <ArrowDownLeft size={18}/></button>
  </section>;
  return <section className="vp-home-login vp-glass" id="login">
    <span className="vp-kicker">فضای شخصی وفا</span>
    <h2>ورود به حساب</h2>
    <form className="vp-form" onSubmit={submit}>
      <label className="vp-field"><span>ایمیل</span><input name="email" type="email" autoComplete="email" required/></label>
      <label className="vp-field"><span>رمز عبور</span><span className="vp-password"><input name="password" type={show?"text":"password"} autoComplete="current-password" required/><button type="button" className="vp-icon" aria-label={show?"پنهان کردن رمز":"نمایش رمز"} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
      <label className="vp-check"><input type="checkbox" name="remember"/> مرا به خاطر بسپار</label>
      {error&&<p className="vp-error" role="alert">{error}</p>}
      <button className="vp-primary" disabled={busy}>{busy?"در حال ورود…":"ورود"}<ArrowDownLeft size={18}/></button>
    </form>
    <p className="vp-login-register">حساب نداری؟ <Link href="/account">ثبت‌نام کن</Link></p>
  </section>;
}
