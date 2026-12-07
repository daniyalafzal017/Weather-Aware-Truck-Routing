import L from "leaflet";
import {
  drawWeatherParticle,
  getIntensityAndColor,
  type Particle,
} from "./weatherParticles";
import type { HeatmapData, HeatmapMetric } from "@/types/trip";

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

    if (pointsChanged) this.initParticles();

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

    map.getPane("overlayPane")?.appendChild(canvas);
    map.on("moveend zoomend resize", this.reset, this);
    this.reset();
    if (this.visible && this.heatmap?.points.length) this.startLoop();
    return this;
  }

  onRemove(map: L.Map): this {
    this.stopLoop();
    map.off("moveend zoomend resize", this.reset, this);
    this.canvas?.parentNode?.removeChild(this.canvas);
    this.canvas = null;
    return this;
  }

  private reset = () => {
    if (!this._map || !this.canvas) return;
    const size = this._map.getSize();
    L.DomUtil.setPosition(this.canvas, this._map.containerPointToLayerPoint([0, 0]));
    this.canvas.width = size.x;
    this.canvas.height = size.y;
    this.redraw();
  };

  redraw() {
    if (!this._map || !this.canvas) return;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.visible || !this.heatmap?.frames.length) return;

    const frame =
      this.heatmap.frames[Math.min(this.hourIndex, this.heatmap.frames.length - 1)];
    if (!frame) return;

    const zoom = this._map.getZoom();
    const radius = Math.max(24, Math.min(95, 18 * Math.pow(1.22, zoom - 4)));

    const projected = this.heatmap.points.map(([lat, lon], idx) => {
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

    const spread = Math.max(36, radius * 0.95);
    for (const p of this.particles) {
      const anchor = projected[p.anchorIdx];
      const val = frame.values[p.anchorIdx];
      if (anchor && val) {
        drawWeatherParticle(ctx, p, anchor.x, anchor.y, val, this.metric, spread);
      }
    }
  }
}
