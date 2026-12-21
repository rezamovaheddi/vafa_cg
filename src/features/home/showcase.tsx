import Image from "next/image";
import { ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
import { products, productPath } from "../catalog/data";
import { Container } from "@/shared/ui";

export function Showcase() {
  const t = useTranslations();
  const tiles = products.map(({ id, image }) => ({
    image,
    href: productPath(id),
    name: t(`catalog.${id}.name`),
    caption: t(`catalog.${id}.cut`),
    icon: ArrowUpRight,
  }));
  tiles.push({
    image: "/images/tobacco/collection.webp",
    href: "/collection",
    name: t("nav.collection"),
    caption: t("store.trio"),
    icon: ArrowLeftRight,
  });
  return (
    <Container>
      <nav className="showcase" aria-label={t("store.showcase")}>
        {tiles.map(({ image, href, name, caption, icon: Icon }) => (
          <Link href={href} key={href}>
            <Image
              src={image}
              alt=""
              fill
              sizes="(max-width:640px) 46vw, 23vw"
            />
            <span>
              <small>{caption}</small>
              <strong>{name}</strong>
            </span>
            <Icon className="rtl:-scale-x-100" strokeWidth={1.5} />
          </Link>
        ))}
      </nav>
    </Container>
  );
}
