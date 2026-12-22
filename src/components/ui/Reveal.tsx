"use client";

import { useContext } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { ContentContextOptional } from "@/lib/content/context";

type RevealProps = HTMLMotionProps<"div"> & { delay?: number; y?: number };

/** Fades + lifts content into view once, the first time it scrolls on screen. */
export function Reveal({ delay = 0, y = 24, children, ...rest }: RevealProps) {
  // admin → Animation Settings → "Scroll reveal" off: content is simply there
  const off = useContext(ContentContextOptional)?.settings.motion?.scrollReveal === false;
  if (off) return <motion.div {...rest}>{children}</motion.div>;
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -4% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
