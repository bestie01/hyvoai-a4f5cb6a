import { motion, useReducedMotion } from "framer-motion";
import shark from "@/assets/hyvo-shark-256.webp";
import { cn } from "@/lib/utils";

export type SharkMood = "idle" | "thinking" | "celebrate" | "alert";

interface SharkVisualProps {
  mood?: SharkMood;
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const SIZES = {
  sm: "h-12 w-12",
  md: "h-20 w-20",
  lg: "h-32 w-32",
  hero: "h-40 w-40 sm:h-48 sm:w-48",
};

/** Shared, decorative shark artwork with motion that follows the user's OS preference. */
export function SharkVisual({ mood = "idle", size = "md", className }: SharkVisualProps) {
  const reduceMotion = useReducedMotion();
  const animation = mood === "celebrate"
    ? { y: [0, -18, 0, -10, 0], rotate: [0, -7, 7, -3, 0], scale: [1, 1.08, 1] }
    : mood === "alert"
      ? { x: [0, -4, 4, -3, 3, 0] }
      : mood === "thinking"
        ? { y: [0, -3, 0], rotate: [0, 2, 0, -2, 0] }
        : { y: [0, -6, 0], rotate: [0, -1, 0, 1, 0] };

  return (
    <div className={cn("relative shrink-0", SIZES[size], className)} aria-hidden="true">
      <div className="absolute inset-x-[12%] bottom-[3%] h-[12%] rounded-[100%] border border-accent/40 bg-accent/10 shadow-[0_0_24px_hsl(var(--accent)/0.3)]" />
      <motion.img
        src={shark}
        alt=""
        width={256}
        height={256}
        loading="lazy"
        decoding="async"
        className="relative h-full w-full object-contain drop-shadow-[0_0_18px_hsl(var(--accent)/0.4)]"
        animate={reduceMotion ? undefined : animation}
        transition={mood === "celebrate" || mood === "alert"
          ? { duration: mood === "celebrate" ? 0.9 : 0.45 }
          : { duration: mood === "thinking" ? 1.8 : 3.4, repeat: Infinity, ease: "easeInOut" }}
      />
      {mood === "celebrate" && !reduceMotion && (
        <motion.span
          className="pointer-events-none absolute inset-0 rounded-full border border-success/60"
          initial={{ opacity: 0.8, scale: 0.65 }}
          animate={{ opacity: 0, scale: 1.45 }}
          transition={{ duration: 0.9 }}
        />
      )}
    </div>
  );
}
