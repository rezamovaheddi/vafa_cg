"use client";
import SiteLink from "next/link";
import { useRouter as useSiteRouter } from "next/navigation";
import { useState, useEffect, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  useMessages,
  useLocale,
  useFormatter,
  useTranslations,
} from "next-intl";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleCheck,
  CreditCard,
  Info,
  MapPin,
  Pencil,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { Link } from "@/config/routing";
import { ButtonLink, Container } from "@/shared/ui";
import { Money } from "./actions";
import { AddressFields } from "./address-fields";
import { blank, postalDigits, validate, type Details } from "./delivery";
import { OrderLines, type Cart } from "./order-lines";
import { clearCart, useCart } from "./use-cart";

const shipping = { post: 59000, express: 99000 };
type Method = keyof typeof shipping;
const steps = ["bag", "delivery", "review"] as const;
type Step = (typeof steps)[number];
const icons = [ShoppingCart, Truck, CreditCard];

function go(step: Step) {
  window.history.pushState(
    null,
    "",
    step === "bag" ? location.pathname : "?step=" + step,
  );
  requestAnimationFrame(() => {
    document
      .querySelector<HTMLElement>("#main")
      ?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

function Progress({ step }: { step: Step }) {
  const t = useTranslations("cart");
  const active = steps.indexOf(step);
  return (
    <ol className="checkout-steps" aria-label={t("steps")}>
      {steps.map((key, i) => {
        const Icon = i < active ? Check : icons[i];
        const label = (
          <>
            <span>
              <Icon size={22} />
            </span>
            {t(key)}
          </>
        );
        return (
          <li
            key={key}
            aria-current={i === active ? "step" : undefined}
            data-past={i < active}
          >
            {i < active ? (
              <button type="button" onClick={() => go(key)}>
                {label}
              </button>
            ) : (
              <div>{label}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ cart, step, fee, authenticated }: { cart: Cart; step: Step; fee: number; authenticated: boolean | null }) {
  const t = useTranslations("cart");
  const fmt = useFormatter();
  const bag = step === "bag";
  return (
    <aside className="checkout-panel totals">
      <div className="row">
        <h2>{t("summary")}</h2>
        {!bag && (
          <button
            className="text-action"
            type="button"
            onClick={() => go("bag")}
          >
            {t("editBag")}
            <ChevronRight className="rtl:rotate-180" size={16} />
          </button>
        )}
      </div>
      {!bag && <OrderLines lines={cart.lines} />}
      <dl aria-live="polite">
        <div className="row">
          <dt>{t("subtotal", { count: fmt.number(cart.count) })}</dt>
          <dd>
            <Money amount={cart.subtotal} />
          </dd>
        </div>
        <div className="row">
          <dt>{t("shipping")}</dt>
          <dd>{bag ? t("later") : <Money amount={fee} />}</dd>
        </div>
        <div className="row payable">
          <dt>{t(bag ? "beforeShipping" : "total")}</dt>
          <dd>
            <Money amount={cart.subtotal + fee} />
          </dd>
        </div>
      </dl>
      <button type="submit" className="pay-button" disabled={authenticated===null}>
        {authenticated === null ? "در حال بررسی حساب…" : authenticated ? t(bag ? "next" : step === "delivery" ? "toReview" : "submit") : "ورود برای ادامه خرید"}
        <ArrowRight size={19} className="rtl:rotate-180" />
      </button>
      <p className="demo">
        <Info size={15} />
        {t("demo")}
      </p>
    </aside>
  );
}

function AddressReview({ data }: { data: Details }) {
  const t = useTranslations("cart");
  const fmt = useFormatter();
  const separator = useLocale() === "fa" ? "، " : ", ";
  const months = useMessages().cart.months as Record<string, string>;
  return (
    <section className="address-review">
      <div className="row">
        <h1>
          <MapPin />
          {t("destination")}
        </h1>
        <button
          type="button"
          className="text-action"
          onClick={() => go("delivery")}
        >
          <Pencil size={15} />
          {t("edit")}
        </button>
      </div>
      <p>
        <strong>{data.name}</strong> · {fmt.number(+data.day)}{" "}
        {months[data.month]} {fmt.number(+data.year, { useGrouping: false })}
      </p>
      <p>
        {[
          data.province,
          data.city,
          data.street,
          t("building") + " " + data.building,
          data.unit && t("unit") + " " + data.unit,
        ]
          .filter(Boolean)
          .join(separator)}
      </p>
      <p>
        {t("code")}{" "}
        <bdi>
          {fmt.number(Number(postalDigits(data.code)), {
            useGrouping: false,
            minimumIntegerDigits: 10,
          })}
        </bdi>
      </p>
    </section>
  );
}

export function Checkout() {
  const siteRouter = useSiteRouter();
  const t = useTranslations("cart");
  const cart = useCart();
  const requested = useSearchParams().get("step");
  const [data, setData] = useState(blank);
  const [purchaseError,setPurchaseError]=useState("");
  const [reviewed, setReviewed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [method, setMethod] = useState<Method>("post");
  const [receipt, setReceipt] = useState<{
    reference: string;
    total: number;
    lines: Cart["lines"];
  } | null>(null);
  const valid = !Object.values(validate(data)).some(Boolean);
  const step =
    requested === "review" && reviewed && valid
      ? "review"
      : requested === "delivery" || requested === "review"
        ? "delivery"
        : "bag";
  const fee = step === "bag" ? 0 : shipping[method];
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/me", { cache: "no-store" })
      .then((response) => {
        if (active) setAuthenticated(response.ok);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authenticated === null) return;
    if (authenticated === false) {
      siteRouter.push("/account?next=/fa/cart?step=delivery");
      return;
    }
    if (step === "bag") return go("delivery");
    if (!valid) {
      setAttempted(true);
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (step === "delivery") {
      setReviewed(true);
      return go("review");
    }
    const eligibility = await fetch("/api/v1/purchase-eligibility", {cache:"no-store"}).catch(() => null);
    if (!eligibility?.ok) {
      if(eligibility?.status===401) siteRouter.push("/account?next=/fa/cart?step=delivery");
      else setPurchaseError(t("ageError"));
      return;
    }
    setReceipt({
      reference: "VF-" + Date.now().toString().slice(-8),
      total: cart.subtotal + fee,
      lines: cart.lines,
    });
    clearCart();
    setData(blank);
    window.history.replaceState(null, "", location.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (!cart.count)
    return (
      <Container className="checkout">
        <div role="status" className="checkout-panel end-panel">
          {receipt ? (
            <>
              <CircleCheck size={52} />
              <h1>{t("completed")}</h1>
              <p>
                {t("receipt")} <bdi>{receipt.reference}</bdi>
              </p>
              <OrderLines lines={receipt.lines} />
              <strong>
                {t("total")} <Money amount={receipt.total} />
              </strong>
              <p>{t("noOrder")}</p>
            </>
          ) : (
            <>
              <ShoppingCart size={48} />
              <h1>{t("empty")}</h1>
            </>
          )}
          <ButtonLink href="/products">{t("browse")}</ButtonLink>
        </div>
      </Container>
    );

  return (
    <Container className="checkout">
      <Progress step={step} />
      <form noValidate onSubmit={submit}>
        {purchaseError && (
          <p role="alert">
            {purchaseError} <SiteLink href="/account#profile">{t("birth")}</SiteLink>
          </p>
        )}
        <div className="checkout-body">
          <div className="checkout-panel">
            {step === "bag" ? (
              <>
                <h1>{t("bag")}</h1>
                <OrderLines lines={cart.lines} editable />
                <Link href="/products" className="text-action">
                  {t("more")}
                  <ChevronRight size={16} className="rtl:rotate-180" />
                </Link>
              </>
            ) : step === "delivery" ? (
              <AddressFields
                data={data}
                update={setData}
                attempted={attempted}
              />
            ) : (
              <AddressReview data={data} />
            )}
          </div>
          {step !== "bag" && (
            <>
              <section className="checkout-panel shipping">
                <h2>
                  <Truck />
                  {t("method")}
                </h2>
                <div>
                  {(["post", "express"] as const).map((key) => (
                    <label key={key}>
                      <input
                        type="radio"
                        name="shipping"
                        checked={key === method}
                        onChange={() => setMethod(key)}
                      />
                      <span>
                        {t(key)}
                        <small>
                          {t(key === "post" ? "postTime" : "expressTime")}
                        </small>
                      </span>
                      <Money amount={shipping[key]} />
                    </label>
                  ))}
                </div>
              </section>
              <button
                className="text-action"
                type="button"
                onClick={() => go(step === "delivery" ? "bag" : "delivery")}
              >
                <ChevronRight size={16} className="ltr:rotate-180" />
                {t("back")}
              </button>
            </>
          )}
        </div>
        <Summary cart={cart} step={step} fee={fee} authenticated={authenticated} />
      </form>
    </Container>
  );
}
