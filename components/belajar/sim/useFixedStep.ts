/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useEffect, useReducer, useRef } from "react";

// Loop rAF dengan langkah waktu tetap (deterministik). tick(dt) mengubah state di ref;
// return false menghentikan loop. Mengembalikan fungsi untuk menggambar ulang.
export function useFixedStep(active: boolean, step: number, tick: (dt: number) => boolean | void) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const fn = useRef(tick);
  fn.current = tick;
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = 0, acc = 0;
    const loop = (now: number) => {
      if (last) acc += Math.min((now - last) / 1000, 0.1);
      last = now;
      while (acc >= step) {
        acc -= step;
        if (fn.current(step) === false) return redraw();
      }
      redraw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, step]);
  return redraw as () => void;
}
