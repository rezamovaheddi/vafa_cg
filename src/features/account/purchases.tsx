"use client";
import { useRouter as useSiteRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  ChevronDown,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Link, useRouter } from "@/config/routing";
import { products, productPath } from "@/features/catalog/data";
import { Modal } from "@/shared/ui/dialog";
import { EmptyPanel } from "./empty-panel";
import {
  useAccount,
  cartLines,
  saveDelivery,
  changeQuantity,
  placeOrder,
  type Cart,
  type Delivery,
} from "./store";

function readDelivery(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  return {
    name: String(data.get("name") ?? "").trim(),
    address: String(data.get("address") ?? "").trim(),
  };
}
function Fields({ delivery }: { delivery: Delivery }) {
  const t = useTranslations("account");
  return (
    <div className="account-fields">
      <label>
        {t("name")}
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={70}
          defaultValue={delivery.name}
        />
      </label>
      <label>
        {t("address")}
        <textarea
          name="address"
          autoComplete="street-address"
          required
          maxLength={350}
          rows={3}
          defaultValue={delivery.address}
        />
      </label>
    </div>
  );
}
export function DeliveryForm() {
  const { delivery } = useAccount();
  const t = useTranslations("account");
  const [message, setMessage] = useState("");
  return (
    <form
      className="account-box profile-form"
      onChange={() => setMessage("")}
      onSubmit={async (e) => {
        const value = readDelivery(e);
        if (!value.name || !value.address) {
          setMessage(t("required"));
          return;
        }
        await saveDelivery(value);
        setMessage(t("updated"));
      }}
    >
      <h2>{t("shipping")}</h2>
      <Fields key={JSON.stringify(delivery)} delivery={delivery} />
      <button className="panel-button">{t("save")}</button>
      <p role="status">{message}</p>
    </form>
  );
}
export function CartView() {
  const t = useTranslations("account"),
    cat = useTranslations("catalog"),
    locale = useLocale(),
    router = useRouter();
  const { cart, delivery } = useAccount();
  const [review, setReview] = useState<Cart | null>(null);
  const siteRouter=useSiteRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const money = (n: number) => t("money", { amount: n.toLocaleString(locale) });
  const lines = cartLines(cart);
  const total = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  if (!lines.length && !review)
    return <EmptyPanel icon={ShoppingBag} text={t("emptyCart")} />;
  return (
    <div className="cart-layout">
      <div className="account-box cart-items">
        {lines.map((line) => {
          const p = products.find((item) => item.id === line.id)!;
          const name = cat(`${p.id}.name`);
          return (
            <article key={p.id} className="cart-line">
              <Link href={productPath(p.id)}>
                <Image
                  src={p.image}
                  alt={cat("image", { name })}
                  width={90}
                  height={90}
                />
              </Link>
              <div className="cart-name">
                <h3>
                  <Link href={productPath(p.id)}>{name}</Link>
                </h3>
                <small>{money(line.price)}</small>
                <div className="stepper">
                  <button
                    aria-label={t("plus", { name })}
                    disabled={line.quantity >= 99}
                    onClick={() => changeQuantity(p.id, 1)}
                  >
                    <Plus size={14} />
                  </button>
                  <span>{line.quantity.toLocaleString(locale)}</span>
                  <button
                    aria-label={t("minus", { name })}
                    onClick={() => changeQuantity(p.id, -1)}
                  >
                    <Minus size={14} />
                  </button>
                </div>
              </div>
              <div className="cart-end">
                <b>{money(line.quantity * line.price)}</b>
                <button
                  aria-label={t("remove", { name })}
                  onClick={() => changeQuantity(p.id, -99)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="account-box cart-summary">
        <h2>{t("summary")}</h2>
        <div>
          <span>{t("quantity")}</span>
          <b>
            {lines.reduce((n, l) => n + l.quantity, 0).toLocaleString(locale)}
          </b>
        </div>
        <div>
          <span>{t("total")}</span>
          <b>{money(total)}</b>
        </div>
        <p>{t("demo")}</p>
        <button
          className="panel-button"
          onClick={() => {
            setError("");
            setReview({ ...cart });
          }}
        >
          {t("review")}
        </button>
      </div>
      <Modal
        open={review !== null}
        onClose={() => setReview(null)}
        label={t("review")}
        closeLabel={t("close")}
      >
        <form
          className="checkout-form"
          onSubmit={async (e) => {
            const recipient = readDelivery(e);
            if (!review || busy) return;
            if (!recipient.name || !recipient.address) {
              setError(t("required"));
              return;
            }
            setBusy(true);
            try {
    const eligibility = await fetch("/api/v1/purchase-eligibility", {cache:"no-store"}).catch(() => null);
    if (!eligibility?.ok) {
      if(eligibility?.status===401) siteRouter.push("/account");
      else setError(locale==="fa"?"خرید به تاریخ تولد ثبت‌شده و ۱۸ سال تمام نیاز دارد.":"Purchases require a registered date of birth and a minimum age of 18.");
      return;
    }
              if (await placeOrder(review, recipient)) {
                setReview(null);
                router.replace("/account?view=orders");
              } else {
                setError(t("changed"));
                setReview({ ...cart });
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>{t("review")}</h2>
          <p>{t("demo")}</p>
          {cartLines(review ?? {}).map((l) => (
            <div className="review-line" key={l.id}>
              <span>
                {cat(`${l.id}.name`)} × {l.quantity.toLocaleString(locale)}
              </span>
              <b>{money(l.price * l.quantity)}</b>
            </div>
          ))}
          <div className="review-line">
            <strong>{t("total")}</strong>
            <b>
              {money(
                cartLines(review ?? {}).reduce(
                  (n, l) => n + l.quantity * l.price,
                  0,
                ),
              )}
            </b>
          </div>
          <Fields delivery={delivery} />
          <p role="alert">{error}</p>
          <button
            className="panel-button"
            disabled={busy || !cartLines(review ?? {}).length}
          >
            {t("confirm")}
          </button>
        </form>
      </Modal>
    </div>
  );
}
export function OrdersView({ limit }: { limit?: number }) {
  const { orders } = useAccount();
  const t = useTranslations("account"),
    cat = useTranslations("catalog"),
    locale = useLocale();
  const money = (n: number) => t("money", { amount: n.toLocaleString(locale) });
  if (!orders.length)
    return (
      <div className="order-empty account-box">
        <span className="stat-icon">
          <Package size={23} />
        </span>
        <div>
          <h3>{t("emptyOrders")}</h3>
          <p>{t("emptyOrdersHint")}</p>
        </div>
      </div>
    );
  return (
    <div className="order-list">
      {orders.slice(0, limit).map((o) => (
        <details key={o.id} className="account-box order-row">
          <summary>
            <span className="order-ref">
              <Package size={19} />
              <span>
                {t("order")} <bdi>#{o.id.slice(0, 8).toUpperCase()}</bdi>
                <small>{new Date(o.date).toLocaleDateString(locale)}</small>
              </span>
            </span>
            <span className="order-status">
              <Check size={14} />
              {t("recorded")}
            </span>
            <b>
              {money(o.lines.reduce((n, l) => n + l.quantity * l.price, 0))}
            </b>
            <ChevronDown size={16} />
          </summary>
          <div className="order-detail">
            {o.lines.map((l) => (
              <div className="review-line" key={l.id}>
                <span>
                  {cat(`${l.id}.name`)} × {l.quantity.toLocaleString(locale)}
                </span>
                <b>{money(l.price * l.quantity)}</b>
              </div>
            ))}
            <p>
              {t("shipping")} · {o.delivery.name}
              <br />
              {o.delivery.address}
            </p>
          </div>
        </details>
      ))}
    </div>
  );
}
