"use client";
/**
 * Moteur de sons de nature, entièrement synthétisés avec la Web Audio API.
 * Aucun fichier audio : pas de droits d'auteur, rien à télécharger, fonctionne hors ligne.
 * Le provider est monté dans le layout pour que les sons continuent pendant la navigation.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type SoundId = "pluie" | "mer" | "vent" | "oiseaux" | "riviere" | "feu";

export const SOUNDS: { id: SoundId; label: string; emoji: string }[] = [
  { id: "pluie", label: "Pluie", emoji: "🌧️" },
  { id: "mer", label: "Mer", emoji: "🌊" },
  { id: "vent", label: "Vent", emoji: "🍃" },
  { id: "oiseaux", label: "Oiseaux", emoji: "🐦" },
  { id: "riviere", label: "Rivière", emoji: "💧" },
  { id: "feu", label: "Feu de bois", emoji: "🔥" },
];

type Voice = { gain: GainNode; stop: () => void };

type Ctx = {
  active: Partial<Record<SoundId, number>>; // id -> volume 0..1
  toggle: (id: SoundId) => void;
  setVolume: (id: SoundId, v: number) => void;
  stopAll: () => void;
  timerEnd: number | null;
  setTimer: (minutes: number | null) => void;
};

const SoundCtx = createContext<Ctx | null>(null);

export function useSounds() {
  const c = useContext(SoundCtx);
  if (!c) throw new Error("useSounds doit être utilisé dans SoundProvider");
  return c;
}

/* ---------- générateurs de bruit ---------- */
function noiseBuffer(ctx: AudioContext, kind: "white" | "pink" | "brown", seconds = 6) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w * 0.5;
      else if (kind === "pink") {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
  }
  return buf;
}

function loopSource(ctx: AudioContext, buf: AudioBuffer) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = Math.random() * 2;
  s.start(0, Math.random() * buf.duration);
  return s;
}

function lfo(ctx: AudioContext, freq: number, depth: number, target: AudioParam) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = freq;
  g.gain.value = depth;
  o.connect(g).connect(target);
  o.start();
  return o;
}

function filter(ctx: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/* ---------- recettes de sons ---------- */
type Bufs = { white: AudioBuffer; pink: AudioBuffer; brown: AudioBuffer };

function build(id: SoundId, ctx: AudioContext, out: GainNode, bufs: Bufs): () => void {
  const nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  const add = <T extends AudioScheduledSourceNode>(n: T) => (nodes.push(n), n);

  if (id === "pluie") {
    const src = add(loopSource(ctx, bufs.pink));
    const hp = filter(ctx, "highpass", 500);
    const lp = filter(ctx, "lowpass", 7000);
    const g = ctx.createGain();
    g.gain.value = 0.55;
    src.connect(hp).connect(lp).connect(g).connect(out);
    add(lfo(ctx, 0.13, 0.08, g.gain));
    // gouttes individuelles
    timers.push(
      window.setInterval(() => {
        if (Math.random() > 0.55) return;
        const t = ctx.currentTime + Math.random() * 0.05;
        const s = ctx.createBufferSource();
        s.buffer = bufs.white;
        const bp = filter(ctx, "bandpass", 1800 + Math.random() * 4500, 4);
        const e = ctx.createGain();
        const peak = 0.15 + Math.random() * 0.35;
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(peak, t + 0.002);
        e.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.04);
        s.connect(bp).connect(e).connect(out);
        s.start(t, Math.random() * 4, 0.1);
      }, 35)
    );
  }

  if (id === "mer") {
    const src = add(loopSource(ctx, bufs.brown));
    const src2 = add(loopSource(ctx, bufs.pink));
    const lp = filter(ctx, "lowpass", 900);
    const lp2 = filter(ctx, "bandpass", 1500, 0.5);
    const g = ctx.createGain();
    g.gain.value = 0.45;
    const g2 = ctx.createGain();
    g2.gain.value = 0.08;
    src.connect(lp).connect(g).connect(out);
    src2.connect(lp2).connect(g2).connect(out);
    // houle : vagues lentes et irrégulières
    add(lfo(ctx, 0.075, 0.38, g.gain));
    add(lfo(ctx, 0.11, 0.12, g.gain));
    add(lfo(ctx, 0.075, 0.07, g2.gain));
    add(lfo(ctx, 0.075, 450, lp.frequency));
  }

  if (id === "vent") {
    const src = add(loopSource(ctx, bufs.brown));
    const bp = filter(ctx, "bandpass", 500, 1.2);
    const g = ctx.createGain();
    g.gain.value = 0.7;
    src.connect(bp).connect(g).connect(out);
    add(lfo(ctx, 0.05, 250, bp.frequency));
    add(lfo(ctx, 0.17, 120, bp.frequency));
    add(lfo(ctx, 0.09, 0.35, g.gain));
  }

  if (id === "riviere") {
    const src = add(loopSource(ctx, bufs.white));
    const hp = filter(ctx, "highpass", 300);
    const lp = filter(ctx, "lowpass", 2600);
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(hp).connect(lp).connect(g).connect(out);
    add(lfo(ctx, 3.1, 0.04, g.gain));
    add(lfo(ctx, 0.4, 300, lp.frequency));
    // bulles
    timers.push(
      window.setInterval(() => {
        if (Math.random() > 0.35) return;
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const e = ctx.createGain();
        const f = 400 + Math.random() * 900;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.05);
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(0.05, t + 0.005);
        e.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
        o.connect(e).connect(out);
        o.start(t);
        o.stop(t + 0.08);
      }, 90)
    );
  }

  if (id === "feu") {
    const src = add(loopSource(ctx, bufs.brown));
    const lp = filter(ctx, "lowpass", 400);
    const g = ctx.createGain();
    g.gain.value = 0.5;
    src.connect(lp).connect(g).connect(out);
    add(lfo(ctx, 0.3, 0.12, g.gain));
    // crépitements
    timers.push(
      window.setInterval(() => {
        const n = Math.random() < 0.25 ? 1 + Math.floor(Math.random() * 3) : 0;
        for (let i = 0; i < n; i++) {
          const t = ctx.currentTime + Math.random() * 0.08;
          const s = ctx.createBufferSource();
          s.buffer = bufs.white;
          const hp = filter(ctx, "highpass", 1500 + Math.random() * 3000);
          const e = ctx.createGain();
          e.gain.setValueAtTime(0.2 + Math.random() * 0.5, t);
          e.gain.exponentialRampToValueAtTime(0.001, t + 0.008 + Math.random() * 0.02);
          s.connect(hp).connect(e).connect(out);
          s.start(t, Math.random() * 4, 0.05);
        }
      }, 70)
    );
  }

  if (id === "oiseaux") {
    const chirp = (t: number, f0: number, f1: number, dur: number, vol: number) => {
      const o = ctx.createOscillator();
      const e = ctx.createGain();
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.6 - 0.8;
      o.type = "sine";
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(vol, t + 0.012);
      e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(e).connect(pan).connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    const phrase = () => {
      let t = ctx.currentTime + 0.05;
      const base = 2200 + Math.random() * 2600;
      const style = Math.floor(Math.random() * 3);
      const count = 2 + Math.floor(Math.random() * 6);
      const vol = 0.04 + Math.random() * 0.08;
      for (let i = 0; i < count; i++) {
        if (style === 0) chirp(t, base, base * 1.5, 0.07, vol);
        else if (style === 1) chirp(t, base * 1.3, base * 0.8, 0.12, vol);
        else chirp(t, base, base * (0.9 + Math.random() * 0.5), 0.05, vol);
        t += 0.08 + Math.random() * 0.1;
      }
    };
    phrase();
    let id2 = 0;
    const loop = () => {
      phrase();
      id2 = window.setTimeout(loop, 900 + Math.random() * 3500);
      timers[0] = id2;
    };
    id2 = window.setTimeout(loop, 1200);
    timers.push(id2);
    // léger fond de feuillage
    const src = add(loopSource(ctx, bufs.pink));
    const bp = filter(ctx, "bandpass", 3000, 0.4);
    const g = ctx.createGain();
    g.gain.value = 0.03;
    src.connect(bp).connect(g).connect(out);
  }

  return () => {
    timers.forEach((t) => {
      clearInterval(t);
      clearTimeout(t);
    });
    nodes.forEach((n) => {
      try {
        n.stop();
      } catch {}
    });
  };
}

/* ---------- provider ---------- */
export function SoundProvider({ children }: { children: React.ReactNode }) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const bufsRef = useRef<Bufs | null>(null);
  const voices = useRef<Partial<Record<SoundId, Voice>>>({});
  const [active, setActive] = useState<Partial<Record<SoundId, number>>>({});
  const [timerEnd, setTimerEnd] = useState<number | null>(null);

  const ensure = useCallback(() => {
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
      bufsRef.current = {
        white: noiseBuffer(ctx, "white"),
        pink: noiseBuffer(ctx, "pink"),
        brown: noiseBuffer(ctx, "brown"),
      };
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const stopVoice = useCallback((id: SoundId) => {
    const v = voices.current[id];
    const ctx = ctxRef.current;
    if (!v || !ctx) return;
    v.gain.gain.cancelScheduledValues(ctx.currentTime);
    v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => {
      v.stop();
      v.gain.disconnect();
    }, 2000);
    delete voices.current[id];
  }, []);

  const toggle = useCallback(
    (id: SoundId) => {
      if (voices.current[id]) {
        stopVoice(id);
        setActive((a) => {
          const n = { ...a };
          delete n[id];
          return n;
        });
        return;
      }
      const ctx = ensure();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(masterRef.current!);
      const vol = 0.7;
      gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.6);
      const stop = build(id, ctx, gain, bufsRef.current!);
      voices.current[id] = { gain, stop };
      setActive((a) => ({ ...a, [id]: vol }));
    },
    [ensure, stopVoice]
  );

  const setVolume = useCallback((id: SoundId, v: number) => {
    const voice = voices.current[id];
    const ctx = ctxRef.current;
    if (voice && ctx) voice.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
    setActive((a) => (id in a ? { ...a, [id]: v } : a));
  }, []);

  const stopAll = useCallback(() => {
    (Object.keys(voices.current) as SoundId[]).forEach(stopVoice);
    setActive({});
    setTimerEnd(null);
  }, [stopVoice]);

  const setTimer = useCallback((minutes: number | null) => {
    setTimerEnd(minutes ? Date.now() + minutes * 60_000 : null);
  }, []);

  useEffect(() => {
    if (!timerEnd) return;
    const ms = timerEnd - Date.now();
    const t = window.setTimeout(stopAll, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [timerEnd, stopAll]);

  useEffect(() => () => {
    (Object.keys(voices.current) as SoundId[]).forEach((id) => voices.current[id]?.stop());
    ctxRef.current?.close();
  }, []);

  return (
    <SoundCtx.Provider value={{ active, toggle, setVolume, stopAll, timerEnd, setTimer }}>{children}</SoundCtx.Provider>
  );
}
