import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export default function RouteTransitionOverlay() {
  const { pathname } = useLocation();
  const mounted = useRef(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    setActive(true);
    const t = setTimeout(() => setActive(false), 260);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[1000] h-[2px] overflow-hidden bg-transparent"
      aria-hidden="true"
    >
      <div className="h-full w-full origin-left animate-[routeBar_260ms_ease-out_forwards] bg-gradient-to-r from-emerald-400 via-cyan-400 to-purple-500" />
      <style>{`
        @keyframes routeBar {
          0% { transform: scaleX(0); opacity: 1; }
          80% { transform: scaleX(0.92); opacity: 1; }
          100% { transform: scaleX(1); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
