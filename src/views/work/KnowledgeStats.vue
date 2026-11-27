<template>
  <div class="knowledge-stats" :class="{ 'knowledge-stats-mobile': mobile }">
    <div class="stats-header">
      <div class="stats-title">
        <span class="stats-title-icon"><i class="el-icon-data-analysis" /></span>
        <div>
          <h2>刷题统计</h2>
          <p>回顾练习投入与掌握情况，发现需要巩固的知识点</p>
        </div>
      </div>
      <el-button class="stats-refresh" size="small" icon="el-icon-refresh" :loading="loading" @click="fetchAll">刷新</el-button>
    </div>

    <div v-loading="loading" class="stats-body">
      <el-tabs v-model="activeTab" class="stats-tabs" @tab-click="onTabChange">
        <el-tab-pane label="今日统计" name="today">
          <div class="today-overview">
            <div v-for="item in todayMetrics" :key="item.key" class="today-metric">
              <div class="today-metric-label">
                <span class="metric-dot" :style="{ backgroundColor: item.color }" />
                {{ item.name }}
              </div>
              <div class="today-metric-value">
                {{ todayData ? item.value : '--' }}<span>{{ item.unit }}</span>
              </div>
            </div>
          </div>
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title">今日数据分布</h3>
                <p class="chart-description">通过不同图形直观查看今日各项练习数据</p>
              </div>
              <span class="date-badge"><i class="el-icon-date" />{{ todayDate }}</span>
            </div>
            <div class="tab-controls tab-controls-end">
              <div class="control-group">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="todayChartType" size="small" @change="onTodayTypeChange">
                  <el-radio-button label="radar"><i class="el-icon-share" /> 雷达</el-radio-button>
                  <el-radio-button label="gauge"><i class="el-icon-odometer" /> 仪表</el-radio-button>
                  <el-radio-button label="funnel"><i class="el-icon-s-operation" /> 漏斗</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="todayChart" v-show="todayChartType !== 'gauge' || !todayData" class="chart chart-tab" />
              <div v-show="todayChartType === 'gauge' && todayData" class="today-gauge-grid">
                <div v-for="(item, idx) in ['todayGauge0','todayGauge1','todayGauge2','todayGauge3']" :key="idx" :ref="item" class="chart chart-today-gauge-item" />
              </div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="近七天时间维度" name="daily">
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title">近七天学习趋势</h3>
                <p class="chart-description">对比每日练习数据，了解最近一周的学习节奏</p>
              </div>
            </div>
            <div class="tab-controls">
              <div class="control-group metric-control">
                <span class="control-label">数据指标</span>
                <el-radio-group v-model="dailyTab" size="small" @change="renderDailyChart">
                  <el-radio-button label="count">刷题数量</el-radio-button>
                  <el-radio-button label="favorite">收藏数量</el-radio-button>
                  <el-radio-button label="note">笔记数量</el-radio-button>
                  <el-radio-button label="mastered">掌握数量</el-radio-button>
                  <el-radio-button label="duration">刷题时间</el-radio-button>
                </el-radio-group>
              </div>
              <div class="control-group chart-type-control">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="dailyChartType" size="small" @change="renderDailyChart">
                  <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="dailyChart" class="chart chart-tab" />
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="标签维度" name="tag">
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title">标签掌握情况</h3>
                <p class="chart-description">按知识标签比较练习量与掌握程度，定位薄弱环节</p>
              </div>
            </div>
            <div class="tab-controls">
              <div class="control-group metric-control">
                <span class="control-label">数据指标</span>
                <el-radio-group v-model="tagTab" size="small" @change="renderTagChart">
                  <el-radio-button label="count">题目数量</el-radio-button>
                  <el-radio-button label="duration">耗时</el-radio-button>
                  <el-radio-button label="favorite">收藏</el-radio-button>
                  <el-radio-button label="note">笔记</el-radio-button>
                  <el-radio-button label="mastered">掌握</el-radio-button>
                </el-radio-group>
              </div>
              <div class="control-group chart-type-control">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="tagChartType" size="small" @change="renderTagChart">
                  <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="tagChart" class="chart chart-tab" />
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="试题维度 TOP 10" name="top">
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title">试题练习排行</h3>
                <p class="chart-description">展示练习互动最多的前十道试题，快速定位重点内容</p>
              </div>
              <span class="rank-badge">TOP 10</span>
            </div>
            <div class="tab-controls">
              <div class="control-group metric-control">
                <span class="control-label">排行指标</span>
                <el-radio-group v-model="topTab" size="small" @change="renderTopChart">
                  <el-radio-button label="note">笔记次数</el-radio-button>
                  <el-radio-button label="duration">耗时</el-radio-button>
                  <el-radio-button label="view">查看次数</el-radio-button>
                </el-radio-group>
              </div>
              <div class="control-group chart-type-control">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="topChartType" size="small" @change="renderTopChart">
                  <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="topChart" class="chart chart-tab" />
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
import { getKnowledgeDailyStats, getKnowledgeTagDetailStats, getKnowledgeQuestionTopStats } from '../../api/knowledge';
import echarts, { CHART_COLORS } from '../statistics/echarts';

const TAG_LABELS = {
  1: 'Java基础', 2: 'Java集合', 3: '多线程JUC', 4: 'JVM调优',
  5: 'Spring框架', 6: 'MyBatis', 7: '数据库缓存', 8: '微服务',
  9: '消息队列', 10: 'ES搜索', 11: '前端Vue', 12: '项目实战'
};

const DAILY_METRICS = {
  count: { label: '刷题数量', color: '#667eea', unit: '题' },
  favorite: { label: '收藏数量', color: '#f56c6c', unit: '题' },
  note: { label: '添加笔记数量', color: '#e6a23c', unit: '条' },
  mastered: { label: '掌握题数量', color: '#67c23a', unit: '题' },
  duration: { label: '刷题时间', color: '#764ba2', unit: '秒' }
};

const TAG_METRICS = {
  count: { label: '题目数量', unit: '题' },
  duration: { label: '耗时', unit: '秒' },
  favorite: { label: '收藏数', unit: '题' },
  note: { label: '笔记数', unit: '条' },
  mastered: { label: '掌握数', unit: '题' }
};

const TOP_METRICS = {
  note: { label: '添加笔记次数 TOP 10', unit: '次', key: 'noteTop' },
  duration: { label: '耗时 TOP 10', unit: '秒', key: 'durationTop' },
  view: { label: '查看次数 TOP 10', unit: '次', key: 'viewTop' }
};

export default {
  name: 'KnowledgeStats',
  props: {
    mobile: { type: Boolean, default: false }
  },
  data() {
    return {
      loading: false,
      activeTab: 'today',
      dailyTab: 'count',
      tagTab: 'count',
      topTab: 'note',
      dailyChartType: 'bar',
      tagChartType: 'bar',
      topChartType: 'bar',
      todayChartType: 'radar',
      dailyData: [],
      tagData: [],
      topData: { noteTop: [], durationTop: [], viewTop: [] },
      dailyChart: null,
      tagChart: null,
      topChart: null,
      todayChart: null,
      todayGauges: [null, null, null, null]
    };
  },
  computed: {
    todayDate() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    todayData() {
      if (!this.dailyData.length) return null;
      const today = this.todayDate;
      return this.dailyData.find(r => (r.date || '').slice(0, 10) === today) || null;
    },
    todayMetrics() {
      const data = this.todayData || {};
      return [
        { key: 'count', name: '刷题数量', value: data.count || 0, unit: '题', color: '#667eea' },
        { key: 'duration', name: '刷题时间', value: ((data.duration || 0) / 60).toFixed(1) - 0, unit: '分钟', color: '#764ba2' },
        { key: 'mastered', name: '掌握数量', value: data.mastered || 0, unit: '题', color: '#67c23a' },
        { key: 'favorite', name: '收藏数量', value: data.favorite || 0, unit: '题', color: '#f56c6c' }
      ];
    }
  },
  mounted() {
    this.initCharts();
    this.fetchAll();
    window.addEventListener('resize', this.handleResize);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize);
    ['dailyChart', 'tagChart', 'topChart', 'todayChart'].forEach(k => {
      if (this[k]) { this[k].dispose(); this[k] = null; }
    });
    this.todayGauges.forEach((g, i) => { if (g) { g.dispose(); this.todayGauges[i] = null; } });
  },
  methods: {
    initCharts() {
      this.todayChart = echarts.init(this.$refs.todayChart);
    },
    onTabChange(tab) {
      this.$nextTick(() => {
        if (tab.name === 'today' && !this.todayChart && this.$refs.todayChart) {
          this.todayChart = echarts.init(this.$refs.todayChart);
          this.renderTodayChart();
        } else if (tab.name === 'daily' && !this.dailyChart && this.$refs.dailyChart) {
          this.dailyChart = echarts.init(this.$refs.dailyChart);
          this.renderDailyChart();
        } else if (tab.name === 'tag' && !this.tagChart && this.$refs.tagChart) {
          this.tagChart = echarts.init(this.$refs.tagChart);
          this.renderTagChart();
        } else if (tab.name === 'top' && !this.topChart && this.$refs.topChart) {
          this.topChart = echarts.init(this.$refs.topChart);
          this.renderTopChart();
        }
        this.handleResize();
      });
    },
    onTodayTypeChange() {
      this.$nextTick(() => { this.renderTodayChart(); });
    },
    initGaugeCharts() {
      if (this.todayGauges[0]) return;
      ['todayGauge0', 'todayGauge1', 'todayGauge2', 'todayGauge3'].forEach((ref, i) => {
        const el = this.$refs[ref];
        if (el && el[0]) this.todayGauges[i] = echarts.init(el[0]);
      });
    },
    fetchAll() {
      this.loading = true;
      Promise.all([
        getKnowledgeDailyStats().then(res => { this.dailyData = res.dataList || []; }).catch(() => {}),
        getKnowledgeTagDetailStats().then(res => { this.tagData = res.dataList || []; }).catch(() => {}),
        getKnowledgeQuestionTopStats().then(res => {
          const d = res.daoResult || {};
          this.topData = {
            noteTop: d.noteTop || [],
            durationTop: d.durationTop || [],
            viewTop: d.viewTop || []
          };
        }).catch(() => {})
      ]).finally(() => {
        this.loading = false;
        this.$nextTick(() => {
          this.renderTodayChart();
        });
      });
    },
    last7Days() {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        days.push(`${mm}-${dd}`);
      }
      return days;
    },
    dailyMap() {
      const map = {};
      this.dailyData.forEach(r => {
        const key = (r.date || '').slice(5, 10);
        map[key] = r;
      });
      return map;
    },
    renderDailyChart() {
      if (!this.dailyChart) return;
      const metric = DAILY_METRICS[this.dailyTab];
      const days = this.last7Days();
      const map = this.dailyMap();
      const values = days.map(d => {
        const row = map[d];
        if (!row) return 0;
        return row[this.dailyTab] || 0;
      });
      const tooltipText = (name, value) => `${name}<br/>${metric.label}：${value} ${metric.unit}`;
      if (this.dailyChartType === 'pie') {
        this.dailyChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            trigger: 'item',
            formatter: p => tooltipText(p.name, p.value) + `（${p.percent}%）`
          },
          legend: { bottom: 0, type: 'scroll' },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['35%', '65%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
            label: { formatter: '{b}\n{c} ' + metric.unit },
            data: days.map((d, i) => ({ name: d, value: values[i] }))
          }]
        }, true);
        return;
      }
      if (this.dailyChartType === 'line') {
        this.dailyChart.setOption({
          tooltip: {
            trigger: 'axis',
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 50, right: 30, top: 30, bottom: 30 },
          xAxis: { type: 'category', data: days, boundaryGap: false },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
          series: [{
            name: metric.label,
            type: 'line',
            data: values,
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: { color: metric.color, width: 3 },
            itemStyle: { color: metric.color },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: `${metric.color}55` },
                { offset: 1, color: `${metric.color}11` }
              ])
            },
            label: { show: true, position: 'top', color: metric.color }
          }]
        }, true);
        return;
      }
      this.dailyChart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: params => tooltipText(params[0].name, params[0].value)
        },
        grid: { left: 50, right: 30, top: 30, bottom: 30 },
        xAxis: { type: 'category', data: days },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values,
          barMaxWidth: 36,
          label: { show: true, position: 'top' },
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: metric.color },
              { offset: 1, color: `${metric.color}66` }
            ])
          }
        }]
      }, true);
    },
    renderTodayChart() {
      if (!this.todayChart) return;
      if (!this.todayData) {
        this.todayChart.setOption({
          title: {
            text: '暂无今日数据',
            left: 'center',
            top: 'middle',
            textStyle: { fontSize: 14, color: '#909399', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }
      const indicators = this.todayMetrics;
      const values = indicators.map(i => i.value);
      const maxVal = Math.max(...values, 1) * 1.3;

      // 非仪表模式下销毁仪表实例，并 resize todayChart（v-show 切回来容器恢复可见尺寸）
      if (this.todayChartType !== 'gauge') {
        this.destroyGauges();
        this.todayChart.resize();
      }

      if (this.todayChartType === 'radar') {
        this.todayChart.setOption({
          color: ['#667eea'],
          tooltip: { trigger: 'item' },
          legend: { bottom: 0, data: ['今日'] },
          radar: {
            center: ['50%', '48%'],
            radius: '62%',
            indicator: indicators.map(i => ({ name: `${i.name}\n(${i.unit})`, max: maxVal })),
            axisName: { color: '#606266', fontSize: 12 }
          },
          series: [{
            type: 'radar',
            name: '今日',
            data: [{ value: values, name: '今日' }],
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { color: '#667eea', width: 2 },
            itemStyle: { color: '#667eea', borderColor: '#fff', borderWidth: 1 },
            areaStyle: { color: 'rgba(102,126,234,0.25)' },
            label: { show: true, fontSize: 11, color: '#303133' }
          }]
        }, true);
        this.todayChart.resize();
        return;
      }

      if (this.todayChartType === 'gauge') {
        const gaugeMax = Math.max(...values, 1) * 1.4;
        if (!this.todayGauges[0]) {
          this.$nextTick(() => {
            this.initGaugeCharts();
            this.renderTodayChart();
          });
          return;
        }
        indicators.forEach((item, i) => {
          const chart = this.todayGauges[i];
          if (!chart) return;
          chart.setOption({
            series: [{
              type: 'gauge',
              center: ['50%', '55%'],
              radius: '85%',
              min: 0,
              max: gaugeMax,
              startAngle: 210,
              endAngle: -30,
              splitNumber: 4,
              axisLine: {
                lineStyle: {
                  width: 12,
                  color: [[values[i] / gaugeMax, item.color], [1, '#eee']]
                }
              },
              axisTick: { show: false },
              splitLine: { show: false },
              axisLabel: { show: false },
              pointer: { length: '60%', width: 5, itemStyle: { color: item.color } },
              detail: {
                formatter: `{value} ${item.unit}`,
                fontSize: 13,
                offsetCenter: [0, '60%'],
                color: '#303133'
              },
              title: { offsetCenter: [0, '92%'], fontSize: 12, color: '#606266' },
              data: [{ value: values[i], name: item.name }]
            }]
          }, true);
          chart.resize();
        });
        return;
      }

      if (this.todayChartType === 'funnel') {
        const funnelIndicators = indicators.map((item, i) => ({
          name: item.name,
          value: values[i],
          unit: item.unit
        })).sort((a, b) => b.value - a.value);
        this.todayChart.setOption({
          tooltip: {
            trigger: 'item',
            formatter: p => `${p.name}：${p.value} ${funnelIndicators[p.dataIndex].unit}`
          },
          legend: { bottom: 0 },
          series: [{
            type: 'funnel',
            left: '15%',
            width: '70%',
            top: 20,
            bottom: 40,
            minSize: '20%',
            gap: 4,
            label: {
              show: true,
              position: 'inside',
              fontSize: 13,
              formatter: p => `${p.name}  ${p.value}`
            },
            itemStyle: {
              borderColor: '#fff',
              borderWidth: 2,
              borderRadius: 4
            },
            data: funnelIndicators
          }]
        }, true);
        this.todayChart.resize();
        return;
      }
    },
    destroyGauges() {
      this.todayGauges.forEach((g, i) => { if (g) { g.dispose(); this.todayGauges[i] = null; } });
    },
    tagName(t) {
      return TAG_LABELS[t] || `标签${t}`;
    },
    renderTagChart() {
      if (!this.tagChart) return;
      const metric = TAG_METRICS[this.tagTab];
      const rows = [...this.tagData].sort((a, b) => (b[this.tagTab] || 0) - (a[this.tagTab] || 0));

      if (!rows.length) {
        this.tagChart.setOption({
          title: {
            text: '暂无数据',
            left: 'center',
            top: 'middle',
            textStyle: { fontSize: 14, color: '#909399', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }

      const names = rows.map(r => this.tagName(r.tag));
      const values = rows.map(r => r[this.tagTab] || 0);
      const tooltipText = (name, value) => `${name}<br/>${metric.label}：${value} ${metric.unit}`;
      if (this.tagChartType === 'pie') {
        this.tagChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            trigger: 'item',
            formatter: p => tooltipText(p.name, p.value) + `（${p.percent}%）`
          },
          legend: { bottom: 0, type: 'scroll' },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['30%', '62%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
            label: { formatter: '{b}\n{c}' + metric.unit, fontSize: 11 },
            data: names.map((n, i) => ({ name: n, value: values[i] }))
          }]
        }, true);
        return;
      }
      if (this.tagChartType === 'line') {
        this.tagChart.setOption({
          tooltip: {
            trigger: 'axis',
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 60, right: 30, top: 30, bottom: 60 },
          xAxis: {
            type: 'category',
            data: names,
            boundaryGap: false,
            axisLabel: { rotate: this.mobile ? 40 : 25, interval: 0 }
          },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
          series: [{
            name: metric.label,
            type: 'line',
            data: values,
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: { color: '#667eea', width: 3 },
            itemStyle: { color: '#667eea' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#667eea55' },
                { offset: 1, color: '#667eea11' }
              ])
            },
            label: { show: true, position: 'top', fontSize: 10, color: '#667eea' }
          }]
        }, true);
        return;
      }
      this.tagChart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: params => tooltipText(params[0].name, params[0].value)
        },
        grid: { left: 60, right: 30, top: 30, bottom: 60 },
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { rotate: this.mobile ? 40 : 25, interval: 0 }
        },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values,
          barMaxWidth: 32,
          label: { show: true, position: 'top', fontSize: 10 },
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#764ba2' }
            ])
          }
        }]
      }, true);
    },
    renderTopChart() {
      if (!this.topChart) return;
      const metric = TOP_METRICS[this.topTab];
      const rows = (this.topData[metric.key] || []).slice(0, 10);

      if (!rows.length) {
        this.topChart.setOption({
          title: {
            text: '暂无数据',
            left: 'center',
            top: 'middle',
            textStyle: { fontSize: 14, color: '#909399', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }

      const names = rows.map((r, i) => {
        const q = (r.question || '').replace(/<[^>]*>/g, '').trim();
        if (!q) return `第 ${i + 1} 名`;
        return q.length > 14 ? q.slice(0, 14) + '…' : q;
      });
      const fullNames = rows.map((r, i) => {
        const q = (r.question || '').replace(/<[^>]*>/g, '').trim();
        return q || `第 ${i + 1} 名（题 #${r.id}）`;
      });
      const values = rows.map(r => Number(r.value) || 0);

      if (this.topChartType === 'pie') {
        this.topChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            trigger: 'item',
            formatter: p => {
              const full = fullNames[p.dataIndex] || p.name;
              return `${full}<br/>${metric.label}：${p.value} ${metric.unit}（${p.percent}%）`;
            }
          },
          legend: { bottom: 0, type: 'scroll' },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['30%', '62%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
            label: { fontSize: 11, formatter: '{b}\n{c}' + metric.unit },
            data: names.map((n, i) => ({ name: n, value: values[i] }))
          }]
        }, true);
        return;
      }

      if (this.topChartType === 'line') {
        this.topChart.setOption({
          tooltip: {
            trigger: 'axis',
            formatter: p => `${fullNames[p[0].dataIndex]}<br/>${metric.label}：${p[0].value} ${metric.unit}`
          },
          grid: { left: 60, right: 40, top: 30, bottom: 100 },
          xAxis: {
            type: 'category',
            data: names,
            boundaryGap: false,
            axisLabel: { rotate: this.mobile ? 45 : 30, interval: 0, fontSize: 11 }
          },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
          series: [{
            name: metric.label,
            type: 'line',
            data: values,
            smooth: true,
            symbol: 'circle',
            symbolSize: 10,
            lineStyle: { color: '#667eea', width: 3 },
            itemStyle: { color: '#667eea' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#667eea55' },
                { offset: 1, color: '#667eea11' }
              ])
            },
            label: { show: true, position: 'top', fontSize: 11, color: '#667eea' }
          }]
        }, true);
        return;
      }

      // bar chart
      this.topChart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: p => `${fullNames[p[0].dataIndex]}<br/>${metric.label}：${p[0].value} ${metric.unit}`
        },
        grid: { left: 60, right: 30, top: 30, bottom: 100 },
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { rotate: this.mobile ? 45 : 30, interval: 0, fontSize: 11 }
        },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1 },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values,
          barMaxWidth: 32,
          label: { show: true, position: 'top', fontSize: 11 },
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#764ba2' }
            ])
          }
        }]
      }, true);
    },
    handleResize() {
      ['dailyChart', 'tagChart', 'topChart', 'todayChart'].forEach(k => {
        if (this[k]) this[k].resize();
      });
      this.todayGauges.forEach(g => { if (g) g.resize(); });
    }
  }
};
</script>

<style scoped>
.knowledge-stats {
  --stats-primary: #667eea;
  --stats-text: #303133;
  --stats-text-secondary: #606266;
  --stats-text-muted: #909399;
  --stats-border: #ebeef5;
  padding: 4px;
  color: var(--stats-text);
}
.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  padding: 4px 4px 0;
}
.stats-title {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.stats-title-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(102, 126, 234, 0.1);
  color: var(--stats-primary);
  font-size: 20px;
}
.stats-title h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}
.stats-title p {
  margin: 4px 0 0;
  color: var(--stats-text-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
}
.stats-refresh {
  flex-shrink: 0;
  padding: 0 16px;
  border-color: #dcdfe6;
  border-radius: 6px;
  color: var(--stats-text-secondary);
}
.stats-refresh:not(.is-disabled):hover {
  border-color: var(--stats-primary);
  color: var(--stats-primary);
  background: #fff;
}
.stats-body {
  min-height: 480px;
}
.stats-tabs {
  overflow: hidden;
  border: 1px solid var(--stats-border);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(31, 45, 77, 0.03);
}
.stats-tabs >>> .el-tabs__header {
  margin: 0;
  background: #fafafa;
}
.stats-tabs >>> .el-tabs__nav-wrap {
  padding: 0 16px;
}
.stats-tabs >>> .el-tabs__nav-wrap::after {
  height: 1px;
  background: var(--stats-border);
}
.stats-tabs >>> .el-tabs__item {
  height: 52px;
  padding: 0 20px;
  color: var(--stats-text-secondary);
  font-size: 14px;
  line-height: 52px;
}
.stats-tabs >>> .el-tabs__item.is-active {
  color: var(--stats-primary);
  font-weight: 600;
}
.stats-tabs >>> .el-tabs__item:hover {
  color: var(--stats-primary);
}
.stats-tabs >>> .el-tabs__active-bar {
  height: 3px;
  border-radius: 2px 2px 0 0;
  background: var(--stats-primary);
}
.stats-tabs >>> .el-tabs__content {
  padding: 24px;
}
.today-overview {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.today-metric {
  min-width: 0;
  padding: 16px 20px;
  border: 1px solid var(--stats-border);
  border-radius: 8px;
  background: #f8f9fc;
}
.today-metric-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--stats-text-secondary);
  font-size: 13px;
  line-height: 20px;
}
.metric-dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.today-metric-value {
  margin-top: 8px;
  color: var(--stats-text);
  font-size: 28px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 36px;
}
.today-metric-value span {
  margin-left: 4px;
  color: var(--stats-text-muted);
  font-size: 12px;
  font-weight: 400;
}
.chart-panel {
  min-width: 0;
}
.chart-panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}
.chart-title {
  margin: 0;
  color: var(--stats-text);
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}
.chart-description {
  margin: 4px 0 0;
  color: var(--stats-text-muted);
  font-size: 12px;
  line-height: 20px;
}
.date-badge,
.rank-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--stats-border);
  border-radius: 4px;
  background: #f5f7fa;
  color: var(--stats-text-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 26px;
}
.rank-badge {
  border-color: rgba(102, 126, 234, 0.18);
  background: rgba(102, 126, 234, 0.08);
  color: var(--stats-primary);
  font-weight: 600;
  letter-spacing: 0.5px;
}
.tab-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid var(--stats-border);
  border-radius: 6px;
  background: #f8f9fb;
}
.tab-controls-end {
  justify-content: flex-end;
}
.control-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.metric-control {
  flex: 1;
}
.chart-type-control {
  flex-shrink: 0;
}
.control-label {
  flex-shrink: 0;
  color: var(--stats-text-secondary);
  font-size: 13px;
  line-height: 32px;
}
.tab-controls >>> .el-radio-button__inner {
  padding-right: 14px;
  padding-left: 14px;
}
.tab-controls >>> .el-radio-button__orig-radio:checked + .el-radio-button__inner {
  border-color: var(--stats-primary);
  background-color: var(--stats-primary);
  box-shadow: -1px 0 0 0 var(--stats-primary);
}
.chart-content {
  min-width: 0;
  padding: 16px 16px 8px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  background: #fff;
}
.chart {
  width: 100%;
}
.chart-tab {
  height: 400px;
}
.today-gauge-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.chart-today-gauge-item {
  height: 184px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  background: #fafafa;
}

@media (max-width: 1024px) {
  .metric-control {
    flex-basis: 100%;
  }
}

@media (max-width: 768px) {
  .knowledge-stats {
    padding: 0;
  }
  .stats-header {
    margin-bottom: 16px;
    padding: 0;
  }
  .stats-title {
    gap: 8px;
  }
  .stats-title-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
  }
  .stats-title h2 {
    font-size: 18px;
    line-height: 26px;
  }
  .stats-title p {
    font-size: 12px;
  }
  .stats-refresh {
    padding: 0 12px;
  }
  .stats-body {
    min-height: 420px;
  }
  .stats-tabs {
    border-radius: 6px;
  }
  .stats-tabs >>> .el-tabs__nav-wrap {
    padding: 0 4px;
  }
  .stats-tabs >>> .el-tabs__item {
    height: 48px;
    padding: 0 12px;
    font-size: 13px;
    line-height: 48px;
  }
  .stats-tabs >>> .el-tabs__content {
    padding: 16px 12px;
  }
  .today-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 16px;
  }
  .today-metric {
    padding: 12px;
  }
  .today-metric-label {
    font-size: 12px;
  }
  .today-metric-value {
    font-size: 24px;
    line-height: 32px;
  }
  .chart-panel-heading {
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }
  .tab-controls,
  .tab-controls-end {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 12px;
    padding: 12px;
  }
  .control-group {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
    width: 100%;
  }
  .control-label {
    line-height: 20px;
  }
  .tab-controls >>> .el-radio-group {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .tab-controls >>> .el-radio-button__inner,
  .tab-controls >>> .el-radio-button:first-child .el-radio-button__inner,
  .tab-controls >>> .el-radio-button:last-child .el-radio-button__inner {
    padding: 7px 10px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    box-shadow: none;
    font-size: 12px;
  }
  .tab-controls >>> .el-radio-button__orig-radio:checked + .el-radio-button__inner {
    border-color: var(--stats-primary);
    box-shadow: none;
  }
  .chart-content {
    padding: 8px 4px 0;
  }
  .chart-tab {
    height: 340px;
  }
  .today-gauge-grid {
    gap: 8px;
  }
  .chart-today-gauge-item {
    height: 160px;
  }
}

@media (max-width: 480px) {
  .stats-title p {
    display: none;
  }
  .stats-tabs >>> .el-tabs__content {
    padding: 12px 8px;
  }
  .today-metric-value {
    font-size: 22px;
  }
  .chart-tab {
    height: 320px;
  }
}
</style>
