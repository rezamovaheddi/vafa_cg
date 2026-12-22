import { ChevronDown, MapPin, UserRound } from "lucide-react";
import {
  useMessages,
  useFormatter,
  useLocale,
  useTranslations,
} from "next-intl";
import type { ReactNode } from "react";
import { provinces, todayInIran, validate, type Details } from "./delivery";

export function AddressFields({
  data,
  update,
  attempted,
}: {
  data: Details;
  update: (data: Details) => void;
  attempted: boolean;
}) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const fmt = useFormatter();
  const today = todayInIran();
  const errors = validate(data, today);
  type Field = keyof typeof errors;
  function props(key: keyof Details) {
    const field = key === "month" || key === "year" ? "day" : key;
    const invalid = attempted && field !== "unit" && Boolean(errors[field]);
    return {
      id: key,
      name: key,
      value: data[key],
      required: key !== "unit",
      "aria-invalid": invalid,
      "aria-describedby": invalid ? field + "-error" : undefined,
      onChange: (
        event: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => update({ ...data, [key]: event.target.value }),
    };
  }
  function error(field: Field) {
    const message = errors[field];
    if (attempted && message)
      return (
        <small role="alert" id={field + "-error"}>
          {t(message)}
        </small>
      );
  }
  function field(key: Field | "unit", control: ReactNode, className = "") {
    return (
      <div className={"field " + className}>
        <label htmlFor={key}>
          {t(key)}{" "}
          {key === "unit" ? (
            <span>({t("optional")})</span>
          ) : (
            <em aria-hidden="true">*</em>
          )}
        </label>
        {control}
        {key !== "unit" && error(key)}
      </div>
    );
  }
  function select(
    key: "day" | "month" | "year" | "province",
    options: ReactNode,
  ) {
    return (
      <div className="select-box">
        <select {...props(key)} aria-label={t(key)}>
          <option value="">
            {t(key === "province" ? "provinceHint" : key)}
          </option>
          {options}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    );
  }
  const numbers = (count: number, start = 1, step = 1) =>
    Array.from({ length: count }, (_, i) => {
      const value = start + i * step;
      return (
        <option key={value} value={value}>
          {fmt.number(value, { useGrouping: false })}
        </option>
      );
    });
  const months = useMessages().cart.months as Record<string, string>;
  return (
    <>
      <section>
        <h1>
          <UserRound />
          {t("recipient")}
        </h1>
        <div className="fields">
          {field(
            "name",
            <input
              {...props("name")}
              autoComplete="name"
              maxLength={90}
              placeholder={t("nameHint")}
            />,
          )}
          <fieldset className="field">
            <legend>
              {t("birth")} <em aria-hidden="true">*</em>
            </legend>
            <div className="birth">
              {select("day", numbers(31))}
              {select(
                "month",
                Object.entries(months).map(([m, name]) => (
                  <option key={m} value={m}>
                    {name}
                  </option>
                )),
              )}
              {select("year", numbers(126, today.year, -1))}
            </div>
            {error("day")}
          </fieldset>
        </div>
      </section>
      <section>
        <h2>
          <MapPin />
          {t("destination")}
        </h2>
        <div className="fields">
          {field(
            "province",
            select(
              "province",
              provinces.map(([fa, en]) => {
                const name = locale === "fa" ? fa : en;
                return (
                  <option key={en} value={name}>
                    {name}
                  </option>
                );
              }),
            ),
          )}
          {field(
            "city",
            <input
              {...props("city")}
              autoComplete="address-level2"
              placeholder={t("cityHint")}
              maxLength={60}
            />,
          )}
          {field(
            "street",
            <textarea
              {...props("street")}
              rows={2}
              placeholder={t("streetHint")}
              maxLength={400}
              autoComplete="street-address"
            />,
            "street",
          )}
          <div className="house">
            {field("building", <input {...props("building")} maxLength={12} />)}
            {field("unit", <input {...props("unit")} maxLength={12} />)}
          </div>
          {field(
            "code",
            <input
              {...props("code")}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder={t("codeHint")}
              maxLength={15}
            />,
          )}
        </div>
      </section>
    </>
  );
}
