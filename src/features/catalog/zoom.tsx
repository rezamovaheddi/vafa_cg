"use client";
import { useState } from "react";
import Image from "next/image";
import { Expand } from "lucide-react";
import { useTranslations, useFormatter } from "next-intl";
import type { Product } from "@/entities/product";
import { Modal } from "@/shared/ui/dialog";

export function Zoom({ item }: { item: Product }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const t = useTranslations(),
    fmt = useFormatter();
  const photos = [item.image, ...(item.gallery ?? [])];
  const name = t(`catalog.${item.id}.name`);
  const label = (index: number) =>
    t("catalog.photo", { name, number: fmt.number(index + 1) });
  return (
    <div className="detail-art">
      <button
        type="button"
        className="zoom-trigger"
        aria-label={t("shop.zoom")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Image
          src={photos[selected]}
          alt={label(selected)}
          width={800}
          height={960}
          sizes="(max-width:767px) 90vw, 46vw"
          preload
        />
        <span className="zoom-label">
          <Expand size={15} />
          {t("shop.zoom")}
        </span>
      </button>
      {photos.length > 1 && (
        <div className="thumbnails" role="group" aria-label={t("shop.gallery")}>
          {photos.map((photo, index) => (
            <button
              type="button"
              key={photo}
              aria-label={label(index)}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >
              <Image src={photo} width={72} height={90} alt="" />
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
    </div>
  );
}
