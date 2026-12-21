"use client";
import type { ReactNode } from "react";
import * as m from "motion/react-m";
import { useReducedMotion } from "motion/react";
import { reveal } from "@/shared/constants/motion";
export function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <m.div
      className="reveal"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -5%" }}
      transition={reduce ? { duration: 0 } : { ...reveal, delay }}
    >
      {children}
    </m.div>
  );
}
