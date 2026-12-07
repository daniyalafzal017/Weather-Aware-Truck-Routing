import L from "leaflet";
import type { HeatmapData, HeatmapMetric } from "@/types/trip";

function getIntensityAndColor(
  valueTuple: [number, number, number, number],
  metric: HeatmapMetric
): { intensity: number; rgb: [number, number, number] } {
  const [wind, rain, snow, riskScore] = valueTuple;

  if (metric === "wind") {
    // 0..60 mph
    const norm = Math.min(1, wind / 55);
    if (wind >= 45) return { intensity: 0.75, rgb: [239, 68, 68] };
    if (wind >= 35) return { intensity: 0.6, rgb: [249, 115, 22] };
    if (wind >= 25) return { intensity: 0.45, rgb: [245, 158, 11] };
    return { intensity: Math.max(0.15, norm * 0.4), rgb: [56, 189, 248] };
  }

  if (metric === "rain") {
    if (rain <= 0.01) return { intensity: 0.05, rgb: [16, 185, 129] };
    if (rain > 0.5) return { intensity: 0.75, rgb: [239, 68, 68] };
    if (rain > 0.25) return { intensity: 0.6, rgb: [249, 115, 22] };
    if (rain >= 0.1) return { intensity: 0.45, rgb: [59, 130, 246] };
    return { intensity: 0.25, rgb: [56, 189, 248] };
  }

  if (metric === "snow") {
    if (snow <= 0.02) return { intensity: 0.04, rgb: [148, 163, 184] };
    if (snow > 2.0) return { intensity: 0.8, rgb: [217, 70, 239] };
    if (snow > 1.0) return { intensity: 0.65, rgb: [168, 85, 247] };
    if (snow >= 0.5) return { intensity: 0.5, rgb: [99, 102, 241] };
    return { intensity: 0.28, rgb: [125, 211, 252] };
  }

  // Default: overall risk score (0..4)
  switch (riskScore) {
    case 4:
      return { intensity: 0.82, rgb: [217, 70, 239] }; // No Travel
    case 3:
      return { intensity: 0.72, rgb: [239, 68, 68] }; // Severe
    case 2:
      return { intensity: 0.58, rgb: [249, 115, 22] }; // High
    case 1:
      return { intensity: 0.42, rgb: [245, 158, 11] }; // Moderate
    default:
      return { intensity: 0.2, rgb: [16, 185, 129] }; // Low
  }
}

export class CorridorHeatmapLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null;
  private heatmap: HeatmapData | null = null;
  private hourIndex = 0;
  private metric: HeatmapMetric = "risk";
  private visible = true;

  setData(heatmap: HeatmapData | null, hourIndex: number, metric: HeatmapMetric, visible: boolean) {
    this.heatmap = heatmap;
    this.hourIndex = hourIndex;
    this.metric = metric;
    this.visible = visible;
    this.redraw();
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
    return this;
  }

  onRemove(map: L.Map): this {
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
    // Scale radius smoothly with zoom so corridor blobs blend naturally
    const radius = Math.max(24, Math.min(95, 18 * Math.pow(1.22, zoom - 4)));

    this.heatmap.points.forEach(([lat, lon], idx) => {
      const val = frame.values[idx];
      if (!val) return;
      const pt = this._map.latLngToContainerPoint([lat, lon]);
      if (
        pt.x < -radius ||
        pt.y < -radius ||
        pt.x > this.canvas!.width + radius ||
        pt.y > this.canvas!.height + radius
      ) {
        return;
      }

      const { intensity, rgb } = getIntensityAndColor(val, this.metric);
      const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
      grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${intensity})`);
      grad.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${intensity * 0.42})`);
      grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
