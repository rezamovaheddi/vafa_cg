"use client";
import { useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Link } from "@/config/routing";
import { pages } from "@/shared/constants/brand";
import { Drawer } from "@/shared/ui/dialog";
import { EmptyState, IconButton, Typography, ButtonLink } from "@/shared/ui";
import { productPath } from "@/features/catalog/data";
import type { ProductId } from "@/entities/product";
import { useSaved } from "./use-saved";

export function SaveProduct({
  id,
  full = false,
}: {
  id: ProductId;
  full?: boolean;
}) {
  const { items, toggle } = useSaved();
  const t = useTranslations();
  const saved = items.some((item) => item.id === id);
  const name = t(`catalog.${id}.name`);
  return (
    <button
      type="button"
      className={full ? "button label save-product" : "save-product"}
      aria-label={t(saved ? "saved.remove" : "saved.add", { name })}
      aria-pressed={saved}
      onClick={() => toggle(id)}
    >
      <Heart
        size={20}
        strokeWidth={1.5}
        fill={saved ? "currentColor" : "none"}
      />
      {full && t(saved ? "saved.saved" : "saved.save")}
    </button>
  );
}

export function Favourites({ banner = false }: { banner?: boolean }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const { items } = useSaved();
  const fmt = useFormatter();
  const close = () => setOpen(false);
  return (
    <>
      {banner ? (
        <button
          type="button"
          className="button label"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Heart size={18} />
          {t("store.openSaved")}
        </button>
      ) : (
        <IconButton
          aria-label={t("saved.title")}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="saved-toggle"
          onClick={() => setOpen(true)}
        >
          <Heart />
          {items.length > 0 && <span>{fmt.number(items.length)}</span>}
        </IconButton>
      )}
      <Drawer
        label={t("saved.title")}
        closeLabel={t("nav.close")}
        open={open}
        onClose={close}
      >
        <div className="px-6 pt-6 pb-12">
          <Typography className="saved-title pe-12 mb-9">
            {t("saved.title")}
          </Typography>
          {!items.length ? (
            <EmptyState>
              <Heart
                className="mx-auto mb-6 text-gold"
                size={40}
                strokeWidth={1}
              />
              {t("saved.empty")}
              <p className="text-sm text-muted mt-2">{t("saved.hint")}</p>
            </EmptyState>
          ) : (
            <ul>
              {items.map((item) => (
                <li
                  className="flex items-center border-t border-line py-4"
                  key={item.id}
                >
                  <Link
                    href={productPath(item.id)}
                    className="flex items-center gap-4 grow"
                    onClick={close}
                  >
                    <Image
                      src={item.image}
                      className="rounded-xl"
                      width={78}
                      height={78}
                      alt=""
                    />
                    <span>
                      {t(`catalog.${item.id}.name`)}
                      <small className="block text-muted">
                        {t(`catalog.${item.id}.cut`)}
                      </small>
                    </span>
                  </Link>
                  <SaveProduct id={item.id} />
                </li>
              ))}
            </ul>
          )}
          <ButtonLink
            className="w-full mt-6"
            href={pages.catalog}
            onClick={close}
          >
            {t("hero.explore")}
          </ButtonLink>
        </div>
      </Drawer>
    </>
  );
}
