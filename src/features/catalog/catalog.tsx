"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Plus } from "lucide-react";
import { Card, Typography, Badge } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { Modal } from "@/shared/ui/dialog";
import { cigars } from "./data";
import { Specifications } from "./specifications";
import type { Cigar } from "@/entities/cigar";
export function Catalog() {
  const t = useTranslations("catalog");
  const [selected, select] = useState<Cigar | null>(null);
  return (
    <>
      <div className="grid gap-10 sm:grid-cols-3 sm:gap-5 lg:gap-8">
        {cigars.map((item, i) => (
          <Reveal key={item.id} delay={i * 0.08}>
            <Card>
              <div className="product-photo">
                <Image
                  src={item.image}
                  alt=""
                  width={480}
                  height={1024}
                  sizes="(max-width:640px) 90vw, 30vw"
                />
              </div>
              <div className="flex justify-between items-center py-5 border-b border-line">
                <div>
                  <Badge>{t(`${item.id}.format`)}</Badge>
                  <Typography as="h3" className="mt-1">
                    {t(`${item.id}.name`)}
                  </Typography>
                </div>
                <button
                  type="button"
                  className="icon-button after:absolute after:inset-0"
                  aria-label={`${t("details")} — ${t(`${item.id}.name`)}`}
                  aria-haspopup="dialog"
                  onClick={() => select(item)}
                >
                  <Plus />
                </button>
              </div>
            </Card>
          </Reveal>
        ))}
      </div>
      <Modal
        label={selected ? t(`${selected.id}.name`) : t("details")}
        open={!!selected}
        onClose={() => select(null)}
        closeLabel={t("close")}
      >
        {selected && (
          <div className="grid sm:grid-cols-[32%_1fr]">
            <div className="product-photo h-48! sm:h-full!">
              <Image
                src={selected.image}
                width={480}
                height={1024}
                sizes="260px"
                alt=""
              />
            </div>
            <div className="p-6 sm:p-10">
              <Typography className="pe-8">
                {t(`${selected.id}.name`)}
              </Typography>
              <p className="copy my-6">{t(`${selected.id}.detail`)}</p>
              <Specifications item={selected} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
