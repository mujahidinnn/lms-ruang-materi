import { useEffect, useState, type ComponentType } from "react";
import { sims } from "./sim";

// One simulation on its own page (/simulasi/<nama>).
export default function SimLoader({ name, title }: { name: string; title: string }) {
  const [Sim, setSim] = useState<ComponentType<{ title: string }> | null>(null);
  useEffect(() => {
    sims[name]?.().then((m) => setSim(() => m.default));
  }, [name]);
  return Sim ? <Sim title={title} /> : <div className="h-96 animate-pulse rounded-2xl bg-zinc-900" aria-hidden />;
}
