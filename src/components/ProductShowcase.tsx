import { useEffect, useRef, useState } from "react";
import { Radio } from "lucide-react";
import productLoop from "@/assets/product-loop.mp4";
import productLoopPoster from "@/assets/product-loop-poster.webp";
import { SharkVisual } from "@/components/mascot/SharkVisual";

export function ProductShowcase() {
  const frameRef = useRef<HTMLDivElement>(null);
  // Only fetch the 4 MB loop once the preview is about to scroll into view.
  const [load, setLoad] = useState(false);
  useEffect(() => {
    const el = frameRef.current;
    if (!el || load) return;
    if (typeof IntersectionObserver === "undefined") { setLoad(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setLoad(true); io.disconnect(); }
    }, { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [load]);
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  return (
    <section className="relative overflow-hidden bg-background py-20 sm:py-28" aria-labelledby="product-showcase-title">
      <div className="container mx-auto px-6">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="mb-4 font-mono text-xs uppercase text-accent">See Hyvo at work</p>
          <h2 id="product-showcase-title" className="font-display text-4xl font-bold text-foreground sm:text-5xl">Your broadcast, understood in real time.</h2>
          <p className="mt-5 text-lg text-muted-foreground">Watch the desktop command center take a voice command and save a clip — without you ever leaving the stream.</p>
        </div>

        <div className="mx-auto max-w-6xl overflow-hidden rounded-lg border border-accent/25 bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-accent/20 bg-background/55 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase text-accent sm:text-xs"><Radio className="h-3.5 w-3.5" /> HYVO co-pilot / desktop preview</div>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">Silent walkthrough</span>
          </div>
          <div ref={frameRef} className="relative aspect-video">
            <video
              src={load ? productLoop : undefined}
              poster={productLoopPoster}
              autoPlay={!reduceMotion}
              controls={reduceMotion}
              muted
              loop
              playsInline
              preload="none"
              width={1920}
              height={1080}
              aria-label="Silent walkthrough: Hyvo hears 'clip that moment', saves a clip of the last 30 seconds and confirms it"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2 rounded-2xl border border-accent/25 bg-background/80 px-3 py-2 shadow-xl backdrop-blur-xl sm:bottom-5 sm:right-5">
              <SharkVisual size="sm" />
              <div className="hidden sm:block">
                <p className="font-mono text-[10px] uppercase text-accent">Hyvo buddy</p>
                <p className="text-xs text-muted-foreground">Here when you call.</p>
              </div>
            </div>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-6xl text-right font-mono text-[10px] uppercase text-muted-foreground">Product preview · desktop app</p>
      </div>
    </section>
  );
}
