import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Section, Typography, Badge } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { cigars } from "../catalog/data";
import { Specifications } from "../catalog/specifications";
export function Editions() {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  return cigars.map((item, i) => (
    <Section key={item.id} className="border-t border-line">
      <Reveal>
        <article className="grid md:grid-cols-2 gap-10 md:gap-[9vw] items-center">
          <div className={`product-photo ${i % 2 ? "md:order-last" : ""}`}>
            <Image
              src={item.image}
              alt=""
              width={480}
              height={1024}
              sizes="(max-width:768px) 90vw, 40vw"
            />
          </div>
          <div>
            <Badge>
              {t("edition", {
                number: fmt.number(i + 1, { minimumIntegerDigits: 2 }),
              })}
            </Badge>
            <Typography className="mt-4">{t(`${item.id}.name`)}</Typography>
            <p className="copy my-7">{t(`${item.id}.detail`)}</p>
            <Specifications item={item} />
          </div>
        </article>
      </Reveal>
    </Section>
  ));
}
