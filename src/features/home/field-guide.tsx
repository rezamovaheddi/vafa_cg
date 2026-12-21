"use client";
import { useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/config/routing";
import { Container, IconButton, Typography } from "@/shared/ui";
import { Mark } from "@/shared/components/mark";
import { products, productPath } from "../catalog/data";
import { LeafPlate } from "./leaf-plate";

export function FieldGuide() {
  const t = useTranslations();
  const fmt = useFormatter();
  const rtl = useLocale() === "fa";
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const { id } = products[index];
  const page = t("store.page", {
    current: fmt.number(index + 1),
    total: fmt.number(products.length),
  });
  const step = (delta: number) =>
    setIndex((i) => (i + delta + products.length) % products.length);
  const turn = (right: boolean) => step(right !== rtl ? 1 : -1);
  return (
    <section
      id="guide"
      className="field-guide"
      aria-label={t("store.book")}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          turn(e.key === "ArrowRight");
        }
      }}
    >
      <Container>
        <div className="book-head">
          <Typography>
            <BookOpen strokeWidth={1.45} />
            {t("store.book")}
          </Typography>
          <span aria-live="polite">{page}</span>
        </div>
        <div className="book-reader">
          <IconButton aria-label={t("store.prev")} onClick={() => step(-1)}>
            <ChevronLeft className="rtl:rotate-180" />
          </IconButton>
          <div
            className="book"
            onTouchStart={(e) => {
              start.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const dx =
                e.changedTouches[0].clientX -
                (start.current ?? e.changedTouches[0].clientX);
              if (Math.abs(dx) > 50) turn(dx < 0);
              start.current = null;
            }}
          >
            <div className="book-illustration" aria-hidden="true">
              <div key={id}>
                <LeafPlate id={id} />
                <em lang="en" dir="ltr">
                  {id === "onyx"
                    ? "Virginia & Burley"
                    : id === "ivory"
                      ? "Virginia"
                      : "Burley"}
                </em>
              </div>
            </div>
            <div className="book-copy">
              <span className="ribbon">
                <Mark />
              </span>
              <div key={id}>
                <small>{t(`catalog.${id}.cut`)}</small>
                <Typography as="h3">{t(`catalog.${id}.name`)}</Typography>
                <p>{t(`catalog.${id}.detail`)}</p>
                <Link href={productPath(id)}>
                  {t("catalog.details")}
                  <ArrowRight size={17} className="rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
          <IconButton aria-label={t("store.next")} onClick={() => step(1)}>
            <ChevronRight className="rtl:rotate-180" />
          </IconButton>
        </div>
        <div className="guide-tabs" role="group" aria-label={t("store.book")}>
          {products.map(({ id }, i) => (
            <button
              type="button"
              key={id}
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
            >
              {t(`catalog.${id}.name`)}
            </button>
          ))}
        </div>
      </Container>
    </section>
  );
}
