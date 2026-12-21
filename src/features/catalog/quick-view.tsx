"use client";
import { AddToCart } from "@/features/account/add-to-cart";
import { useState } from "react";
import Image from "next/image";
import { Eye, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink, Typography } from "@/shared/ui";
import { Modal } from "@/shared/ui/dialog";
import { SaveProduct } from "@/features/saved/favourites";
import type { Product } from "@/entities/product";
import { Specifications } from "./specifications";
import { productPath } from "./data";

export function QuickView({
  item,
  hotspot = false,
}: {
  item: Product;
  hotspot?: boolean;
}) {
  const t = useTranslations("catalog");
  const nav = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const name = t(`${item.id}.name`);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className={hotspot ? "hotspot" : "quick-view"}
        aria-label={t("quickLabel", { name })}
        title={hotspot ? undefined : t("quick")}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {hotspot ? (
          <>
            <Plus size={19} />
            {name}
          </>
        ) : (
          <>
            <Eye size={18} />
            <span>{t("quick")}</span>
          </>
        )}
      </button>
      <Modal
        open={open}
        onClose={close}
        label={t("quickLabel", { name })}
        closeLabel={nav("close")}
      >
        <div className="preview-product">
          <Image
            src={item.image}
            width={696}
            height={696}
            sizes="(max-width:640px) 46vw, 320px"
            alt={t("image", { name })}
          />
          <div>
            <Typography className="mb-5">{name}</Typography>
            <Specifications item={item} />
            {item.sample && <p className="sample-note">{t("sampleNote")}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <ButtonLink href={productPath(item.id)} onClick={close}>
                {t("details")}
              </ButtonLink>
              <AddToCart id={item.id} />
              <SaveProduct id={item.id} />
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
