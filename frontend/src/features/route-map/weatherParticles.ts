import type { HeatmapMetric } from "@/types/trip";

export type ValueTuple = [number, number, number, number, number?, number?];

export interface Particle {
  anchorIdx: number;
  offsetX: number;
  offsetY: number;
  life: number;
  maxLife: number;
  speedMul: number;
}

export function getIntensityAndColor(
  valueTuple: ValueTuple,
  metric: HeatmapMetric
): { intensity: number; rgb: [number, number, number] } {
  const [wind, rain, snow, riskScore] = valueTuple;

  if (metric === "wind") {
    const norm = Math.min(1, wind / 55);
    if (wind >= 45) return { intensity: 0.72, rgb: [239, 68, 68] };
    if (wind >= 35) return { intensity: 0.58, rgb: [249, 115, 22] };
    if (wind >= 25) return { intensity: 0.44, rgb: [245, 158, 11] };
    return { intensity: Math.max(0.16, norm * 0.38), rgb: [56, 189, 248] };
  }

  if (metric === "rain") {
    if (rain <= 0.01) return { intensity: 0.04, rgb: [16, 185, 129] };
    if (rain > 0.5) return { intensity: 0.72, rgb: [239, 68, 68] };
    if (rain > 0.25) return { intensity: 0.58, rgb: [249, 115, 22] };
    if (rain >= 0.1) return { intensity: 0.44, rgb: [59, 130, 246] };
    return { intensity: 0.24, rgb: [56, 189, 248] };
  }

  if (metric === "snow") {
    const snowDepth = valueTuple[5] ?? 0;
    if (snow <= 0.005 && snowDepth <= 0.1) return { intensity: 0.04, rgb: [148, 163, 184] };
    if (snow > 2.0) return { intensity: 0.8, rgb: [217, 70, 239] };
    if (snow > 1.0) return { intensity: 0.65, rgb: [168, 85, 247] };
    if (snow >= 0.5) return { intensity: 0.5, rgb: [99, 102, 241] };
    if (snow > 0.005) return { intensity: 0.36, rgb: [125, 211, 252] };
    return { intensity: 0.24, rgb: [186, 230, 253] };
  }

  switch (riskScore) {
    case 4:
      return { intensity: 0.78, rgb: [217, 70, 239] };
    case 3:
      return { intensity: 0.68, rgb: [239, 68, 68] };
    case 2:
      return { intensity: 0.54, rgb: [249, 115, 22] };
    case 1:
      return { intensity: 0.4, rgb: [245, 158, 11] };
    default:
      return { intensity: 0.18, rgb: [16, 185, 129] };
  }
}

export function drawWeatherParticle(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  anchorX: number,
  anchorY: number,
  val: ValueTuple,
  metric: HeatmapMetric,
  spread: number
) {
  const [windMph, rainIn, snowIn, , windDirDeg = 240, snowDepthIn = 0] = val;

  p.life += 1;
  if (p.life >= p.maxLife || Math.hypot(p.offsetX, p.offsetY) > spread) {
    p.offsetX = (Math.random() - 0.5) * spread * 1.4;
    p.offsetY = (Math.random() - 0.5) * spread * 1.4;
    p.life = 0;
  }

  const alpha = Math.sin((p.life / p.maxLife) * Math.PI);
  const px = anchorX + p.offsetX;
  const py = anchorY + p.offsetY;

  if (
    (metric === "snow" && (snowIn > 0.002 || snowDepthIn > 0.1)) ||
    (metric === "risk" && snowIn > 0.005)
  ) {
    p.offsetX += Math.sin(p.life * 0.14) * 0.45;
    p.offsetY += (0.55 + Math.min(1.8, Math.max(0.25, snowIn))) * p.speedMul;
    ctx.fillStyle = `rgba(224, 231, 255, ${0.88 * alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if ((metric === "rain" || metric === "risk") && rainIn > 0.02) {
    const dropSpeed = (2.2 + Math.min(3.0, rainIn * 4)) * p.speedMul;
    p.offsetX += 0.45 * dropSpeed;
    p.offsetY += dropSpeed;
    ctx.strokeStyle = `rgba(96, 165, 250, ${0.8 * alpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 3, py + 8);
    ctx.stroke();
    return;
  }

  if (metric === "wind" || metric === "risk") {
    const travelRad = ((windDirDeg + 180 - 90) * Math.PI) / 180;
    const speed = Math.max(0.7, Math.min(3.6, windMph / 12)) * p.speedMul;
    p.offsetX += Math.cos(travelRad) * speed;
    p.offsetY += Math.sin(travelRad) * speed;

    const len = Math.max(8, Math.min(22, windMph * 0.45));
    ctx.strokeStyle =
      windMph >= 45
        ? `rgba(239, 68, 68, ${0.85 * alpha})`
        : windMph >= 35
          ? `rgba(249, 115, 22, ${0.85 * alpha})`
          : windMph >= 25
            ? `rgba(245, 158, 11, ${0.8 * alpha})`
            : `rgba(56, 189, 248, ${0.72 * alpha})`;
    ctx.lineWidth = windMph >= 35 ? 2 : 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.cos(travelRad) * len, py - Math.sin(travelRad) * len);
    ctx.stroke();
  }
}
