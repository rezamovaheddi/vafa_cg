"use client";
import Image from "next/image";
import { Smoke } from "./smoke";
import { useRef, useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  AnimatePresence,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import { Flourish } from "@/shared/components/mark";
import { ButtonLink, IconButton } from "@/shared/ui";
import { pages } from "@/shared/constants/brand";
import { ease, reveal } from "@/shared/constants/motion";
import { products } from "../catalog/data";
import { QuickView } from "../catalog/quick-view";

const featured = products.find((item) => item.id === "onyx");
const slides = [
  {
    photo: "signature",
    subtitle: "intro",
    action: "explore",
    href: pages.catalog,
  },
  {
    photo: "collection",
    title: "collection",
    subtitle: "collectionKicker",
    action: "collectionLink",
    href: pages.collection,
  },
  {
    photo: "craft",
    title: "craft",
    subtitle: "craftKicker",
    action: "craftLink",
    href: pages.about,
  },
] as const;

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const t = useTranslations("hero"),
    brand = useTranslations("brand"),
    fmt = useFormatter();
  const [index, setIndex] = useState(0);
  const slide = slides[index],
    reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: root,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const step = (delta: number) =>
    setIndex((i) => (i + delta + slides.length) % slides.length);
  const enter = (order: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { ...reveal, delay: 0.07 * order },
  });
  return (
    <section className="hero shell" aria-label={t("region")} ref={root}>
      <m.div className="hero-background" style={{ y: reduce ? 0 : y }}>
        <AnimatePresence initial={false}>
          <m.div
            key={slide.photo}
            className="hero-frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.6, ease }}
          >
            <Image
              src={`/images/tobacco/${slide.photo}.webp`}
              alt=""
              fill
              sizes="(max-width:640px) 125vw, 80vw"
              quality={88}
              preload={index === 0}
            />
          </m.div>
        </AnimatePresence>
        <Smoke />
      </m.div>
      <div className="hero-copy" key={slide.photo} aria-live="polite">
        <m.div className="ornament" {...enter(0)}>
          <Flourish />
          <span lang="en">{t("eyebrow")}</span>
        </m.div>
        <m.h1 {...enter(1)} className="slide-title">
          {"title" in slide ? t(slide.title) : brand("name")}
        </m.h1>
        <m.p {...enter(2)} className="hero-subtitle">
          {t(slide.subtitle)}
        </m.p>
        <m.div {...enter(3)} className="hero-action">
          <ButtonLink href={slide.href}>{t(slide.action)}</ButtonLink>
        </m.div>
      </div>
      {index === 0 && featured && <QuickView item={featured} hotspot />}
      <div className="hero-controls">
        <IconButton aria-label={t("previous")} onClick={() => step(-1)}>
          <ArrowLeft className="rtl:rotate-180" />
        </IconButton>
        <IconButton aria-label={t("next")} onClick={() => step(1)}>
          <ArrowRight className="rtl:rotate-180" />
        </IconButton>
        <div className="pagination">
          {slides.map(({ photo }, i) => (
            <button
              type="button"
              key={photo}
              aria-label={t("position", {
                current: fmt.number(i + 1),
                total: fmt.number(slides.length),
              })}
              aria-current={index === i ? "true" : undefined}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
