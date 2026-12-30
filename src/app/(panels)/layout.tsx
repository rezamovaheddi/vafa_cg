import { fonts } from "@/config/fonts";
import "@/features/panels/panels.css";

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
