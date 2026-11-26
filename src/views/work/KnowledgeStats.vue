<template>
  <div class="knowledge-stats" :class="{ 'knowledge-stats-mobile': mobile }">
    <div class="stats-header">
      <div class="stats-title">
        <i class="el-icon-data-analysis" />
        刷题统计
      </div>
      <el-button size="small" icon="el-icon-refresh" :loading="loading" @click="fetchAll">刷新</el-button>
    </div>

    <div v-loading="loading" class="stats-body">
      <!-- 今日统计雷达图 -->
      <el-card class="stats-card" shadow="hover">
        <div slot="header" class="card-header">
          <span class="card-title"><i class="el-icon-odometer" /> 今日统计</span>
          <div class="header-controls">
            <span class="card-subtitle">{{ todayDate }}</span>
            <el-radio-group v-model="todayChartType" size="mini" @change="renderTodayChart">
              <el-radio-button label="radar"><i class="el-icon-share" /> 雷达</el-radio-button>
              <el-radio-button label="gauge"><i class="el-icon-odometer" /> 仪表</el-radio-button>
              <el-radio-button label="funnel"><i class="el-icon-s-operation" /> 漏斗</el-radio-button>
            </el-radio-group>
          </div>
        </div>
        <div ref="todayChart" v-show="todayChartType !== 'gauge' || !todayData" class="chart chart-today" />
        <div v-show="todayChartType === 'gauge' && todayData" class="today-gauge-grid">
          <div v-for="(item, idx) in ['todayGauge0','todayGauge1','todayGauge2','todayGauge3']" :key="idx" :ref="item" class="chart chart-today-gauge-item" />
        </div>
      </el-card>

      <!-- 时间维度 -->
      <el-card class="stats-card" shadow="hover">
        <div slot="header" class="card-header">
          <span class="card-title"><i class="el-icon-date" /> 近七天时间维度</span>
          <div class="header-controls">
            <el-radio-group v-model="dailyTab" size="mini" @change="renderDailyChart">
              <el-radio-button label="count">刷题数量</el-radio-button>
              <el-radio-button label="favorite">收藏数量</el-radio-button>
              <el-radio-button label="note">笔记数量</el-radio-button>
              <el-radio-button label="mastered">掌握数量</el-radio-button>
              <el-radio-button label="duration">刷题时间</el-radio-button>
            </el-radio-group>
            <el-radio-group v-model="dailyChartType" size="mini" @change="renderDailyChart">
              <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
              <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
              <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
            </el-radio-group>
          </div>
        </div>
        <div ref="dailyChart" class="chart chart-daily" />
      </el-card>

      <!-- 标签维度 -->
      <el-card class="stats-card" shadow="hover">
        <div slot="header" class="card-header">
          <span class="card-title"><i class="el-icon-collection-tag" /> 标签维度</span>
          <div class="header-controls">
            <el-radio-group v-model="tagTab" size="mini" @change="renderTagChart">
              <el-radio-button label="count">题目数量</el-radio-button>
              <el-radio-button label="duration">耗时</el-radio-button>
              <el-radio-button label="favorite">收藏</el-radio-button>
              <el-radio-button label="note">笔记</el-radio-button>
              <el-radio-button label="mastered">掌握</el-radio-button>
            </el-radio-group>
            <el-radio-group v-model="tagChartType" size="mini" @change="renderTagChart">
              <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
              <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
              <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
            </el-radio-group>
          </div>
        </div>
        <div ref="tagChart" class="chart chart-tag" />
      </el-card>

      <!-- 试题维度 -->
      <el-card class="stats-card" shadow="hover">
        <div slot="header" class="card-header">
          <span class="card-title"><i class="el-icon-trophy" /> 试题维度 TOP 10</span>
          <div class="header-controls">
            <el-radio-group v-model="topTab" size="mini" @change="renderTopChart">
              <el-radio-button label="note">笔记次数</el-radio-button>
              <el-radio-button label="duration">耗时</el-radio-button>
              <el-radio-button label="view">查看次数</el-radio-button>
            </el-radio-group>
            <el-radio-group v-model="topChartType" size="mini" @change="renderTopChart">
              <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
              <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
              <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
            </el-radio-group>
          </div>
        </div>
        <div ref="topChart" class="chart chart-top" />
      </el-card>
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
      this.dailyChart = echarts.init(this.$refs.dailyChart);
      this.tagChart = echarts.init(this.$refs.tagChart);
      this.topChart = echarts.init(this.$refs.topChart);
      this.todayChart = echarts.init(this.$refs.todayChart);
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
          this.renderDailyChart();
          this.renderTagChart();
          this.renderTopChart();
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
      const d = this.todayData;
      const indicators = [
        { name: '刷题数量', value: d.count || 0, unit: '题', color: '#667eea', icon: '\ue6a0' },
        { name: '刷题时间', value: ((d.duration || 0) / 60).toFixed(1) - 0, unit: '分钟', color: '#764ba2', icon: '\ue6a3' },
        { name: '掌握数量', value: d.mastered || 0, unit: '题', color: '#67c23a', icon: '\ue6a4' },
        { name: '收藏数量', value: d.favorite || 0, unit: '题', color: '#f56c6c', icon: '\ue6a2' }
      ];
      const names = indicators.map(i => i.name);
      const values = indicators.map(i => i.value);
      const maxVal = Math.max(...values, 1) * 1.3;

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
              center: ['50%', '52%'],
              radius: '78%',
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
                offsetCenter: [0, '62%'],
                color: '#303133'
              },
              title: { offsetCenter: [0, '90%'], fontSize: 12, color: '#606266' },
              data: [{ value: values[i], name: item.name }]
            }]
          }, true);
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
        return;
      }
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
      const tooltipText = (name, value) => `${name}<br/>${metric.label}：${value} ${metric.unit}`;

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
  padding: 4px;
}
.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #e4e7ed;
}
.stats-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.stats-title i {
  font-size: 18px;
  color: #667eea;
}
.stats-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.stats-card {
  border-radius: 10px;
  border: 1px solid #ebeef5;
}
.stats-card >>> .el-card__header {
  padding: 12px 16px;
  background: linear-gradient(180deg, #fafbfd 0%, #f6f8fb 100%);
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #4a5568;
}
.card-title i {
  color: #667eea;
  font-size: 16px;
}
.card-subtitle {
  font-size: 12px;
  color: #909399;
  font-weight: normal;
}
.header-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.chart {
  width: 100%;
}
.chart-daily { height: 280px; }
.chart-today { height: 300px; }
.today-gauge-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.chart-today-gauge-item { height: 180px; }
.chart-tag { height: 320px; }
.chart-top { height: 400px; }

@media (max-width: 768px) {
  .knowledge-stats-mobile .chart-daily { height: 240px; }
  .knowledge-stats-mobile .chart-today { height: 260px; }
  .knowledge-stats-mobile .chart-today-gauge-item { height: 160px; }
  .knowledge-stats-mobile .chart-tag { height: 280px; }
  .knowledge-stats-mobile .chart-top { height: 380px; }
  .knowledge-stats-mobile .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
