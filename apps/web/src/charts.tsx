import { useEffect, useRef } from "react";
import { init, use, type EChartsCoreOption } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  AriaComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
use([
  BarChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  AriaComponent,
  SVGRenderer,
]);
export function Chart({
  title,
  labels,
  series,
  unit = "unidades",
  stack = false,
}: {
  title: string;
  labels: string[];
  series: { name: string; data: number[]; type?: "line" | "bar" }[];
  unit?: string;
  stack?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = init(ref.current, undefined, { renderer: "svg" });
    const option: EChartsCoreOption = {
      animation: false,
      color: ["#9b6c33", "#4c7960", "#b8594f", "#7c87a3"],
      aria: { enabled: true },
      tooltip: { trigger: "axis" },
      legend: { bottom: 0 },
      grid: { top: 22, left: 65, right: 20, bottom: 80 },
      xAxis: { type: "category", data: labels, axisLabel: { rotate: labels.length > 6 ? 30 : 0 } },
      yAxis: { type: "value", name: unit },
      series: series.map((s) => ({
        ...s,
        type: s.type ?? "bar",
        ...(stack ? { stack: "carga" } : {}),
      })),
    };
    chart.setOption(option);
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [labels, series, unit, stack]);
  return (
    <figure className="chart-panel">
      <figcaption>{title}</figcaption>
      <div
        ref={ref}
        className="chart"
        role="img"
        aria-label={title + ". Los valores están disponibles en las tablas de datos."}
      />
    </figure>
  );
}
