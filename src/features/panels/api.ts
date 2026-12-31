export type User = {
  id: number;
  name: string;
  email: string;
  phone: string;
  birth_date?: string | null;
  role: "admin" | "seller" | "customer";
};

const messages: Record<string, string> = {
  recovery_unavailable: "ارسال ایمیل بازیابی در دسترس نیست.",
  invalid_reset: "لینک بازیابی منقضی یا استفاده شده است.",
  age_restricted: "خرید فقط برای افراد ۱۸ سال تمام مجاز است. اگر تاریخ تولدتان ثبت نشده، پروفایل را تکمیل کنید.",
  invalid_birth_date: "تاریخ تولد معتبر وارد کنید.",
  invalid_coupon: "کد تخفیف معتبر نیست یا سقف استفاده تمام شده است.",
  payment_unavailable: "درگاه آنلاین تنظیم نشده است.",
  payment_in_progress: "درخواست پرداخت برخط برای این سفارش ثبت شده است.",
  gateway_failed: "درگاه پرداخت پاسخ معتبر نداد.",

  api_unavailable: "ارتباط با سرور برقرار نشد.",
  auth_unavailable: "ورود موقتاً در دسترس نیست.",
  session_expired: "نشست شما پایان یافته است. دوباره وارد شوید.",
  invalid_credentials: "شناسه یا رمز عبور درست نیست.",
  duplicate: "این مقدار قبلاً ثبت شده است.",
  forbidden: "به این بخش دسترسی ندارید.",
  invalid_registration: "اطلاعات ثبت‌نام و تکرار رمز را بررسی کنید.",
  rate_limited: "تعداد تلاش‌ها زیاد است. یک دقیقه دیگر امتحان کنید.",
  stock_unavailable: "موجودی برای این تعداد کافی نیست.",
  cart_unavailable: "سبد خالی است یا موجودی تغییر کرده است.",
  invalid_transition: "این تغییر وضعیت برای سفارش مجاز نیست.",
  csrf: "نشانی سایت در تنظیمات API مجاز نیست.",
  payment_reference_required: "مرجع پرداخت یا بازپرداخت را وارد کنید.",
  tracking_required: "کد رهگیری را وارد کنید.",
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(messages[code] || "انجام عملیات ممکن نشد. اطلاعات را بررسی کنید.");
  }
}

type Options = { method?: string; data?: unknown; key?: string };
let refreshing: Promise<Response> | undefined;
function send(path: string, options: Options) {
  return fetch("/api/v1" + path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Vafa-CSRF": "1",
      ...(options.key ? { "Idempotency-Key": options.key } : {}),
    },
    body: options.data === undefined ? undefined : JSON.stringify(options.data),
    cache: "no-store",
  });
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let response = await send(path, options);
  if (
    response.status === 401 &&
    (await response.clone().json()).error === "session_expired"
  ) {
    refreshing ??= send("/auth/refresh", { method: "POST" }).finally(() => {
      refreshing = undefined;
    });
    if ((await refreshing).ok) response = await send(path, options);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(response.status, data.error || "internal_error");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
