"use client";
import { useState } from "react";
import Image from "next/image";
import { Expand } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Product } from "@/entities/product";
import { Modal } from "@/shared/ui/dialog";
import { ProductArt } from "./art";
export function Zoom({ item }: { item: Product }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations();
  const label = t("catalog.image", { name: t(`catalog.${item.id}.name`) });
  return (
    <div className="detail-art">
      <button
        type="button"
        className="zoom-trigger"
        aria-label={t("shop.zoom")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ProductArt item={item} large />
        <span className="zoom-label">
          <Expand size={15} />
          {t("shop.zoom")}
        </span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        label={label}
        closeLabel={t("nav.close")}
      >
        <Image
          src={item.image}
          alt={label}
          width={696}
          height={696}
          sizes="(max-width:767px) 92vw, 696px"
          className="zoom-photo"
        />
      </Modal>
    </div>
  );
}
