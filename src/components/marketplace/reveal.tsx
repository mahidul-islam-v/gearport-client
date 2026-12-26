"use client";

import {
  LazyMotion,
  domAnimation,
  m,
  useInView,
  useReducedMotion,
} from "motion/react";
import { useRef, type ReactNode } from "react";

const revealTransition = { duration: 0.28, ease: [0.2, 0, 0, 1] as const };
const from = { opacity: 0.93, y: 8 };
const rest = { opacity: 1, y: 0 };

export function RevealScope({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}

export function Reveal({
  children,
  className,
  eager = false,
}: {
  children: ReactNode;
  className?: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reducedMotion = useReducedMotion();
  const visible = eager || inView || reducedMotion;

  return (
    <m.div
      ref={ref}
      className={className}
      data-reveal
      initial={false}
      animate={visible ? rest : from}
      transition={reducedMotion ? { duration: 0 } : revealTransition}
      style={{ opacity: 1 }}
    >
      {children}
    </m.div>
  );
}
