"use client";

import { useEffect } from "react";

const STARS = ["✦", "✧", "✩", "★", "✫", "✬"];
const COLORS = ["#39c5bb", "#f472b6", "#7dd3fc", "#a78bfa", "#34d399"];

export function CursorStars() {
  useEffect(() => {
    let lastTime = 0;

    function createStar(x: number, y: number) {
      const el = document.createElement("span");
      el.className = "cursor-star";
      el.textContent = STARS[Math.floor(Math.random() * STARS.length)];
      const size = 10 + Math.random() * 10;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const offsetX = (Math.random() - 0.5) * 16;
      const offsetY = (Math.random() - 0.5) * 16;

      el.style.left = `${x + offsetX}px`;
      el.style.top  = `${y + offsetY}px`;
      el.style.fontSize = `${size}px`;
      el.style.color = color;
      el.style.opacity = "1";

      document.body.appendChild(el);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.style.opacity = "0";
          el.style.transform = `translate(-50%, calc(-50% - ${20 + Math.random() * 24}px))`;
          el.style.fontSize = `${size * 0.5}px`;
        });
      });

      setTimeout(() => el.remove(), 750);
    }

    function onMouseMove(e: MouseEvent) {
      const now = Date.now();
      if (now - lastTime < 90) return;
      lastTime = now;
      createStar(e.clientX, e.clientY);
    }

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  return null;
}
