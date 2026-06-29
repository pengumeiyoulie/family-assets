import { useState, useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { PieChart, BarChart, TreemapChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent, GridComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { Segmented } from 'antd';
import { CHART_TYPES } from '@/types/constants';
import { AssetType } from '@/types';
import type { AssetCategorySummary } from '@/types';

echarts.use([PieChart, BarChart, TreemapChart, TooltipComponent, LegendComponent, GridComponent, CanvasRenderer]);

interface Props {
  categorySummary: AssetCategorySummary[];
  height?: number;
}

export default function AssetChart({ categorySummary, height = 400 }: Props) {
  const [chartType, setChartType] = useState('pie');

  const option = useMemo(() => {
    switch (chartType) {
      case 'pie':
        return {
          tooltip: { trigger: 'item' as const, formatter: (params: any) => `${params.name}\n¥${params.value.toLocaleString()}\n占比: ${params.percent}%` },
          legend: { bottom: 0, type: 'scroll' as const },
          series: [{
            type: 'pie', radius: ['0%', '60%'], center: ['50%', '45%'],
            data: categorySummary.map((c) => ({ name: c.label, value: c.totalValue, itemStyle: { color: c.color } })),
            label: { formatter: '{b}: {d}%' },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
          }],
        };
      case 'ring':
        return {
          tooltip: { trigger: 'item' as const, formatter: (params: any) => `${params.name}\n¥${params.value.toLocaleString()}\n占比: ${params.percent}%` },
          legend: { bottom: 0, type: 'scroll' as const },
          series: [{
            type: 'pie', radius: ['40%', '65%'], center: ['50%', '45%'], avoidLabelOverlap: false,
            data: categorySummary.map((c) => ({ name: c.label, value: c.totalValue, itemStyle: { color: c.color } })),
            label: { show: true, formatter: '{b}: {d}%' },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
          }],
        };
      case 'bar':
        return {
          tooltip: { trigger: 'axis' as const, formatter: (params: any) => `${params[0].name}\n¥${params[0].value.toLocaleString()}` },
          xAxis: { type: 'category' as const, data: categorySummary.map((c) => c.label), axisLabel: { rotate: 30 } },
          yAxis: { type: 'value' as const, axisLabel: { formatter: (v: number) => `¥${(v / 10000).toFixed(0)}万` } },
          grid: { left: 80, right: 20, top: 20, bottom: 60 },
          series: [{ type: 'bar', data: categorySummary.map((c) => ({ value: c.totalValue, itemStyle: { color: c.color } })), barWidth: '50%' }],
        };
      case 'treemap':
        return {
          tooltip: { formatter: (params: any) => `${params.name}\n¥${params.value.toLocaleString()}` },
          series: [{
            type: 'treemap',
            data: categorySummary.map((c) => ({ name: c.label, value: c.totalValue, itemStyle: { color: c.color } })),
            label: { show: true, formatter: (params: any) => `${params.name}\n¥${(params.value / 10000).toFixed(1)}万` },
          }],
        };
      default:
        return {};
    }
  }, [categorySummary, chartType]);

  return (
    <div>
      <div className="mb-4">
        <Segmented value={chartType} onChange={(val) => setChartType(val as string)} options={CHART_TYPES.filter(c => c.key !== 'stackedBar').map((c) => ({ value: c.key, label: c.label }))} />
      </div>
      <ReactEChartsCore echarts={echarts} option={option} style={{ height }} notMerge />
    </div>
  );
}
