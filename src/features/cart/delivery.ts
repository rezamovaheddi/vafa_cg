import { isValidJalaaliDate } from "jalaali-js";

export const provinces = [
  ["آذربایجان شرقی", "East Azerbaijan"],
  ["آذربایجان غربی", "West Azerbaijan"],
  ["اردبیل", "Ardabil"],
  ["اصفهان", "Isfahan"],
  ["البرز", "Alborz"],
  ["ایلام", "Ilam"],
  ["بوشهر", "Bushehr"],
  ["تهران", "Tehran"],
  ["چهارمحال و بختیاری", "Chaharmahal and Bakhtiari"],
  ["خراسان جنوبی", "South Khorasan"],
  ["خراسان رضوی", "Razavi Khorasan"],
  ["خراسان شمالی", "North Khorasan"],
  ["خوزستان", "Khuzestan"],
  ["زنجان", "Zanjan"],
  ["سمنان", "Semnan"],
  ["سیستان و بلوچستان", "Sistan and Baluchestan"],
  ["فارس", "Fars"],
  ["قزوین", "Qazvin"],
  ["قم", "Qom"],
  ["کردستان", "Kurdistan"],
  ["کرمان", "Kerman"],
  ["کرمانشاه", "Kermanshah"],
  ["کهگیلویه و بویراحمد", "Kohgiluyeh and Boyer-Ahmad"],
  ["گلستان", "Golestan"],
  ["گیلان", "Gilan"],
  ["لرستان", "Lorestan"],
  ["مازندران", "Mazandaran"],
  ["مرکزی", "Markazi"],
  ["هرمزگان", "Hormozgan"],
  ["همدان", "Hamadan"],
  ["یزد", "Yazd"],
];

export const blank = {
  name: "",
  day: "",
  month: "",
  year: "",
  province: "",
  city: "",
  street: "",
  building: "",
  unit: "",
  code: "",
};
export type Details = typeof blank;

export function postalDigits(value: string) {
  return value
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[\s-]/g, "");
}

export function todayInIran() {
  const format = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = format.formatToParts(new Date());
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function validate(data: Details, today = todayInIran()) {
  const year = Number(data.year),
    month = Number(data.month),
    day = Number(data.day);
  const turned18 =
    (year + 18) * 10000 + month * 100 + day <=
    today.year * 10000 + today.month * 100 + today.day;
  const validName =
    /^[\p{L}\p{M}‌\s.'’-]+$/u.test(data.name) &&
    data.name
      .trim()
      .split(/\s+/)
      .filter((part) => /\p{L}/u.test(part)).length >= 2;
  return {
    name: validName ? null : "nameError",
    day:
      !isValidJalaaliDate(year, month, day) || !year
        ? "birthError"
        : turned18
          ? null
          : "ageError",
    province: data.province ? null : "provinceError",
    city: /\p{L}/u.test(data.city) ? null : "cityError",
    street: data.street.trim().length >= 5 ? null : "streetError",
    building: data.building.trim() ? null : "buildingError",
    code: /^\d{10}$/.test(postalDigits(data.code)) ? null : "codeError",
  } as const;
}
