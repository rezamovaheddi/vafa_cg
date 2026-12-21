"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";

type Entry = { id: string; title: string; body: string };

function expand(id: string) {
  const element = document.getElementById(id);
  if (element instanceof HTMLDetailsElement) element.open = true;
}
export function DetailSections({ sections }: { sections: Entry[] }) {
  const t = useTranslations("shop");
  useEffect(() => {
    const reveal = () => expand(window.location.hash.slice(1));
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <div className="detail-sections">
      <nav aria-label={t("more")}>
        {sections.map(({ id, title }) => (
          <a href={`#${id}`} onClick={() => expand(id)} key={id}>
            {title}
          </a>
        ))}
      </nav>
      <div>
        {sections.map(({ id, title, body }, i) => (
          <details key={id} id={id} open={i === 0}>
            <summary>{title}</summary>
            <p>{body}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
