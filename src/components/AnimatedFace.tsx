"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Face from "./Face";
import type { Expression, FaceKind } from "@/lib/scenarios";

export interface LevelSource {
  level: number;
  hasSignal: boolean;
}

/**
 * Brings a Face to life: blinking, idle nodding while listening, and a mouth driven by
 * the real voice level (with a synthetic fallback when no audio level is available).
 */
export default function AnimatedFace({
  kind,
  expression,
  speaking,
  levelRef,
  heat = 0,
  size = 280,
  fluid = false,
}: {
  kind: FaceKind;
  expression: Expression;
  speaking: boolean;
  /** Ref to the live audio tap; read every animation frame. */
  levelRef?: RefObject<LevelSource | null>;
  heat?: number;
  size?: number;
  fluid?: boolean;
}) {
  const [frame, setFrame] = useState({ mouth: 0, bob: 0, tilt: 0, look: 0 });
  const [blink, setBlink] = useState(false);
  const speakingRef = useRef(speaking);
  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = (now - t0) / 1000;
      const src = levelRef?.current;
      let mouth = 0;
      if (src?.hasSignal) {
        mouth = src.level > 0.04 ? Math.min(1, src.level * 1.15) : 0;
      } else if (speakingRef.current) {
        mouth = Math.max(0, Math.sin(t * 17) * 0.5 + Math.sin(t * 7.3) * 0.3 + 0.25);
      }
      const talking = mouth > 0.05;
      setFrame({
        mouth,
        bob: talking ? -mouth * 4 : Math.sin(t * 1.6) * 1.5,
        tilt: talking ? Math.sin(t * 3.1) * 2 : Math.sin(t * 0.7) * 3,
        look: talking ? 0 : Math.sin(t * 0.45) * 0.8,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [levelRef]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        schedule();
      }, 1800 + Math.random() * 3200);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  return <Face kind={kind} expression={expression} mouth={frame.mouth} bob={frame.bob} tilt={frame.tilt} look={frame.look} blink={blink} heat={heat} size={size} fluid={fluid} />;
}
