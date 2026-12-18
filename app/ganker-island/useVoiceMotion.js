import { useEffect, useRef, useState } from "react";

export default function useVoiceMotion(active) {
  const session = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  function stop() {
    const job = session.current;
    session.current = null;
    if (!job) return;
    clearInterval(job.timer);
    job.stream?.getTracks().forEach((track) => track.stop());
    if (job.context) void job.context.close().catch(() => {});
  }
  useEffect(() => {
    if (!active) { setEnabled(false); setSpeaking(false); }
    return stop;
  }, [active]);
  async function toggle() {
    if (session.current) { stop(); setEnabled(false); setSpeaking(false); return; }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !navigator.mediaDevices?.getUserMedia) {
      setError("El micrófono requiere un navegador compatible y HTTPS o localhost.");
      return;
    }
    const job = {};
    session.current = job;
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (job !== session.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      job.stream = stream;
      job.context = new Audio();
      if (job.context.state === "suspended") await job.context.resume();
      if (job !== session.current) return;
      const analyser = job.context.createAnalyser();
      analyser.fftSize = 512;
      job.context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let last = 0;
      job.timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, v) => sum + v*v, 0) / samples.length);
        if (rms > .026) last = Date.now();
        setSpeaking(Date.now() - last < 220);
      }, 80);
      setEnabled(true);
    } catch {
      if (job === session.current) { stop(); setEnabled(false); setSpeaking(false); setError("No se pudo activar el micrófono. Revisa el permiso del sitio."); }
    }
  }
  return { enabled, speaking, error, toggle };
}
