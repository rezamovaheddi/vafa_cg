"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownLeft,
  Box,
  ChartNoAxesCombined,
  CircleCheck,
  Clock3,
  Package,
  Plus,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { api, type User } from "./api";
import { Field } from "./panel";

type Row = Record<string, unknown>;
type WorkspaceProps = {
  tab: string;
  user: User;
  admin: boolean;
  choose: (tab: string) => void;
  notify: (message: string) => void;
  updateUser: (user: User | null) => void;
};
const titles: Record<string, string> = {
  discounts: "تخفیف‌ها و کوپن‌ها",
  orders: "سفارش‌ها",
  wishlist: "علاقه‌مندی‌ها",
  profile: "پروفایل",
  products: "محصولات",
  inventory: "موجودی",
  catalog: "کتاب‌فروشی",
  cart: "سبد خرید",
  addresses: "آدرس‌ها",
  payments: "پرداخت‌ها",
  notifications: "اعلان‌ها",
  support: "پشتیبانی",
  categories: "دسته‌بندی‌ها",
  reports: "گزارش فروش",
  users: "کاربران",
  shipping: "ارسال",
  audit: "فعالیت‌ها",
};
const status: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تأیید",
  published: "منتشر شده",
  archived: "بایگانی",
  rejected: "رد شده",
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  refunded: "بازپرداخت شده",
  open: "باز",
  answered: "پاسخ داده شده",
  capture: "پرداخت",
  refund: "بازپرداخت",
  seller: "فروشنده",
  customer: "مشتری",
  admin: "مدیر",
};
const n = (value: unknown) =>
  new Intl.NumberFormat("fa-IR").format(Number(value || 0));
const date = (value: unknown) =>
  value
    ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
        new Date(String(value)),
      )
    : "–";
const readable = (value: unknown) =>
  status[String(value)] || String(value ?? "–");
const money = (value: unknown) => n(value) + " تومان";

function useData<T>(path: string, revision: number) {
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>();
  const key = path + ":" + revision;
  useEffect(() => {
    let active = true;
    if (path)
      api<T>(path)
        .then((data) => {
          if (active) setResult({ key, data });
        })
        .catch((error) => {
          if (active) setResult({ key, error: error.message });
        });
    return () => {
      active = false;
    };
  }, [path, key]);
  return result?.key === key ? result : undefined;
}

function Loading({ error }: { error?: string }) {
  return error ? (
    <p className="vp-error" role="alert">
      {error}
    </p>
  ) : (
    <div className="vp-skeleton" aria-label="در حال بارگذاری" />
  );
}

function Empty({
  children = "هنوز موردی ثبت نشده است.",
}: {
  children?: ReactNode;
}) {
  return (
    <div className="vp-empty">
      <Box size={28} />
      <p>{children}</p>
    </div>
  );
}

function Table({
  rows,
  columns,
  actions,
}: {
  rows: Row[];
  columns: [string, (row: Row) => ReactNode][];
  actions?: (row: Row) => ReactNode;
}) {
  if (!rows.length) return <Empty />;
  return (
    <div className="vp-table-wrap">
      <table className="vp-table">
        <thead>
          <tr>
            {columns.map(([label]) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
            {actions && <th scope="col">عملیات</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={String(row.id ?? row.product_id ?? row.order_id ?? index)}>
              {columns.map(([label, render]) => (
                <td key={label}>{render(row)}</td>
              ))}
              {actions && (
                <td>
                  <div className="vp-row-actions">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const plain = (
  label: string,
  key: string,
): [string, (row: Row) => ReactNode] => [label, (row) => readable(row[key])];
const amount = (
  label: string,
  key: string,
): [string, (row: Row) => ReactNode] => [label, (row) => money(row[key])];
const when: [string, (row: Row) => ReactNode] = [
  "تاریخ",
  (row) => date(row.created_at),
];
const state: [string, (row: Row) => ReactNode] = [
  "وضعیت",
  (row) => <span className="vp-pill">{readable(row.status)}</span>,
];
const orderColumns: [string, (row: Row) => ReactNode][] = [
  plain("سفارش", "id"),
  state,
  amount("مبلغ", "total"),
  when,
];

export function Workspace({
  tab,
  user,
  admin,
  choose,
  notify,
  updateUser,
}: WorkspaceProps) {
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("");
  const [item, setItem] = useState<Row>();
  const [edit, setEdit] = useState<Row>();
  const [order, setOrder] = useState<number>();
  const [productReport, setProductReport] = useState<number>();
  const [dates, setDates] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const checkoutKey = useRef("");
  const productTab = tab === "products" || tab === "inventory";
  const range = dates ? "?" + dates : "";
  let path = "";
  if (tab === "overview" || tab === "reports")
    path = admin ? "/admin/dashboard" + range : "/dashboard";
  else if (productTab)
    path =
      "/admin/products?" +
      new URLSearchParams({
        q: query,
        status: filter,
        sort,
        page: String(page),
      });
  else if (tab !== "profile")
    path = (admin ? "/admin" : "") + "/" + tab + "?page=" + page;
  const result = useData<Row | Row[]>(path, revision);
  const categories = useData<Row[]>(
    productTab ? "/admin/categories" : "",
    revision,
  );
  const addresses = useData<Row[]>(
    tab === "cart" ? "/addresses" : "",
    revision,
  );
  const details = useData<Row>(order ? "/orders/" + order : "", revision);
  const report = useData<Row>(
    productReport
      ? "/admin/products/" + productReport + "/analytics" + range
      : "",
    revision,
  );
  const rows = Array.isArray(result?.data) ? result.data : [];
  const data =
    result?.data && !Array.isArray(result.data) ? result.data : undefined;
  const refresh = () => setRevision((value) => value + 1);

  async function action(run: () => Promise<unknown>, after?: () => void) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await run();
      after?.();
      refresh();
      notify("عملیات انجام شد.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const submit = (
    event: FormEvent<HTMLFormElement>,
    run: (value: FormData) => Promise<unknown>,
    after?: () => void,
  ) => {
    event.preventDefault();
    const form = event.currentTarget;
    const value = new FormData(form);
    void action(() => run(value), after);
  };
  const mutation = (url: string, method: string, value?: unknown) =>
    api(url, { method, data: value });
  const changeCart = (id: unknown, quantity: number) =>
    action(() => mutation("/cart/" + id, "PUT", { quantity }));
  const selectPage = (value: number) => {
    setPage(value);
    setItem(undefined);
    setEdit(undefined);
  };
  const pageControls =
    rows.length === 30 || page > 1 ? (
      <div className="vp-pagination">
        <button disabled={page <= 1} onClick={() => selectPage(page - 1)}>
          قبلی
        </button>
        <span>صفحه {n(page)}</span>
        <button
          disabled={rows.length < 30}
          onClick={() => selectPage(page + 1)}
        >
          بعدی
        </button>
      </div>
    ) : null;
  return (
    <>
      <header className="vp-heading">
        <div>
          <span className="vp-kicker">
            {admin ? "فضای مدیریت وفا" : "حساب کاربری وفا"}
          </span>
          <h1>
            {tab === "overview"
              ? admin
                ? "داشبورد فروشگاه"
                : `سلام، ${user.name}`
              : titles[tab]}
          </h1>
          {tab === "overview" && (
            <p>
              {admin
                ? "فروش، موجودی و سفارش‌ها را یک‌جا دنبال کنید."
                : "سفارش‌ها و فعالیت حساب خود را یک‌جا دنبال کنید."}
            </p>
          )}
        </div>
        {tab === "overview" && (
          <button
            className="vp-primary"
            onClick={() => choose(admin ? "products" : "catalog")}
          >
            {admin ? "مدیریت محصولات" : "دیدن کتاب‌ها"}
            <ArrowDownLeft size={18} />
          </button>
        )}
      </header>
      {tab === "profile" ? (
        <>
          <section className="vp-glass vp-card">
            <h2>اطلاعات شخصی</h2>
            <form
              className="vp-form"
              onSubmit={(event) =>
                submit(event, async (value) =>
                  updateUser(
                    await api<User>("/me", {
                      method: "PATCH",
                      data: Object.fromEntries(value),
                    }),
                  ),
                )
              }
            >
              <Field name="name" label="نام" value={user.name} />
              <Field
                name="phone"
                label="تلفن"
                type="tel"
                value={user.phone}
                required={false}
              />
              {!user.birth_date && <Field name="birth_date" type="date" label="تاریخ تولد (میلادی)" required={false} />}
              <p dir="ltr">{user.email}</p>
              <button className="vp-primary" disabled={busy}>
                ذخیره پروفایل
              </button>
            </form>
          </section>
          <section className="vp-glass vp-card">
            <h2>تغییر رمز عبور</h2>
            <form
              className="vp-form"
              onSubmit={(event) =>
                submit(
                  event,
                  (value) =>
                    mutation("/me/password", "PUT", Object.fromEntries(value)),
                  () => updateUser(null),
                )
              }
            >
              <Field name="previous" label="رمز فعلی" type="password" />
              <Field name="password" label="رمز جدید" type="password" />
              <button className="vp-primary" disabled={busy}>
                تغییر رمز و خروج از نشست‌ها
              </button>
            </form>
          </section>
        </>
      ) : tab === "overview" || tab === "reports" ? (
        <>
          {admin && <DateFilter change={setDates} />}
          {data ? (
            <Overview
              data={data}
              admin={admin}
              open={(id) => {
                choose("orders");
                location.hash = "order-" + id;
              }}
            />
          ) : (
            <Loading error={result?.error} />
          )}
        </>
      ) : (
        <>
          {productTab && (
            <section className="vp-glass vp-card">
              <form
                className="vp-toolbar"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = new FormData(event.currentTarget);
                  setQuery(String(value.get("q")));
                  setFilter(String(value.get("status")));
                  setSort(String(value.get("sort")));
                  selectPage(1);
                }}
              >
                <Field
                  label="جست‌وجو"
                  name="q"
                  value={query}
                  required={false}
                />
                <label className="vp-field">
                  وضعیت
                  <select name="status">
                    <option value="">همه</option>
                    {[
                      "draft",
                      "pending",
                      "published",
                      "archived",
                      "rejected",
                    ].map((key) => (
                      <option key={key} value={key}>
                        {status[key]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="vp-field">
                  مرتب‌سازی
                  <select name="sort">
                    <option value="">جدیدترین</option>
                    <option value="price">قیمت</option>
                    <option value="stock">موجودی</option>
                    <option value="name">نام</option>
                  </select>
                </label>
                <button className="vp-secondary">اعمال فیلتر</button>
                <button
                  type="button"
                  className="vp-primary"
                  onClick={() => setEdit({})}
                >
                  <Plus size={18} /> محصول جدید
                </button>
              </form>
            </section>
          )}
          {productTab && edit && (
            <ProductForm
              key={String(edit.id ?? "new")}
              product={edit}
              categories={categories?.data || []}
              busy={busy}
              cancel={() => setEdit(undefined)}
              save={(event, read) =>
                submit(
                  event,
                  (value) =>
                    mutation(
                      "/admin/products" + (edit.id ? "/" + edit.id : ""),
                      edit.id ? "PUT" : "POST",
                      read(value),
                    ),
                  () => setEdit(undefined),
                )
              }
            />
          )}
          {productReport && productTab && (
            <section className="vp-glass vp-card">
              <div className="vp-section-head">
                <h2>گزارش فروش محصول</h2>
                <button
                  className="vp-secondary"
                  onClick={() => setProductReport(undefined)}
                >
                  بستن
                </button>
              </div>
              <DateFilter change={setDates} />
              {report?.data ? (
                <Overview data={report.data} admin open={() => {}} />
              ) : (
                <Loading error={report?.error} />
              )}
            </section>
          )}
          {tab === "addresses" && (
            <section className="vp-glass vp-card">
              <h2>{edit ? "ویرایش آدرس" : "افزودن آدرس"}</h2>
              <form
                key={String(edit?.id ?? "new")}
                className="vp-form"
                onSubmit={(event) =>
                  submit(
                    event,
                    (value) =>
                      mutation(
                        "/addresses" + (edit ? "/" + edit.id : ""),
                        edit ? "PUT" : "POST",
                        Object.fromEntries(value),
                      ),
                    () => {
                      event.currentTarget?.reset();
                      setEdit(undefined);
                    },
                  )
                }
              >
                <Field
                  name="label"
                  label="عنوان"
                  value={String(edit?.label ?? "")}
                />
                <Field
                  name="recipient"
                  label="تحویل‌گیرنده"
                  value={String(edit?.recipient ?? "")}
                />
                <Field
                  name="address"
                  label="آدرس کامل"
                  value={String(edit?.address ?? "")}
                />
                <button className="vp-primary" disabled={busy}>
                  ذخیره آدرس
                </button>
              </form>
            </section>
          )}
          {tab === "discounts" && user.role === "admin" && (
            <section className="vp-glass vp-card">
              <h2>ایجاد یا به‌روزرسانی کد</h2>
              <form
                key={String(edit?.id ?? "coupon")}
                className="vp-toolbar"
                onSubmit={(event) =>
                  submit(
                    event,
                    (value) =>
                      mutation("/admin/discounts", "PUT", {
                        code: value.get("code"),
                        percent: Number(value.get("percent")),
                        max_uses: Number(value.get("max_uses")),
                        active: value.has("active"),
                      }),
                    () => setEdit(undefined),
                  )
                }
              >
                <Field
                  name="code"
                  label="کد"
                  value={String(edit?.code ?? "")}
                />
                <Field
                  name="percent"
                  label="درصد تخفیف"
                  type="number"
                  value={Number(edit?.percent ?? 10)}
                />
                <Field
                  name="max_uses"
                  label="سقف استفاده"
                  type="number"
                  value={Number(edit?.max_uses ?? 1)}
                />
                <label className="vp-check">
                  <input
                    name="active"
                    type="checkbox"
                    defaultChecked={edit?.active !== false}
                  />{" "}
                  فعال
                </label>
                <button className="vp-primary" disabled={busy}>
                  ذخیره کوپن
                </button>
              </form>
            </section>
          )}
          {tab === "categories" && user.role === "admin" && (
            <section className="vp-glass vp-card">
              <form
                className="vp-toolbar"
                onSubmit={(event) =>
                  submit(event, (value) =>
                    mutation(
                      "/admin/categories",
                      "POST",
                      Object.fromEntries(value),
                    ),
                  )
                }
              >
                <Field name="name" label="نام دسته‌بندی" />
                <button className="vp-primary" disabled={busy}>
                  افزودن دسته‌بندی
                </button>
              </form>
            </section>
          )}
          {tab === "support" && !admin && (
            <section className="vp-glass vp-card">
              <h2>درخواست جدید</h2>
              <form
                className="vp-form"
                onSubmit={(event) =>
                  submit(event, (value) =>
                    mutation("/support", "POST", Object.fromEntries(value)),
                  )
                }
              >
                <Field name="subject" label="موضوع" />
                <label className="vp-field">
                  متن درخواست
                  <textarea name="message" required maxLength={5000} />
                </label>
                <button className="vp-primary" disabled={busy}>
                  ارسال درخواست
                </button>
              </form>
            </section>
          )}
          {result?.data ? (
            <section className="vp-glass vp-card">
              {tab === "catalog" || tab === "wishlist" ? (
                rows.length ? (
                  <div className="vp-books">
                    {rows.map((row) => (
                      <article key={String(row.id)}>
                        <div className="vp-book-icon">
                          <ShoppingBag size={26} />
                        </div>
                        <h2>
                          {String(row.name)}
                          {row.edition ? " — " + String(row.edition) : ""}
                        </h2>
                        <p>{String(row.summary ?? "")}</p>
                        <strong>
                          {money(row.discount_price ?? row.price)}
                        </strong>
                        <div className="vp-row-actions">
                          <button
                            className="vp-secondary"
                            disabled={busy}
                            onClick={() => changeCart(row.id, 1)}
                          >
                            افزودن به سبد
                          </button>
                          <button
                            className="vp-secondary"
                            disabled={busy}
                            onClick={() =>
                              action(() =>
                                mutation(
                                  "/wishlist/" + row.id,
                                  tab === "catalog" ? "PUT" : "DELETE",
                                ),
                              )
                            }
                          >
                            {tab === "catalog" ? "ذخیره" : "حذف"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <Empty />
                )
              ) : productTab ? (
                <Table
                  rows={rows}
                  columns={[
                    plain("نام کتاب", "name"),
                    plain("SKU", "sku"),
                    amount("قیمت", "price"),
                    plain("موجودی", "stock"),
                    state,
                  ]}
                  actions={(row) => (
                    <>
                      <button onClick={() => setEdit(row)}>ویرایش</button>
                      {!row.parent_id && (
                        <button
                          onClick={() =>
                            setEdit({
                              parent_id: row.id,
                              name: row.name,
                              brand: row.brand,
                              category_id: row.category_id,
                              images: row.images,
                              attributes: row.attributes,
                            })
                          }
                        >
                          گونه جدید
                        </button>
                      )}
                      <button onClick={() => setProductReport(Number(row.id))}>
                        گزارش
                      </button>
                      {user.role === "admin"
                        ? ["published", "draft", "rejected", "archived"]
                            .filter((value) => value !== row.status)
                            .map((value) => (
                              <button
                                key={value}
                                disabled={busy}
                                onClick={() =>
                                  action(() =>
                                    mutation(
                                      "/admin/products/" + row.id + "/status",
                                      "PATCH",
                                      { status: value },
                                    ),
                                  )
                                }
                              >
                                {readable(value)}
                              </button>
                            ))
                        : ["pending", "archived"]
                            .filter((value) => value !== row.status)
                            .map((value) => (
                              <button
                                key={value}
                                disabled={busy}
                                onClick={() =>
                                  action(() =>
                                    mutation(
                                      "/admin/products/" + row.id + "/status",
                                      "PATCH",
                                      { status: value },
                                    ),
                                  )
                                }
                              >
                                {value === "pending"
                                  ? "ارسال برای تأیید"
                                  : readable(value)}
                              </button>
                            ))}
                    </>
                  )}
                />
              ) : tab === "orders" ? (
                <Table
                  rows={rows}
                  columns={orderColumns}
                  actions={(row) =>
                    admin ? (
                      user.role === "admin" ? (
                        <button onClick={() => setItem(row)}>
                          تغییر وضعیت
                        </button>
                      ) : null
                    ) : (
                      <button onClick={() => setOrder(Number(row.id))}>
                        جزئیات
                      </button>
                    )
                  }
                />
              ) : tab === "cart" ? (
                <>
                  <Table
                    rows={rows}
                    columns={[
                      plain("کتاب", "name"),
                      amount("قیمت واحد", "price"),
                      plain("تعداد", "quantity"),
                    ]}
                    actions={(row) => (
                      <>
                        <button
                          aria-label="افزایش تعداد"
                          disabled={busy}
                          onClick={() =>
                            changeCart(row.product_id, Number(row.quantity) + 1)
                          }
                        >
                          +
                        </button>
                        <button
                          aria-label="کاهش تعداد"
                          disabled={busy}
                          onClick={() =>
                            changeCart(row.product_id, Number(row.quantity) - 1)
                          }
                        >
                          −
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => changeCart(row.product_id, 0)}
                        >
                          حذف
                        </button>
                      </>
                    )}
                  />
                  {!!rows.length && (
                    <form
                      className="vp-toolbar"
                      onSubmit={(event) =>
                        submit(
                          event,
                          (value) => {
                            checkoutKey.current ||= crypto.randomUUID();
                            return api("/orders", {
                              method: "POST",
                              data: {
                                address_id: Number(value.get("address")),
                                coupon: String(value.get("coupon") || ""),
                              },
                              key: checkoutKey.current,
                            });
                          },
                          () => {
                            checkoutKey.current = "";
                            choose("orders");
                          },
                        )
                      }
                    >
                      <label className="vp-field">
                        آدرس ارسال
                        <select name="address" required>
                          <option value="">انتخاب آدرس</option>
                          {addresses?.data?.map((row) => (
                            <option key={String(row.id)} value={String(row.id)}>
                              {String(row.label)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Field
                        name="coupon"
                        label="کد تخفیف (اختیاری)"
                        required={false}
                      />
                      <button
                        type="button"
                        className="vp-secondary"
                        onClick={() => choose("addresses")}
                      >
                        مدیریت آدرس‌ها
                      </button>
                      <button
                        className="vp-primary"
                        disabled={busy || !addresses?.data?.length}
                      >
                        ثبت سفارش
                      </button>
                    </form>
                  )}
                </>
              ) : tab === "addresses" ? (
                <Table
                  rows={rows}
                  columns={[
                    plain("عنوان", "label"),
                    plain("تحویل‌گیرنده", "recipient"),
                    plain("آدرس", "address"),
                  ]}
                  actions={(row) => (
                    <>
                      <button onClick={() => setEdit(row)}>ویرایش</button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          action(() =>
                            mutation("/addresses/" + row.id, "DELETE"),
                          )
                        }
                      >
                        حذف
                      </button>
                    </>
                  )}
                />
              ) : tab === "users" ? (
                <Table
                  rows={rows}
                  columns={[
                    plain("نام", "name"),
                    plain("ایمیل", "email"),
                    plain("نقش", "role"),
                    when,
                  ]}
                  actions={(row) =>
                    row.id !== user.id && (
                      <select
                        aria-label="تغییر نقش"
                        value={String(row.role)}
                        disabled={busy}
                        onChange={(event) => {
                          const role = event.target.value;
                          void action(() =>
                            mutation("/admin/users/" + row.id, "PATCH", {
                              role,
                            }),
                          );
                        }}
                      >
                        {["customer", "seller", "admin"].map((role) => (
                          <option key={role} value={role}>
                            {status[role]}
                          </option>
                        ))}
                      </select>
                    )
                  }
                />
              ) : tab === "notifications" ? (
                <Table
                  rows={rows}
                  columns={[plain("پیام", "message"), when]}
                  actions={(row) =>
                    row.read_at ? (
                      "خوانده شده"
                    ) : (
                      <button
                        disabled={busy}
                        onClick={() =>
                          action(() =>
                            mutation("/notifications/" + row.id, "PATCH"),
                          )
                        }
                      >
                        علامت خوانده‌شده
                      </button>
                    )
                  }
                />
              ) : tab === "support" ? (
                <Table
                  rows={rows}
                  columns={[
                    plain("موضوع", "subject"),
                    plain("درخواست", "message"),
                    plain("پاسخ", "reply"),
                    state,
                  ]}
                  actions={
                    admin
                      ? (row) => (
                          <button onClick={() => setItem(row)}>پاسخ</button>
                        )
                      : undefined
                  }
                />
              ) : tab === "discounts" ? (
                <Table
                  rows={rows}
                  columns={[
                    plain("کد", "code"),
                    plain("درصد", "percent"),
                    plain("سقف", "max_uses"),
                    plain("استفاده شده", "uses"),
                    ["وضعیت", (row) => (row.active ? "فعال" : "غیرفعال")],
                  ]}
                  actions={(row) => (
                    <button onClick={() => setEdit(row)}>ویرایش</button>
                  )}
                />
              ) : (
                <Table
                  rows={rows}
                  columns={otherColumns[tab] || [plain("نام", "name")]}
                />
              )}
              {pageControls}
            </section>
          ) : (
            <Loading error={result?.error} />
          )}
          {order && (
            <section className="vp-glass vp-card vp-print-order">
              <div className="vp-section-head">
                <h2>سفارش {n(order)}</h2>
                <button
                  className="vp-secondary"
                  onClick={() => setOrder(undefined)}
                >
                  بستن
                </button>
              </div>
              {details?.data ? (
                <>
                  <OrderDetail data={details.data} />
                  {details.data.gateway_enabled === true &&
                    details.data.status === "pending_payment" && (
                      <button
                        className="vp-primary vp-print"
                        disabled={busy}
                        onClick={() =>
                          void action(async () => {
                            const result = await api<{ url: string }>(
                              "/orders/" + order + "/payment",
                              { method: "POST" },
                            );
                            location.assign(result.url);
                          })
                        }
                      >
                        پرداخت آنلاین
                      </button>
                    )}
                </>
              ) : (
                <Loading error={details?.error} />
              )}
            </section>
          )}
          {item && tab === "orders" && (
            <section className="vp-glass vp-card">
              <h2>تغییر وضعیت سفارش {n(item.id)}</h2>
              <form
                className="vp-form"
                onSubmit={(event) =>
                  submit(
                    event,
                    (value) =>
                      mutation(
                        "/admin/orders/" + item.id,
                        "PATCH",
                        Object.fromEntries(value),
                      ),
                    () => setItem(undefined),
                  )
                }
              >
                <label className="vp-field">
                  وضعیت جدید
                  <select name="status" required>
                    <option value="">انتخاب کنید</option>
                    {(nextStatus[String(item.status)] || []).map((value) => (
                      <option key={value} value={value}>
                        {readable(value)}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  name="reference"
                  label="مرجع تأیید پرداخت یا بازپرداخت"
                  required={false}
                />
                <Field
                  name="tracking"
                  label="کد رهگیری ارسال"
                  required={false}
                />
                <button className="vp-primary" disabled={busy}>
                  ثبت تغییر
                </button>
              </form>
            </section>
          )}
          {item && tab === "support" && (
            <section className="vp-glass vp-card">
              <h2>{String(item.subject)}</h2>
              <form
                className="vp-form"
                onSubmit={(event) =>
                  submit(
                    event,
                    (value) =>
                      mutation(
                        "/admin/support/" + item.id,
                        "PATCH",
                        Object.fromEntries(value),
                      ),
                    () => setItem(undefined),
                  )
                }
              >
                <label className="vp-field">
                  پاسخ
                  <textarea
                    name="reply"
                    required
                    defaultValue={String(item.reply || "")}
                  />
                </label>
                <button className="vp-primary" disabled={busy}>
                  ثبت پاسخ
                </button>
              </form>
            </section>
          )}
        </>
      )}
    </>
  );
}

const nextStatus: Record<string, string[]> = {
  pending_payment: ["paid", "cancelled"],
  paid: ["processing", "refunded"],
  processing: ["shipped", "refunded"],
  shipped: ["delivered"],
  delivered: ["refunded"],
};
const otherColumns: Record<string, [string, (row: Row) => ReactNode][]> = {
  payments: [
    plain("سفارش", "order_id"),
    plain("نوع", "kind"),
    amount("مبلغ", "amount"),
    plain("مرجع", "reference"),
    when,
  ],
  shipping: [plain("سفارش", "order_id"), plain("کد رهگیری", "tracking"), when],
  audit: [
    plain("عملیات", "action"),
    plain("کاربر", "actor_id"),
    plain("شناسه هدف", "target_id"),
    when,
  ],
};

function OrderDetail({ data }: { data: Row }) {
  const payments = (data.payments as Row[]) || [];
  const invoice = payments.some((item) => item.kind === "capture");
  return (
    <>
      <p>
        <span className="vp-pill">{readable(data.status)}</span>{" "}
        {money(data.total)}
      </p>
      <p>{String(data.shipping_address)}</p>
      {Number(data.discount_amount) > 0 && (
        <p>
          تخفیف: {money(data.discount_amount)} ({String(data.coupon_code)})
        </p>
      )}
      {invoice && (
        <>
          <h3>فاکتور خرید وفا</h3>
          <p>
            شماره فاکتور {n(data.id)} · {date(data.created_at)}
          </p>
          <Table
            rows={payments}
            columns={[
              plain("نوع", "kind"),
              amount("مبلغ", "amount"),
              plain("مرجع", "reference"),
              when,
            ]}
          />
        </>
      )}
      {data.tracking ? (
        <p>
          کد رهگیری: <b dir="ltr">{String(data.tracking)}</b>
        </p>
      ) : null}
      <Table
        rows={(data.items as Row[]) || []}
        columns={[
          plain("کتاب", "name"),
          plain("تعداد", "quantity"),
          amount("قیمت واحد", "price"),
        ]}
      />
      <h3>تاریخچه سفارش</h3>
      <Table rows={(data.history as Row[]) || []} columns={[state, when]} />
      <button className="vp-secondary vp-print" onClick={() => window.print()}>
        {invoice ? "چاپ فاکتور" : "چاپ خلاصه سفارش"}
      </button>
    </>
  );
}

function DateFilter({ change }: { change: (date: string) => void }) {
  function preset(days: number) {
    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(end.getUTCDate() - days + 1);
    change(
      new URLSearchParams({
        from: start.toISOString().slice(0, 10),
        to: end.toISOString().slice(0, 10),
      }).toString(),
    );
  }
  return (
    <form
      className="vp-toolbar vp-filters"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        change(
          new URLSearchParams({
            from: String(form.get("from")),
            to: String(form.get("to")),
          }).toString(),
        );
      }}
    >
      <button type="button" className="vp-secondary" onClick={() => preset(1)}>
        امروز
      </button>
      <button type="button" className="vp-secondary" onClick={() => preset(7)}>
        هفته
      </button>
      <button type="button" className="vp-secondary" onClick={() => preset(30)}>
        ماه
      </button>
      <Field name="from" label="از تاریخ" type="date" />
      <Field name="to" label="تا تاریخ" type="date" />
      <button className="vp-secondary">اعمال بازه</button>
    </form>
  );
}

function Overview({
  data,
  admin,
  open,
}: {
  data: Row;
  admin: boolean;
  open: (id: number) => void;
}) {
  const inventory = data.inventory as Row | undefined;
  const metrics = admin
    ? ([
        ["درآمد", money(data.revenue), Wallet],
        ["فروش", n(data.units), ShoppingBag],
        ["سفارش‌ها", n(data.orders), Package],
        ["در انتظار پرداخت", n(data.pending), Clock3],
        ["محصولات", n(inventory?.products), Box],
        ["موجودی", n(inventory?.stock), Box],
        ["تکمیل شده", n(data.completed), CircleCheck],
        ["بازپرداخت شده", n(data.returned), Wallet],
        ...(data.customers === null
          ? []
          : [["مشتریان", n(data.customers), ShoppingBag] as const]),
      ] as const)
    : ([
        ["کل سفارش‌ها", n(data.total), Package],
        ["سفارش‌های فعال", n(data.active), Clock3],
        ["تحویل شده", n(data.completed), CircleCheck],
      ] as const);
  const series = (data.series as Row[]) || [];
  const [mode, setMode] = useState("revenue");
  const peak = Math.max(1, ...series.map((row) => Number(row[mode])));
  return (
    <>
      <div className="vp-metrics">
        {metrics.map(([label, value, Icon]) => (
          <article className="vp-card vp-glass" key={label}>
            <span className="vp-metric-icon">
              <Icon size={21} />
            </span>
            <p>{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <section className="vp-glass vp-card">
        <div className="vp-section-head">
          <h2>{admin ? "عملکرد فروش" : "آخرین سفارش‌ها"}</h2>
          {admin && <ChartNoAxesCombined size={22} />}
        </div>
        {admin ? (
          <>
            <div className="vp-row-actions">
              <button
                aria-pressed={mode === "revenue"}
                onClick={() => setMode("revenue")}
              >
                درآمد
              </button>
              <button
                aria-pressed={mode === "units"}
                onClick={() => setMode("units")}
              >
                تعداد فروش
              </button>
            </div>
            {series.length ? (
              <div className="vp-chart" aria-label="نمودار فروش روزانه">
                {series.map((row) => (
                  <div key={String(row.day)}>
                    <span>
                      {mode === "revenue" ? money(row[mode]) : n(row[mode])}
                    </span>
                    <meter
                      min={0}
                      max={peak}
                      value={Number(row[mode])}
                      aria-label={date(row.day)}
                    />
                    <small>{date(row.day)}</small>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>در این بازه فروش ثبت نشده است.</Empty>
            )}
          </>
        ) : (
          <Table
            rows={(data.recent as Row[]) || []}
            columns={orderColumns}
            actions={(row) => (
              <button onClick={() => open(Number(row.id))}>
                دیدن سفارش‌ها
              </button>
            )}
          />
        )}
      </section>
      {admin && (
        <section className="vp-glass vp-card">
          <h2>پرفروش‌ترین کتاب‌ها</h2>
          <Table
            rows={(data.best as Row[]) || []}
            columns={[
              plain("محصول", "name"),
              plain("تعداد", "units"),
              amount("درآمد", "revenue"),
            ]}
          />
        </section>
      )}
    </>
  );
}

function ProductForm({
  product,
  categories,
  busy,
  cancel,
  save,
}: {
  product: Row;
  categories: Row[];
  busy: boolean;
  cancel: () => void;
  save: (
    event: FormEvent<HTMLFormElement>,
    read: (value: FormData) => Row,
  ) => void;
}) {
  const text = (key: string) => String(product[key] ?? "");
  function read(value: FormData) {
    return {
      ...Object.fromEntries(value),
      price: Number(value.get("price")),
      stock: Number(value.get("stock")),
      discount_price: Number(value.get("discount_price")) || null,
      category_id: Number(value.get("category_id")) || null,
      parent_id: Number(product.parent_id) || null,
      images: String(value.get("images")).split(/\s+/).filter(Boolean),
      attributes: JSON.parse(String(value.get("attributes") || "{}")),
      variants: JSON.parse(String(value.get("variants") || "[]")),
    };
  }
  return (
    <section className="vp-glass vp-card">
      <div className="vp-section-head">
        <h2>{product.id ? "ویرایش محصول" : "کتاب جدید"}</h2>
        <button className="vp-secondary" onClick={cancel}>
          بستن
        </button>
      </div>
      <form
        className="vp-form vp-product-form"
        onSubmit={(event) => save(event, read)}
      >
        <Field name="name" label="نام کتاب" value={text("name")} />
        <Field name="slug" label="شناسه نشانی" value={text("slug")} />
        <Field name="sku" label="SKU" value={text("sku")} />
        {!!product.parent_id && (
          <Field name="edition" label="نام گونه" value={text("edition")} />
        )}
        <Field
          name="brand"
          label="ناشر / برند"
          value={text("brand")}
          required={false}
        />
        <Field
          name="price"
          label="قیمت (تومان)"
          type="number"
          value={text("price")}
        />
        <Field
          name="discount_price"
          label="قیمت تخفیف"
          type="number"
          value={text("discount_price")}
          required={false}
        />
        <Field
          name="stock"
          label="موجودی"
          type="number"
          value={text("stock") || 0}
        />
        <label className="vp-field">
          دسته‌بندی
          <select name="category_id" defaultValue={text("category_id")}>
            <option value="">بدون دسته‌بندی</option>
            {categories.map((row) => (
              <option key={String(row.id)} value={String(row.id)}>
                {String(row.name)}
              </option>
            ))}
          </select>
        </label>
        <Field
          name="summary"
          label="توضیح کوتاه"
          value={text("summary")}
          required={false}
        />
        <Field
          name="seo_title"
          label="عنوان SEO"
          value={text("seo_title")}
          required={false}
        />
        <label className="vp-field">
          توضیح کامل
          <textarea name="description" defaultValue={text("description")} />
        </label>
        <label className="vp-field">
          نشانی HTTPS تصاویر (هر خط یک نشانی)
          <textarea
            name="images"
            dir="ltr"
            defaultValue={((product.images as string[]) || []).join("\n")}
          />
        </label>
        <label className="vp-field">
          ویژگی‌ها (JSON)
          <textarea
            name="attributes"
            dir="ltr"
            defaultValue={JSON.stringify(product.attributes || {}, null, 2)}
          />
        </label>
        <label className="vp-field">
          گونه‌ها (JSON)
          <textarea
            name="variants"
            dir="ltr"
            defaultValue={JSON.stringify(product.variants || [], null, 2)}
          />
        </label>
        <Field
          name="seo_description"
          label="توضیح SEO"
          value={text("seo_description")}
          required={false}
        />
        <button className="vp-primary" disabled={busy}>
          ذخیره محصول
        </button>
      </form>
    </section>
  );
}
