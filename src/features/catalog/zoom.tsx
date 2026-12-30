"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Expand } from "lucide-react";
import { useTranslations, useFormatter } from "next-intl";
import type { Product } from "@/entities/product";
import { Modal } from "@/shared/ui/dialog";

export function Zoom({ item }: { item: Product }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const gallery = useRef<HTMLDivElement>(null);
  const t = useTranslations(),
    fmt = useFormatter();
  const photos = [item.image, ...(item.gallery ?? [])];
  const name = t(`catalog.${item.id}.name`);
  const label = (index: number) =>
    t("catalog.photo", { name, number: fmt.number(index + 1) });

  function select(index: number) {
    gallery.current?.children[index].scrollIntoView({
      block: "nearest",
      inline: "center",
    });
  }

  return (
    <>
      <div
        ref={gallery}
        className="detail-art"
        onScroll={({ currentTarget }) => {
          const { scrollLeft, scrollWidth, clientWidth } = currentTarget;
          if (scrollWidth <= clientWidth) return;
          // The first and last photos snap to the center in both directions.
          const progress = Math.min(
            1,
            Math.abs(scrollLeft) / (scrollWidth - clientWidth),
          );
          setSelected(Math.round(progress * (photos.length - 1)));
        }}
      >
        {photos.map((photo, index) => {
          const active = selected === index;
          return (
            <button
              type="button"
              key={photo}
              className={active ? "photo-slide zoom-trigger" : "photo-slide"}
              aria-label={active ? t("shop.zoom") : label(index)}
              aria-haspopup={active ? "dialog" : undefined}
              tabIndex={active ? 0 : -1}
              onClick={() => (active ? setOpen(true) : select(index))}
            >
              <span className="slide-content">
                <Image
                  src={photo}
                  alt={label(index)}
                  width={800}
                  height={960}
                  sizes="(max-width:784px) 90vw, 46vw"
                  preload={index === 0}
                  draggable={false}
                />
                {active && (
                  <span className="zoom-label">
                    <Expand size={18} />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {photos.length > 1 && (
        <div className="thumbnails" role="group" aria-label={t("shop.gallery")}>
          {photos.map((photo, index) => (
            <button
              type="button"
              key={photo}
              aria-label={label(index)}
              aria-pressed={selected === index}
              onClick={() => select(index)}
            >
              <Image src={photo} width={72} height={72} alt="" />
            </button>
          ))}
        </div>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        label={label(selected)}
        closeLabel={t("nav.close")}
      >
        <Image
          src={photos[selected]}
          alt={label(selected)}
          width={900}
          height={1200}
          sizes="(max-width:767px) 92vw, 696px"
          className="zoom-photo"
        />
      </Modal>
    </>
  );
}
