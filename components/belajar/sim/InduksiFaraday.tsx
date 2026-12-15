/* eslint-disable react-hooks/refs -- state animasi disimpan di ref lalu digambar ulang tiap frame */
import { useRef, useState, type PointerEvent } from "react";
import Frame, { G, Glow, INK, simChip, simGhost } from "./Frame";
import { Readout, Slider, Status } from "./FisikaKit";
import { useFixedStep } from "./useFixedStep";
import { num } from "../../../lib/sim/angka";
import { X_MAKS, arahFluks, fluksMagnet, fluksPutar, fmtV, ggl, jarum, kejar } from "../../../lib/sim/induksi";

const DT = 1 / 60, BUF = 360, CX = 120, PXM = 90 / X_MAKS;
type Sim = { x: number; th: number; t: number; prev: number; phi: number; dphi: number; eps: number; buf: number[]; mode: string };

export default function InduksiFaraday({ title }: { title: string }) {
  const [mode, setMode] = useState<"magnet" | "putar">("magnet");
  const [N, setN] = useState(100);
  const [S, setS] = useState(2);
  const [target, setTarget] = useState(-0.15);
  const [ayun, setAyun] = useState(false);
  const [hz, setHz] = useState(1);
  const sim = useRef<Sim>({ x: -0.15, th: 0, t: 0, prev: fluksMagnet(-0.15, 2), phi: fluksMagnet(-0.15, 2), dphi: 0, eps: 0, buf: [], mode: "magnet" });
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef(false);

  useFixedStep(true, DT, () => {
    const s = sim.current;
    if (mode === "magnet") s.x = kejar(s.x, ayun ? 0.8 * X_MAKS * Math.sin(Math.PI * s.t) : target, DT);
    else s.th += 2 * Math.PI * hz * DT;
    s.t += DT;
    s.phi = mode === "magnet" ? fluksMagnet(s.x, S) : fluksPutar(s.th, S);
    if (s.mode !== mode) { s.mode = mode; s.prev = s.phi; }
    s.dphi = (s.phi - s.prev) / DT;
    s.eps = ggl(N, s.phi - s.prev, DT);
    s.prev = s.phi;
    s.buf.push(s.eps);
    if (s.buf.length > BUF) s.buf.shift();
  });

  const s = sim.current;
  const arah = arahFluks(s.eps);
  const lamp = Math.min(1, Math.abs(s.eps) / 3);
  const a = (jarum(s.eps) * 55 * Math.PI) / 180;
  const ymax = Math.max(0.05, ...s.buf.map(Math.abs)) * 1.15;
  const grafik = s.buf.map((e, i) => `${i},${(55 - (e / ymax) * 48).toFixed(1)}`).join(" ");
  const loops = Math.max(4, Math.min(14, Math.round(N / 40) + 3));
  const mx = CX + s.x * PXM;

  const geser = (e: PointerEvent<SVGGElement>) => {
    if (!drag.current || !svg.current) return;
    const r = svg.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width * 360 - CX) / PXM;
    setAyun(false);
    setTarget(Math.max(-X_MAKS, Math.min(X_MAKS, x)));
  };

  const pesan = arah === "diam"
    ? `${mode === "magnet" ? "Magnet diam" : "Kumparan diam"}: fluks tidak berubah (ΔΦ = 0), jadi ε = 0 dan arus nol.`
    : arah === "naik"
      ? "Fluks naik: ε negatif, arus mengalir melawan penambahan fluks (hukum Lenz)."
      : "Fluks turun: ε positif, arah arus berbalik karena induksi melawan penurunan fluks.";

  return (
    <Frame title={title} hint="Geser magnet keluar-masuk kumparan: jarum galvanometer hanya bergerak saat fluks berubah.">
      <div className="sim-stage p-3 sm:p-4">
        <svg ref={svg} viewBox="0 0 360 160" role="img" aria-label={`Kumparan ${N} lilitan, GGL ${fmtV(s.eps)}`} className="h-auto w-full">
          <Glow id="indglow" />
          {mode === "magnet" ? (
            <>
              {Array.from({ length: loops }, (_, i) => <ellipse key={i} cx={CX - 22 + (i * 44) / (loops - 1)} cy="75" rx="7" ry="34" fill="none" stroke="#d6a85a" strokeWidth="2.5" />)}
              <g onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); geser(e); }} onPointerMove={geser} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} style={{ touchAction: "none", cursor: "grab" }}>
                <rect x={mx - 36} y="60" width="36" height="30" fill="#7fc4ff" stroke={INK} strokeWidth="1.5" />
                <rect x={mx} y="60" width="36" height="30" fill="#ff6b4a" stroke={INK} strokeWidth="1.5" />
                <text x={mx - 18} y="80" fontSize="14" fontWeight="800" textAnchor="middle" fill={INK}>S</text>
                <text x={mx + 18} y="80" fontSize="14" fontWeight="800" textAnchor="middle" fill={INK}>U</text>
                <rect x={mx - 42} y="48" width="84" height="54" fill="transparent" />
              </g>
            </>
          ) : (
            <>
              {[45, 75, 105].map((y) => <path key={y} d={`M20 ${y}H${CX - 10}M${CX + 10} ${y}H215l-7-4m7 4l-7 4`} stroke="#7fc4ff" strokeWidth="1.5" fill="none" opacity="0.6" strokeLinecap="round" />)}
              <ellipse cx={CX} cy="75" rx={4 + 30 * Math.abs(Math.cos(s.th))} ry="38" fill="#d6a85a" fillOpacity="0.15" stroke="#d6a85a" strokeWidth="3" />
              <path d={`M${CX} 30V120`} stroke="#8a9171" strokeWidth="1.5" strokeDasharray="3 3" />
            </>
          )}
          <path d="M96 100V150H310V108M144 100V130H270V108" fill="none" stroke="#3b4326" strokeWidth="3" strokeLinejoin="round" />
          {/* lampu */}
          <circle cx="200" cy="150" r="11" fill="#12140d" />
          <circle cx="200" cy="150" r="10" fill="#ffe27a" opacity={0.06 + 0.94 * lamp} filter={lamp > 0.1 ? "url(#indglow)" : undefined} />
          <circle cx="200" cy="150" r="10" fill="none" stroke="#e8efd6" strokeWidth="2.5" />
          {arah !== "diam" && <text x="200" y="130" fontSize="11" fontWeight="700" textAnchor="middle" fill={G}>arus {s.eps > 0 ? "→" : "←"}</text>}
          {/* galvanometer */}
          <rect x="244" y="26" width="92" height="82" rx="10" fill="#1d2213" stroke="#3b4326" strokeWidth="2" />
          <path d="M262 62A34 34 0 0 1 318 62" fill="none" stroke="#8a9171" strokeWidth="1.5" />
          <text x="290" y="46" fontSize="9" textAnchor="middle" fill="#8a9171">0</text>
          <text x="258" y="58" fontSize="9" fill="#8a9171">−</text>
          <text x="326" y="58" fontSize="9" textAnchor="end" fill="#8a9171">+</text>
          <path d={`M290 92L${(290 + 50 * Math.sin(a)).toFixed(1)} ${(92 - 50 * Math.cos(a)).toFixed(1)}`} stroke="#ff9d4a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="290" cy="92" r="4" fill="#e8efd6" />
          <text x="8" y="154" fontSize="10" fill="#8a9171">{mode === "magnet" ? "tarik magnet" : "kumparan berputar"}</text>
        </svg>

        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Readout label="Fluks (Φ)" value={`${num(s.phi * 1e3, 2)} mWb`} />
          <Readout label="ΔΦ/Δt" value={`${num(s.dphi * 1e3, 1)} mWb/s`} />
          <Readout label="GGL (ε)" value={fmtV(s.eps)} hot={arah !== "diam" && s.eps > 0} />
        </div>
        <svg viewBox="0 0 360 110" role="img" aria-label="Grafik GGL terhadap waktu, 6 detik terakhir" className="mt-2 h-auto w-full">
          <rect x="0" y="0" width="360" height="110" rx="8" fill="#1d2213" />
          <path d="M0 55H360" stroke="#3b4326" strokeWidth="1" />
          <polyline points={grafik} fill="none" stroke={G} strokeWidth="2" strokeLinejoin="round" transform="translate(0 0)" />
          <text x="6" y="12" fontSize="9" fill="#8a9171">+{fmtV(ymax).replace("−", "")}</text>
          <text x="6" y="106" fontSize="9" fill="#8a9171">−{fmtV(ymax).replace("−", "")}</text>
          <text x="354" y="104" fontSize="9" textAnchor="end" fill="#8a9171">ε terhadap t (6 s)</text>
        </svg>
        <Status>{pesan}</Status>
        <p className="mt-2 text-xs text-zinc-400">Hukum Lenz: arah arus induksi selalu melawan perubahan fluks yang menyebabkannya, itu sebabnya tandanya berbalik saat magnet keluar.</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="group" aria-label="Mode">
        <button type="button" aria-pressed={mode === "magnet"} onClick={() => setMode("magnet")} className={simChip}>Gerak magnet</button>
        <button type="button" aria-pressed={mode === "putar"} onClick={() => setMode("putar")} className={simChip}>Kumparan diputar</button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {mode === "magnet"
          ? <Slider label="Posisi magnet" text={`${num(s.x * 100, 0)} cm`} value={ayun ? s.x : target} min={-X_MAKS} max={X_MAKS} step={0.005} onChange={(v) => { setAyun(false); setTarget(v); }} />
          : <Slider label="Putaran kumparan" text={`${num(hz, 1)} putaran/s`} value={hz} min={0} max={3} step={0.1} onChange={setHz} />}
        <Slider label="Jumlah lilitan (N)" text={`${N}`} value={N} min={10} max={500} step={10} onChange={setN} />
        <Slider label={mode === "magnet" ? "Kekuatan magnet" : "Kuat medan"} text={`${num(S, 1)}×`} value={S} min={1} max={5} step={0.5} onChange={setS} />
        {mode === "magnet" && <button type="button" aria-pressed={ayun} onClick={() => setAyun(!ayun)} className={`${simGhost} aria-pressed:bg-matcha-300 aria-pressed:text-noir self-end`}>Ayun otomatis</button>}
      </div>
      <p className="mt-3 text-sm text-zinc-400">ε = −N · ΔΦ/Δt = −{N} × ({num(s.dphi * 1e3, 1)} mWb/s) = <strong className="text-current">{fmtV(s.eps)}</strong></p>
    </Frame>
  );
}
