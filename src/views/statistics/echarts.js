// 统计页共用的 echarts 按需注册：只打包用到的图表与组件
import * as echarts from 'echarts/core';
import { PieChart, BarChart, LineChart, FunnelChart, ScatterChart, MapChart, RadarChart, GaugeChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent, GridComponent, PolarComponent, GeoComponent, VisualMapComponent, RadarComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([
  PieChart, BarChart, LineChart, FunnelChart, ScatterChart, MapChart, RadarChart, GaugeChart,
  TooltipComponent, LegendComponent, GridComponent, PolarComponent, GeoComponent, VisualMapComponent, RadarComponent,
  CanvasRenderer
]);

// 品牌紫色系图表配色：主色优先，辅以柔和辅助色，保持专业与辨识度
export const CHART_COLORS = [
  '#667eea', '#764ba2', '#8e9efc', '#a78bda',
  '#5a6fd6', '#c3aed6', '#9d7bd8', '#67c23a',
  '#e6a23c', '#f56c6c'
];

export default echarts;
