import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/config/routing";

export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`shell ${className}`} {...props} />;
}
export function Section({
  className = "",
  ...props
}: ComponentProps<"section">) {
  return <section className={`section ${className}`} {...props} />;
}
export function Typography({
  as: Tag = "h2",
  className = "",
  ...props
}: ComponentProps<"h2"> & { as?: "h1" | "h2" | "h3" | "p" }) {
  return <Tag className={`display ${className}`} {...props} />;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="label text-gold">{children}</span>;
}
export function Divider() {
  return <hr className="border-line" />;
}
export function Card({ className = "", ...props }: ComponentProps<"article">) {
  return <article className={`group relative ${className}`} {...props} />;
}
export function Button({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button type="button" className={`button label ${className}`} {...props} />
  );
}
export function ButtonLink({
  children,
  className = "",
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link className={`button label ${className}`} {...props}>
      {children}
      <ArrowRight size={20} strokeWidth={1.4} className="rtl:rotate-180" />
    </Link>
  );
}
export function IconButton({
  className = "",
  ...props
}: ComponentProps<"button"> & { "aria-label": string }) {
  return (
    <button type="button" className={`icon-button ${className}`} {...props} />
  );
}
export function Input({
  label,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="grid gap-2">
      {label}
      <input className="p-3 border border-line bg-transparent" {...props} />
    </label>
  );
}
export function Skeleton() {
  return (
    <div aria-hidden className="h-6 bg-ivory/10 motion-safe:animate-pulse" />
  );
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="py-12 text-center">
      {children}
    </div>
  );
}
