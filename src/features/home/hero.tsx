"use client";
import Image from "next/image";
import { Smoke } from "./smoke";
import { useRef, useState } from "react";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  AnimatePresence,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import { Flourish } from "@/shared/components/mark";
import { ButtonLink, Container, IconButton } from "@/shared/ui";
import { pages } from "@/shared/constants/brand";
import { ease, reveal } from "@/shared/constants/motion";

const slides = [
  { photo: "signature", action: "explore", href: pages.catalog },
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
    locale = useLocale(),
    fmt = useFormatter();
  const [index, setIndex] = useState(0);
  const slide = slides[index],
    rtl = locale === "fa",
    reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: root,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const step = (delta: number) =>
    setIndex((i) => (i + delta + slides.length) % slides.length);
  const number = (n: number) => fmt.number(n, { minimumIntegerDigits: 2 });
  const enter = (order: number) => ({
    initial: { opacity: 0, y: 18, clipPath: "inset(0 0 100% 0)" },
    animate: { opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" },
    transition: reduce ? { duration: 0 } : { ...reveal, delay: 0.1 * order },
  });
  return (
    <section className="hero" aria-label={t("region")} ref={root}>
      <m.div className="hero-background" style={{ y: reduce ? 0 : y }}>
        <AnimatePresence initial={false}>
          <m.div
            key={slide.photo}
            className="hero-frame"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.75, ease }}
          >
            <Image
              src={`/images/tobacco/${slide.photo}.webp`}
              alt=""
              fill
              sizes="(orientation: portrait) 112vh, 100vw"
              quality={88}
              preload={index === 0}
            />
          </m.div>
        </AnimatePresence>
        <Smoke />
      </m.div>
      <Container className="hero-stage">
        <div className="hero-copy" key={slide.photo} aria-live="polite">
          <m.div className="ornament" {...enter(0)}>
            <Flourish />
          </m.div>
          <m.h1
            {...enter(1)}
            lang={index === 0 ? "en" : locale}
            dir={index === 0 ? "ltr" : undefined}
            className={index === 0 ? "wordmark" : "slide-title"}
          >
            {"title" in slide ? t(slide.title) : brand("latin")}
          </m.h1>
          <m.p
            {...enter(2)}
            lang={index === 0 ? "fa" : locale}
            className={index === 0 ? "hero-persian" : "hero-subtitle"}
          >
            {"subtitle" in slide ? t(slide.subtitle) : brand("persian")}
          </m.p>
          <m.div {...enter(3)} className="hero-action">
            <ButtonLink href={slide.href}>{t(slide.action)}</ButtonLink>
          </m.div>
        </div>
      </Container>
      <Container className="hero-bottom">
        <div className="counter" aria-live="polite">
          <span className="sr-only">
            {t("position", {
              current: number(index + 1),
              total: number(slides.length),
            })}
          </span>
          <span aria-hidden>{number(index + 1)}</span>
          <span className="track" aria-hidden>
            <m.span
              animate={{ x: `${(rtl ? -1 : 1) * index * 100}%` }}
              transition={reveal}
              style={{ width: 100 / slides.length + "%" }}
            />
          </span>
          <span aria-hidden>{number(slides.length)}</span>
        </div>
        <a className="scroll-cue label" href="#catalog">
          {t("scroll")}
          <span />
        </a>
        <div className="flex gap-3">
          <IconButton aria-label={t("previous")} onClick={() => step(-1)}>
            <ArrowLeft className="rtl:rotate-180" />
          </IconButton>
          <IconButton aria-label={t("next")} onClick={() => step(1)}>
            <ArrowRight className="rtl:rotate-180" />
          </IconButton>
        </div>
      </Container>
    </section>
  );
}
