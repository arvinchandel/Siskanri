import React, { useEffect, useRef } from "react";

/**
 * Global velocity-reactive liquid cursor blob + click kinetic shockwave & sparks.
 */
export default function LiquidCursor() {
  const blobRef = useRef(null);
  const dotRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
      return undefined;
    }

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let blobX = mouseX;
    let blobY = mouseY;
    let rafId = null;
    let visible = false;

    const interactiveSelector =
      "button, a, input, select, textarea, .is-clickable, [role='button']";

    function onPointerMove(e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      visible = true;

      if (dotRef.current) {
        dotRef.current.style.opacity = "1";
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      if (blobRef.current) {
        blobRef.current.style.opacity = "1";
        const isInteractive = Boolean(e.target?.closest?.(interactiveSelector));
        blobRef.current.classList.toggle("is-hovering", isInteractive);
      }
    }

    function onPointerDown(e) {
      if (blobRef.current) {
        blobRef.current.classList.add("is-pressed");
      }
      spawnClickMomentum(e.clientX, e.clientY);
    }

    function onPointerUp() {
      if (blobRef.current) {
        blobRef.current.classList.remove("is-pressed");
      }
    }

    function onMouseLeave() {
      visible = false;
      if (blobRef.current) blobRef.current.style.opacity = "0";
      if (dotRef.current) dotRef.current.style.opacity = "0";
    }

    function spawnClickMomentum(x, y) {
      const layer = layerRef.current;
      if (!layer) return;

      const ring = document.createElement("div");
      ring.className = "click-shockwave";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      layer.appendChild(ring);
      setTimeout(() => ring.remove(), 620);

      const sparkCount = 6;
      for (let i = 0; i < sparkCount; i++) {
        const spark = document.createElement("div");
        spark.className = "click-spark";
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.4 - 0.2);
        const dist = 24 + Math.random() * 22;
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        spark.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
        spark.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
        layer.appendChild(spark);
        setTimeout(() => spark.remove(), 580);
      }
    }

    function tick() {
      const dx = mouseX - blobX;
      const dy = mouseY - blobY;
      blobX += dx * 0.18;
      blobY += dy * 0.18;

      if (blobRef.current && visible) {
        const speed = Math.hypot(dx, dy);
        const stretch = Math.min(speed * 0.016, 0.42);
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const scaleX = 1 + stretch;
        const scaleY = 1 - stretch * 0.48;
        blobRef.current.style.transform =
          `translate3d(${blobX}px, ${blobY}px, 0) rotate(${angleDeg}deg) scale(${scaleX}, ${scaleY})`;
      }
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={layerRef} className="liquid-cursor-layer" aria-hidden="true">
      <div ref={blobRef} className="liquid-cursor-blob" style={{ opacity: 0 }} />
      <div ref={dotRef} className="liquid-cursor-dot" style={{ opacity: 0 }} />
    </div>
  );
}
