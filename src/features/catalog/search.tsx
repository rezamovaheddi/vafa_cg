"use client";
import { useState, useEffect, useRef } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/config/routing";
import { Drawer } from "@/shared/ui/dialog";
import { IconButton, Typography, EmptyState } from "@/shared/ui";
import { products, productPath } from "./data";

function normalize(text: string) {
  return text
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s\u200c\u064b-\u065f]/g, "");
}

export function ProductSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const nav = useTranslations("nav"),
    t = useTranslations("catalog");
  const shop = useTranslations("shop");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  const term = normalize(query);
  const results = products.filter(({ id, category }) =>
    [id, t(`${id}.name`), t(`categories.${category}`), t(`${id}.pack`)].some(
      (value) => normalize(value).includes(term),
    ),
  );
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  return (
    <>
      <IconButton
        className="search-trigger"
        aria-label={nav("search")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Search />
        <span>{shop("search")}</span>
      </IconButton>
      <Drawer
        label={nav("search")}
        closeLabel={nav("close")}
        open={open}
        onClose={close}
      >
        <div className="p-6">
          <Typography className="saved-title pe-12 mb-6">
            {nav("search")}
          </Typography>
          <input
            type="search"
            ref={input}
            aria-label={nav("search")}
            placeholder={nav("placeholder")}
            className="w-full border border-line rounded-full px-5 py-3 mb-5 bg-white"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {results.length ? (
            <ul>
              {results.map(({ id, image, category }) => (
                <li key={id}>
                  <Link
                    href={productPath(id)}
                    className="flex items-center gap-4 py-4 border-b border-line"
                    onClick={close}
                  >
                    <Image
                      src={image}
                      alt=""
                      width={76}
                      height={76}
                      className="rounded-xl"
                    />
                    <span className="grow">
                      {t(`${id}.name`)}
                      <small className="block text-muted">
                        {t(`categories.${category}`)} · {t(`${id}.pack`)}
                      </small>
                    </span>
                    <ArrowUpRight size={18} className="rtl:-scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>{nav("noResults")}</EmptyState>
          )}
        </div>
      </Drawer>
    </>
  );
}
