import L from "leaflet";
import type { HeatmapData, HeatmapMetric } from "@/types/trip";

type ValueTuple = [number, number, number, number, number?, number?];

interface Particle {
  anchorIdx: number;
  offsetX: number;
  offsetY: number;
  life: number;
  maxLife: number;
  speedMul: number;
}

function getIntensityAndColor(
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

export class CorridorHeatmapLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null;
  private heatmap: HeatmapData | null = null;
  private hourIndex = 0;
  private metric: HeatmapMetric = "risk";
  private visible = true;
  private rafId: number | null = null;
  private particles: Particle[] = [];

  setData(heatmap: HeatmapData | null, hourIndex: number, metric: HeatmapMetric, visible: boolean) {
    const pointsChanged = this.heatmap !== heatmap;
    this.heatmap = heatmap;
    this.hourIndex = hourIndex;
    this.metric = metric;
    this.visible = visible;

    if (pointsChanged) {
      this.initParticles();
    }

    if (this.visible && this.heatmap?.points.length) {
      this.startLoop();
    } else {
      this.stopLoop();
      this.redraw();
    }
  }

  private initParticles() {
    this.particles = [];
    const count = this.heatmap?.points.length ?? 0;
    if (!count) return;
    // 5 animated particles per corridor point for smooth 60fps wind/rain/snow motion
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 5; k++) {
        this.particles.push({
          anchorIdx: i,
          offsetX: (Math.random() - 0.5) * 90,
          offsetY: (Math.random() - 0.5) * 90,
          life: Math.random() * 60,
          maxLife: 45 + Math.random() * 40,
          speedMul: 0.75 + Math.random() * 0.65,
        });
      }
    }
  }

  private startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.redraw();
      if (this.visible && this.heatmap?.points.length) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  onAdd(map: L.Map): this {
    const canvas = L.DomUtil.create("canvas", "leaflet-heatmap-layer leaflet-zoom-animated");
    canvas.style.pointerEvents = "none";
    canvas.style.position = "absolute";
    canvas.style.top = "0";
    canvas.style.left = "0";
    this.canvas = canvas;

    const pane = map.getPane("overlayPane");
    pane?.appendChild(canvas);

    map.on("moveend zoomend resize", this.reset, this);
    this.reset();
    if (this.visible && this.heatmap?.points.length) {
      this.startLoop();
    }
    return this;
  }

  onRemove(map: L.Map): this {
    this.stopLoop();
    map.off("moveend zoomend resize", this.reset, this);
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.canvas = null;
    return this;
  }

  private reset = () => {
    if (!this._map || !this.canvas) return;
    const size = this._map.getSize();
    const topLeft = this._map.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(this.canvas, topLeft);
    this.canvas.width = size.x;
    this.canvas.height = size.y;
    this.redraw();
  };

  redraw() {
    if (!this._map || !this.canvas) return;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (!this.visible || !this.heatmap || !this.heatmap.frames.length) return;
    const frame =
      this.heatmap.frames[Math.min(this.hourIndex, this.heatmap.frames.length - 1)];
    if (!frame) return;

    const zoom = this._map.getZoom();
    const radius = Math.max(24, Math.min(95, 18 * Math.pow(1.22, zoom - 4)));

    // 1. Project corridor points once per frame & draw soft thermal/risk glow
    const projected: (L.Point | null)[] = this.heatmap.points.map(([lat, lon], idx) => {
      const val = frame.values[idx];
      if (!val) return null;
      const pt = this._map!.latLngToContainerPoint([lat, lon]);
      if (
        pt.x < -radius ||
        pt.y < -radius ||
        pt.x > this.canvas!.width + radius ||
        pt.y > this.canvas!.height + radius
      ) {
        return null;
      }

      const { intensity, rgb } = getIntensityAndColor(val, this.metric);
      const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
      grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${intensity * 0.72})`);
      grad.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${intensity * 0.3})`);
      grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fill();

      return pt;
    });

    // 2. Animate graphical Wind streamlines, Rain streaks, and Snowflakes along the corridor
    const spread = Math.max(36, radius * 0.95);
    for (const p of this.particles) {
      const anchor = projected[p.anchorIdx];
      const val = frame.values[p.anchorIdx];
      if (!anchor || !val) continue;

      const [windMph, rainIn, snowIn, , windDirDeg = 240, snowDepthIn = 0] = val;

      p.life += 1;
      if (p.life >= p.maxLife || Math.hypot(p.offsetX, p.offsetY) > spread) {
        p.offsetX = (Math.random() - 0.5) * spread * 1.4;
        p.offsetY = (Math.random() - 0.5) * spread * 1.4;
        p.life = 0;
      }

      const alpha = Math.sin((p.life / p.maxLife) * Math.PI);
      const px = anchor.x + p.offsetX;
      const py = anchor.y + p.offsetY;

      // Snow animation (drifting snowflakes when snowing or snowpack exists in Snow view)
      if (
        (this.metric === "snow" && (snowIn > 0.002 || snowDepthIn > 0.1)) ||
        (this.metric === "risk" && snowIn > 0.005)
      ) {
        p.offsetX += Math.sin(p.life * 0.14) * 0.45;
        p.offsetY += (0.55 + Math.min(1.8, Math.max(0.25, snowIn))) * p.speedMul;
        ctx.fillStyle = `rgba(224, 231, 255, ${0.88 * alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // Rain animation (slanted falling raindrops)
      if ((this.metric === "rain" || this.metric === "risk") && rainIn > 0.02) {
        const dropSpeed = (2.2 + Math.min(3.0, rainIn * 4)) * p.speedMul;
        p.offsetX += 0.45 * dropSpeed;
        p.offsetY += dropSpeed;
        ctx.strokeStyle = `rgba(96, 165, 250, ${0.8 * alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 3, py + 8);
        ctx.stroke();
        continue;
      }

      // Wind travel animation (aerodynamic streamlines along wind_direction_10m)
      if (this.metric === "wind" || this.metric === "risk") {
        // Meteorological wind direction is "coming from", so travel vector is +180 deg
        const travelRad = ((windDirDeg + 180 - 90) * Math.PI) / 180;
        const speed = Math.max(0.7, Math.min(3.6, windMph / 12)) * p.speedMul;
        const vx = Math.cos(travelRad) * speed;
        const vy = Math.sin(travelRad) * speed;
        p.offsetX += vx;
        p.offsetY += vy;

        const len = Math.max(8, Math.min(22, windMph * 0.45));
        const strokeColor =
          windMph >= 45
            ? `rgba(239, 68, 68, ${0.85 * alpha})`
            : windMph >= 35
              ? `rgba(249, 115, 22, ${0.85 * alpha})`
              : windMph >= 25
                ? `rgba(245, 158, 11, ${0.8 * alpha})`
                : `rgba(56, 189, 248, ${0.72 * alpha})`;

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = windMph >= 35 ? 2 : 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - Math.cos(travelRad) * len, py - Math.sin(travelRad) * len);
        ctx.stroke();
      }
    }
  }
}
