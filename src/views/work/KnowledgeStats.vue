<template>
  <div class="knowledge-stats" :class="{ 'knowledge-stats-mobile': mobile }">
    <div class="stats-header">
      <div class="stats-title">
        <span class="stats-title-icon"><i class="el-icon-data-analysis" /></span>
        <div>
          <h2>学习统计</h2>
          <p>回顾练习投入与掌握情况，发现需要巩固的知识点</p>
        </div>
      </div>
      <el-button
        class="stats-refresh"
        size="small"
        icon="el-icon-refresh"
        :loading="loading"
        @click="fetchAll"
      >刷新数据</el-button>
    </div>

    <div v-loading="loading" class="stats-body">
      <el-tabs v-model="activeTab" class="stats-tabs" @tab-click="onTabChange">
        <el-tab-pane name="today">
          <span slot="label" class="tab-label"><i class="el-icon-date" />单日学习</span>
          <div class="today-overview">
            <div
              v-for="item in todayMetrics"
              :key="item.key"
              class="today-metric today-metric-clickable"
              @click="openMetricDialog(item.key)"
            >
              <span class="metric-bar" :style="{ backgroundColor: item.color }" />
              <div class="today-metric-content">
                <div class="today-metric-label">{{ item.name }}</div>
                <div class="today-metric-value">
                  {{ todayData ? item.value : '--' }}<span>{{ item.unit }}</span>
                </div>
                <div v-if="item.diff" class="metric-diff" :class="`is-${item.diff.type}`">
                  <i :class="item.diff.type === 'up' ? 'el-icon-top' : item.diff.type === 'down' ? 'el-icon-bottom' : 'el-icon-minus'" />
                  <span>{{ diffText(item) }}</span>
                  <span class="metric-diff-label">较前一日</span>
                </div>
              </div>
              <i class="el-icon-arrow-right metric-arrow" />
            </div>
          </div>
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title"><span class="title-bar" />单日数据分布</h3>
                <p class="chart-description">通过不同图形直观查看当日各项练习数据</p>
              </div>
              <div class="heading-actions">
                <el-button
                  v-if="todayData && todayData.count > 5"
                  size="small"
                  type="primary"
                  plain
                  icon="el-icon-magic-stick"
                  @click="openRandomDialog"
                >随机练习</el-button>
                <el-date-picker
                  v-model="selectedDate"
                  type="date"
                  value-format="yyyy-MM-dd"
                  :clearable="false"
                  :picker-options="datePickerOptions"
                  size="small"
                  class="date-picker"
                  @change="onDateChange"
                />
              </div>
            </div>
            <div v-if="!loading && !hasTodayData" class="today-empty">
              <i class="el-icon-notebook-2" />
              <div class="today-empty-text">
                <p>{{ selectedDate }} 暂无学习记录</p>
                <span>开始今天的学习，数据会实时汇总到这里</span>
              </div>
              <el-button size="small" type="primary" plain @click="$emit('go-learn')">去刷题</el-button>
            </div>
            <div class="tab-controls tab-controls-end">
              <div class="control-group">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="todayChartType" size="small" @change="onTodayTypeChange">
                  <el-radio-button label="bar"><i class="el-icon-s-data" /> 条形</el-radio-button>
                  <el-radio-button label="gauge"><i class="el-icon-odometer" /> 仪表</el-radio-button>
                  <el-radio-button label="funnel"><i class="el-icon-s-operation" /> 漏斗</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="todayChart" v-show="todayChartType !== 'gauge' || !todayData" class="chart chart-tab" />
              <div v-show="todayChartType === 'gauge' && todayData" class="today-gauge-grid">
                <div v-for="idx in 5" :key="idx" :ref="`todayGauge${idx - 1}`" class="chart chart-today-gauge-item" />
              </div>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="daily">
          <span slot="label" class="tab-label"><i class="el-icon-data-line" />近七天学习</span>
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title"><span class="title-bar" />近七天学习趋势</h3>
                <p class="chart-description">对比每日练习数据，了解最近一周的学习节奏 · 点击某天可查看单日明细</p>
              </div>
            </div>
            <div class="tab-controls">
              <div class="control-group metric-control">
                <span class="control-label">数据指标</span>
                <el-radio-group v-model="dailyTab" size="small" @change="renderDailyChart">
                  <el-radio-button label="count">学习数量</el-radio-button>
                  <el-radio-button label="favorite">收藏数量</el-radio-button>
                  <el-radio-button label="note">笔记数量</el-radio-button>
                  <el-radio-button label="mastered">掌握数量</el-radio-button>
                  <el-radio-button label="duration">学习时间</el-radio-button>
                </el-radio-group>
              </div>
              <div class="control-group chart-type-control">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="dailyChartType" size="small" @change="renderDailyChart">
                  <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
                  <el-radio-button label="hbar"><i class="el-icon-s-data" /> 条形</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="dailyChart" class="chart chart-tab chart-clickable" />
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="tag">
          <span slot="label" class="tab-label"><i class="el-icon-collection-tag" />知识点标签</span>
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title"><span class="title-bar" />标签掌握情况</h3>
                <p class="chart-description">按知识标签比较练习量与掌握程度，定位薄弱环节 · 点击标签可查看题目</p>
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
                  <el-radio-button label="hbar"><i class="el-icon-s-data" /> 条形</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="tagChart" class="chart chart-tab chart-clickable" />
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane name="top">
          <span slot="label" class="tab-label"><i class="el-icon-trophy" />学习排名</span>
          <div class="chart-panel">
            <div class="chart-panel-heading">
              <div>
                <h3 class="chart-title"><span class="title-bar" />{{ topHeading.title }}</h3>
                <p class="chart-description">{{ topHeading.description }}</p>
              </div>
              <span class="rank-badge">TOP 10</span>
            </div>
            <div class="tab-controls">
              <div class="control-group metric-control">
                <span class="control-label">排行指标</span>
                <el-radio-group v-model="topTab" size="small" @change="renderTopChart">
                  <el-radio-button label="note">笔记次数</el-radio-button>
                  <el-radio-button label="duration">单题耗时</el-radio-button>
                  <el-radio-button label="dayDuration">单日耗时</el-radio-button>
                  <el-radio-button label="view">查看次数</el-radio-button>
                </el-radio-group>
              </div>
              <div class="control-group chart-type-control">
                <span class="control-label">图表类型</span>
                <el-radio-group v-model="topChartType" size="small" @change="renderTopChart">
                  <el-radio-button label="bar"><i class="el-icon-data-analysis" /> 柱状</el-radio-button>
                  <el-radio-button label="hbar"><i class="el-icon-s-data" /> 条形</el-radio-button>
                  <el-radio-button label="line"><i class="el-icon-data-line" /> 折线</el-radio-button>
                  <el-radio-button label="pie"><i class="el-icon-pie-chart" /> 饼图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <div class="chart-content">
              <div ref="topChart" class="chart chart-tab chart-clickable" />
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <!-- 学习数量详情 -->
    <el-dialog
      :visible.sync="countDialogVisible"
      :title="`${selectedDate} 学习详情（共 ${countList.length} 题）`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="countLoading" class="dialog-list">
        <template v-if="countList.length">
          <KnowledgeQuestionCard v-for="(item, idx) in countList" :key="item.id" :item="item" :index="idx + 1" class="dialog-card" />
        </template>
        <el-empty v-else-if="!countLoading" description="当日暂无学习记录" />
      </div>
    </el-dialog>

    <!-- 学习时间玫瑰图 -->
    <el-dialog
      :visible.sync="durationDialogVisible"
      :title="`${selectedDate} 学习时间分布`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
      @opened="onDurationDialogOpened"
      @closed="onDurationDialogClosed"
    >
      <div v-loading="durationLoading">
        <div v-show="durationList.length" ref="roseChart" class="rose-chart" />
        <el-empty v-if="!durationLoading && !durationList.length" description="当日暂无学习耗时数据" />
      </div>
    </el-dialog>

    <!-- 掌握数量列表 -->
    <el-dialog
      :visible.sync="masteredDialogVisible"
      :title="`${selectedDate} 已掌握题目（共 ${masteredList.length} 题）`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="masteredLoading" class="dialog-list">
        <template v-if="masteredList.length">
          <KnowledgeQuestionCard v-for="(item, idx) in masteredList" :key="item.id" :item="item" :index="idx + 1" class="dialog-card" />
        </template>
        <el-empty v-else-if="!masteredLoading" description="当日暂无掌握题目" />
      </div>
    </el-dialog>

    <!-- 收藏数量列表 -->
    <el-dialog
      :visible.sync="favoriteDialogVisible"
      :title="`${selectedDate} 收藏题目（共 ${favoriteList.length} 题）`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="favoriteLoading" class="dialog-list">
        <template v-if="favoriteList.length">
          <KnowledgeQuestionCard v-for="(item, idx) in favoriteList" :key="item.id" :item="item" :index="idx + 1" class="dialog-card" />
        </template>
        <el-empty v-else-if="!favoriteLoading" description="当日暂无收藏题目" />
      </div>
    </el-dialog>

    <!-- 笔记数量列表 -->
    <el-dialog
      :visible.sync="noteDialogVisible"
      :title="`${selectedDate} 笔记题目（共 ${noteList.length} 题）`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="noteLoading" class="dialog-list">
        <template v-if="noteList.length">
          <KnowledgeQuestionCard v-for="(item, idx) in noteList" :key="item.id" :item="item" :index="idx + 1" default-tab="notes" class="dialog-card" />
        </template>
        <el-empty v-else-if="!noteLoading" description="当日暂无笔记" />
      </div>
    </el-dialog>

    <!-- 随机练习 -->
    <el-dialog
      :visible.sync="randomDialogVisible"
      :title="`${selectedDate} 随机练习`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="randomLoading" class="random-dialog-body" tabindex="0" @keydown.left="randomPrev" @keydown.right="randomNext">
        <template v-if="currentRandom">
          <div class="random-progress">
            <div class="random-progress-info">
              <div class="random-progress-main">
                <span class="random-progress-text">第 {{ randomIndex + 1 }} 题 / 共 {{ randomList.length }} 题</span>
                <span class="random-progress-timer"><i class="el-icon-timer" /> 本次用时 {{ formatElapsedTime(randomViewDisplaySeconds) }}</span>
              </div>
              <span class="random-progress-tip">可使用 ← → 方向键切换</span>
            </div>
            <el-progress :percentage="randomProgress" :show-text="false" :stroke-width="6" color="#667eea" />
          </div>
          <KnowledgeQuestionCard :key="currentRandom.id" :item="currentRandom" :index="randomIndex + 1" />
          <div class="random-actions">
            <div class="random-nav-group">
              <el-button size="small" icon="el-icon-arrow-left" :disabled="randomIndex === 0" @click="randomPrev">上一题</el-button>
              <el-button size="small" :disabled="randomIndex >= randomList.length - 1" @click="randomNext">下一题<i class="el-icon-arrow-right el-icon--right" /></el-button>
            </div>
            <div class="random-nav-group">
              <el-button
                size="small"
                :type="currentRandom.delFlag === 1 ? 'warning' : 'success'"
                plain
                :icon="currentRandom.delFlag === 1 ? 'el-icon-refresh-left' : 'el-icon-check'"
                :loading="masteringId === currentRandom.id"
                @click="markRandomMastered"
              >{{ currentRandom.delFlag === 1 ? '取消掌握' : '已掌握' }}</el-button>
              <el-button size="small" type="primary" plain icon="el-icon-refresh" @click="refreshRandom">换一批</el-button>
            </div>
          </div>
        </template>
        <el-empty v-else-if="!randomLoading" description="当日学习数不足，无法随机练习" />
      </div>
    </el-dialog>

    <!-- 标签下钻 -->
    <el-dialog
      :visible.sync="tagDialogVisible"
      :title="`${tagDialogTitle}（共 ${tagList.length} 题）`"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="tagLoading" class="dialog-list">
        <template v-if="tagList.length">
          <KnowledgeQuestionCard v-for="(item, idx) in tagList" :key="item.id" :item="item" :index="idx + 1" class="dialog-card" />
        </template>
        <el-empty v-else-if="!tagLoading" description="该标签暂无题目" />
      </div>
    </el-dialog>

    <!-- 题目下钻 -->
    <el-dialog
      :visible.sync="questionDialogVisible"
      :title="questionRank ? `第 ${questionRank} 名 · 题目详情` : '题目详情'"
      width="720px"
      custom-class="stats-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-loading="questionLoading" class="dialog-list">
        <KnowledgeQuestionCard v-if="questionItem" :item="questionItem" :index="questionRank" />
        <el-empty v-else-if="!questionLoading" description="题目不存在" />
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { getKnowledgeStatsOverview, getKnowledgeDailyStatByDate, getKnowledgeDailyQuestions, getKnowledgeDailyDurationByQuestion, getKnowledgeDailyRandomPractice, getKnowledgeByTag, getKnowledgeById, ignoreKnowledge, unignoreKnowledge, reportViewDurationReliable, flushPendingViewDurationReports, sendViewDurationOnUnload } from '../../api/knowledge';
import echarts, { CHART_COLORS } from '../statistics/echarts';
import KnowledgeQuestionCard from './KnowledgeQuestionCard.vue';

const TAG_LABELS = {
  1: 'Java基础', 2: 'Java集合', 3: '多线程JUC', 4: 'JVM调优',
  5: 'Spring框架', 6: 'MyBatis', 7: '数据库缓存', 8: '微服务',
  9: '消息队列', 10: 'ES搜索', 11: '前端Vue', 12: '项目实战',
  13: '针对练习', 14: 'AI使用', 15: 'JDK17', 16: '国产化数据库',
  17: 'Docker容器'
};

const DAILY_METRICS = {
  count: { label: '学习数量', color: '#667eea', unit: '题' },
  favorite: { label: '收藏数量', color: '#f56c6c', unit: '题' },
  note: { label: '添加笔记数量', color: '#e6a23c', unit: '条' },
  mastered: { label: '掌握题数量', color: '#67c23a', unit: '题' },
  duration: { label: '学习时间', color: '#764ba2', unit: '秒', duration: true }
};

const TAG_METRICS = {
  count: { label: '题目数量', unit: '题' },
  duration: { label: '耗时', unit: '秒', duration: true },
  favorite: { label: '收藏数', unit: '题' },
  note: { label: '笔记数', unit: '条' },
  mastered: { label: '掌握数', unit: '题' }
};

const TOP_METRICS = {
  note: { label: '添加笔记次数 TOP 10', unit: '次', key: 'noteTop' },
  duration: { label: '单题耗时 TOP 10', unit: '秒', key: 'durationTop', duration: true },
  dayDuration: { label: '单日耗时 TOP 10', unit: '秒', key: 'dayDurationTop', duration: true, byDay: true },
  view: { label: '查看次数 TOP 10', unit: '次', key: 'viewTop' }
};

const CHART_TYPE_KEY = 'knowledge-stats:chartTypes';

function loadChartTypes() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHART_TYPE_KEY) || '{}');
    return {
      today: ['bar', 'gauge', 'funnel'].includes(saved.today) ? saved.today : 'bar',
      daily: ['bar', 'hbar', 'line', 'pie'].includes(saved.daily) ? saved.daily : 'bar',
      tag: ['bar', 'hbar', 'line', 'pie'].includes(saved.tag) ? saved.tag : 'bar',
      top: ['bar', 'hbar', 'line', 'pie'].includes(saved.top) ? saved.top : 'bar'
    };
  } catch (e) {
    return { today: 'bar', daily: 'bar', tag: 'bar', top: 'bar' };
  }
}

export default {
  name: 'KnowledgeStats',
  components: { KnowledgeQuestionCard },
  props: {
    mobile: { type: Boolean, default: false }
  },
  data() {
    const chartTypes = loadChartTypes();
    return {
      loading: false,
      activeTab: 'today',
      dailyTab: 'count',
      tagTab: 'count',
      topTab: 'note',
      dailyChartType: chartTypes.daily,
      tagChartType: chartTypes.tag,
      topChartType: chartTypes.top,
      todayChartType: chartTypes.today,
      dailyData: [],
      tagData: [],
      topData: { noteTop: [], durationTop: [], viewTop: [], dayDurationTop: [] },
      dailyChart: null,
      tagChart: null,
      topChart: null,
      todayChart: null,
      todayGauges: [null, null, null, null, null],
      datePickerOptions: {
        disabledDate(d) {
          return d.getTime() > Date.now();
        }
      },
      selectedDate: '',
      singleDayData: null,
      prevDayData: null,
      countDialogVisible: false,
      countLoading: false,
      countList: [],
      durationDialogVisible: false,
      durationLoading: false,
      durationList: [],
      roseChart: null,
      masteredDialogVisible: false,
      masteredLoading: false,
      masteredList: [],
      favoriteDialogVisible: false,
      favoriteLoading: false,
      favoriteList: [],
      noteDialogVisible: false,
      noteLoading: false,
      noteList: [],
      randomDialogVisible: false,
      randomLoading: false,
      randomList: [],
      randomIndex: 0,
      tagDialogVisible: false,
      tagLoading: false,
      tagList: [],
      tagDialogTitle: '',
      questionDialogVisible: false,
      questionLoading: false,
      questionItem: null,
      questionRank: null,
      masteringId: null,
      randomViewQuestionId: null,
      randomViewResumeTime: 0,
      randomViewAccumSeconds: 0,
      randomViewTotalSeconds: 0,
      randomViewDisplaySeconds: 0,
      randomViewHeartbeatTimer: null,
      randomViewDisplayTimer: null
    };
  },
  computed: {
    todayDate() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    todayData() {
      return this.singleDayData;
    },
    hasTodayData() {
      const d = this.todayData;
      if (!d) return false;
      return [d.count, d.duration, d.mastered, d.favorite, d.note].some(v => Number(v) > 0);
    },
    todayMetrics() {
      const data = this.todayData || {};
      const prev = this.prevDayData || {};
      const diff = (cur, old) => {
        if (!this.prevDayData) return null;
        const delta = (Number(cur) || 0) - (Number(old) || 0);
        if (!delta) return { type: 'flat', text: '持平' };
        return delta > 0 ? { type: 'up', delta } : { type: 'down', delta };
      };
      return [
        { key: 'count', name: '学习数量', value: this.formatNumber(data.count || 0), color: '#667eea', unit: '题', rawValue: data.count || 0, diff: diff(data.count, prev.count) },
        { key: 'duration', name: '学习时间', value: this.formatDuration(data.duration || 0), color: '#764ba2', unit: '', rawValue: data.duration || 0, diff: diff(data.duration, prev.duration) },
        { key: 'mastered', name: '掌握数量', value: this.formatNumber(data.mastered || 0), color: '#67c23a', unit: '题', rawValue: data.mastered || 0, diff: diff(data.mastered, prev.mastered) },
        { key: 'favorite', name: '收藏数量', value: this.formatNumber(data.favorite || 0), color: '#f56c6c', unit: '题', rawValue: data.favorite || 0, diff: diff(data.favorite, prev.favorite) },
        { key: 'note', name: '笔记数量', value: this.formatNumber(data.note || 0), color: '#e6a23c', unit: '条', rawValue: data.note || 0, diff: diff(data.note, prev.note) }
      ];
    },
    currentRandom() {
      return this.randomList[this.randomIndex] || null;
    },
    randomProgress() {
      if (!this.randomList.length) return 0;
      return Math.round(((this.randomIndex + 1) / this.randomList.length) * 100);
    },
    topHeading() {
      return this.topTab === 'dayDuration'
        ? { title: '单日学习时长排行', description: '展示学习时间最长的前十天 · 点击某天可查看单日明细' }
        : { title: '试题练习排行', description: '展示练习互动最多的前十道试题，快速定位重点内容 · 点击可查看题目' };
    }
  },
  watch: {
    todayChartType() { this.saveChartTypes(); },
    dailyChartType() { this.saveChartTypes(); },
    tagChartType() { this.saveChartTypes(); },
    topChartType() { this.saveChartTypes(); },
    randomDialogVisible(visible) {
      if (visible) {
        if (!this.randomLoading && this.currentRandom) this.startRandomViewTimer();
      } else {
        this.closeRandomViewTimer(true);
      }
    }
  },
  mounted() {
    this.selectedDate = this.todayDate;
    this.initCharts();
    this.fetchAll();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('online', this.retryPendingViewDurations);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('pagehide', this.handleBeforeUnload);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('online', this.retryPendingViewDurations);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('pagehide', this.handleBeforeUnload);
    this.flushRandomViewDuration();
    this.stopRandomViewTimer();
    ['dailyChart', 'tagChart', 'topChart', 'todayChart'].forEach(k => {
      if (this[k]) { this[k].dispose(); this[k] = null; }
    });
    if (this.roseChart) { this.roseChart.dispose(); this.roseChart = null; }
    this.todayGauges.forEach((g, i) => { if (g) { g.dispose(); this.todayGauges[i] = null; } });
  },
  methods: {
    saveChartTypes() {
      try {
        localStorage.setItem(CHART_TYPE_KEY, JSON.stringify({
          today: this.todayChartType,
          daily: this.dailyChartType,
          tag: this.tagChartType,
          top: this.topChartType
        }));
      } catch (e) { /* ignore */ }
    },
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
      for (let i = 0; i < 5; i++) {
        const el = this.$refs[`todayGauge${i}`];
        if (el && el[0]) this.todayGauges[i] = echarts.init(el[0]);
      }
    },
    fetchAll() {
      this.loading = true;
      const date = this.selectedDate || this.todayDate;
      // 等刷题组件销毁时的最后一次上报完成，再查询统计，避免读到旧值
      flushPendingViewDurationReports().finally(() => {
        getKnowledgeStatsOverview(date).then(res => {
          const d = res.daoResult || {};
          this.dailyData = d.daily || [];
          this.tagData = d.tag || [];
          const top = d.top || {};
          this.topData = {
            noteTop: top.noteTop || [],
            durationTop: top.durationTop || [],
            viewTop: top.viewTop || [],
            dayDurationTop: d.dayDurationTop || []
          };
          this.singleDayData = d.day || null;
          this.prevDayData = d.prevDay || null;
        }).catch(() => {
          this.singleDayData = null;
          this.prevDayData = null;
        }).finally(() => {
          this.loading = false;
          this.$nextTick(() => {
            this.renderTodayChart();
            this.renderDailyChart();
            this.renderTagChart();
            this.renderTopChart();
          });
        });
      });
    },
    fetchSingleDay() {
      if (!this.selectedDate) return;
      const date = this.selectedDate;
      flushPendingViewDurationReports().finally(() => {
        getKnowledgeDailyStatByDate(date).then(res => {
          if (date !== this.selectedDate) return;
          this.singleDayData = res.daoResult || null;
          this.$nextTick(() => { this.renderTodayChart(); });
          this.fetchPrevDay(date);
        }).catch(() => {
          if (date !== this.selectedDate) return;
          this.singleDayData = null;
          this.prevDayData = null;
          this.$nextTick(() => { this.renderTodayChart(); });
        });
      });
    },
    fetchPrevDay(date) {
      const d = new Date(`${date}T00:00:00`);
      d.setDate(d.getDate() - 1);
      const prev = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      getKnowledgeDailyStatByDate(prev).then(res => {
        if (date !== this.selectedDate) return;
        this.prevDayData = res.daoResult || null;
      }).catch(() => {
        this.prevDayData = null;
      });
    },
    onDateChange() {
      this.countDialogVisible = false;
      this.durationDialogVisible = false;
      this.masteredDialogVisible = false;
      this.favoriteDialogVisible = false;
      this.noteDialogVisible = false;
      if (this.randomDialogVisible) this.closeRandomViewTimer(false);
      this.randomDialogVisible = false;
      this.fetchSingleDay();
    },
    truncate(html, n = 15) {
      const text = String(html || '').replace(/<[^>]*>/g, '').trim();
      if (!text) return '';
      return text.length > n ? text.slice(0, n) + '...' : text;
    },
    formatNumber(num) {
      const n = Number(num) || 0;
      return n.toLocaleString('zh-CN');
    },
    formatDuration(seconds) {
      const s = Number(seconds) || 0;
      if (s < 60) return `${s}秒`;
      const minutes = s / 60;
      if (minutes < 60) return `${minutes.toFixed(1)}分钟`;
      const hours = minutes / 60;
      return `${hours.toFixed(1)}小时`;
    },
    formatSecondsWithMinutes(seconds) {
      const s = Number(seconds) || 0;
      const minutes = (s / 60).toFixed(1).replace(/\.0$/, '');
      return `${s}秒(${minutes}分钟)`;
    },
    minutesOf(seconds) {
      return Math.round(((Number(seconds) || 0) / 60) * 10) / 10;
    },
    // 耗时类指标的图表文案：数值统一为「秒(分钟)」，标签过长时自动隐藏重叠项
    durationChartText(unit, isDuration) {
      const valueText = v => (isDuration ? this.formatSecondsWithMinutes(v) : `${v} ${unit}`);
      return {
        valueText,
        labelText: p => (isDuration ? valueText(p.value) : String(p.value)),
        labelLayout: isDuration ? { labelLayout: { hideOverlap: true } } : {}
      };
    },
    diffText(item) {
      if (!item.diff) return '';
      if (item.diff.type === 'flat') return '持平';
      const sign = item.diff.type === 'up' ? '+' : '-';
      const abs = Math.abs(item.diff.delta);
      const body = item.key === 'duration' ? this.formatDuration(abs) : this.formatNumber(abs);
      return `${sign}${body}`;
    },
    startRandomViewTimer() {
      this.stopRandomViewTimer();
      const item = this.currentRandom;
      if (!this.randomDialogVisible || !item) return;
      this.randomViewQuestionId = item.id;
      this.randomViewAccumSeconds = 0;
      this.randomViewTotalSeconds = 0;
      this.randomViewDisplaySeconds = 0;
      this.randomViewResumeTime = document.hidden ? 0 : Date.now();
      this.randomViewHeartbeatTimer = setInterval(() => this.flushRandomViewDuration(false), 60 * 1000);
      this.startRandomViewDisplayTimer();
    },
    startRandomViewDisplayTimer() {
      if (this.randomViewDisplayTimer) clearInterval(this.randomViewDisplayTimer);
      this.refreshRandomViewDisplay();
      this.randomViewDisplayTimer = setInterval(() => this.refreshRandomViewDisplay(), 1000);
    },
    refreshRandomViewDisplay() {
      const running = this.randomViewResumeTime
        ? Math.max(0, Date.now() - this.randomViewResumeTime) / 1000
        : 0;
      this.randomViewDisplaySeconds = Math.floor(this.randomViewTotalSeconds + running);
    },
    stopRandomViewTimer() {
      this.randomViewQuestionId = null;
      this.randomViewResumeTime = 0;
      this.randomViewAccumSeconds = 0;
      this.randomViewTotalSeconds = 0;
      this.randomViewDisplaySeconds = 0;
      if (this.randomViewHeartbeatTimer) {
        clearInterval(this.randomViewHeartbeatTimer);
        this.randomViewHeartbeatTimer = null;
      }
      if (this.randomViewDisplayTimer) {
        clearInterval(this.randomViewDisplayTimer);
        this.randomViewDisplayTimer = null;
      }
    },
    closeRandomViewTimer(refreshStats = false) {
      const shouldRefresh = refreshStats && !!this.randomViewQuestionId;
      this.flushRandomViewDuration();
      this.stopRandomViewTimer();
      if (shouldRefresh) this.fetchAll();
    },
    accumulateRandomViewTime() {
      if (!this.randomViewResumeTime) return;
      const elapsed = Math.max(0, Date.now() - this.randomViewResumeTime) / 1000;
      this.randomViewAccumSeconds += elapsed;
      this.randomViewTotalSeconds += elapsed;
      this.randomViewResumeTime = 0;
      this.refreshRandomViewDisplay();
    },
    formatElapsedTime(seconds) {
      const total = Math.max(0, Math.floor(Number(seconds) || 0));
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const secs = total % 60;
      const mm = String(minutes).padStart(2, '0');
      const ss = String(secs).padStart(2, '0');
      return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
    },
    flushRandomViewDuration(reset = true, beacon = false) {
      const id = this.randomViewQuestionId;
      if (!id) return Promise.resolve(false);
      this.accumulateRandomViewTime();
      const seconds = Math.floor(this.randomViewAccumSeconds);
      if (reset) this.randomViewAccumSeconds = 0;
      else if (seconds >= 2) this.randomViewAccumSeconds = Math.max(0, this.randomViewAccumSeconds - seconds);
      if (!reset && !document.hidden) this.randomViewResumeTime = Date.now();
      if (seconds < 2) return Promise.resolve(false);
      if (beacon) return Promise.resolve(sendViewDurationOnUnload(id, seconds));
      return reportViewDurationReliable(id, seconds);
    },
    handleVisibilityChange() {
      if (!this.randomViewQuestionId) return;
      if (document.hidden) this.flushRandomViewDuration(true);
      else if (!this.randomViewResumeTime) this.randomViewResumeTime = Date.now();
    },
    handleBeforeUnload() {
      if (this.randomViewQuestionId) this.flushRandomViewDuration(true, true);
    },
    retryPendingViewDurations() {
      flushPendingViewDurationReports();
    },
    changeRandomQuestion(index) {
      if (index === this.randomIndex || index < 0 || index >= this.randomList.length) return;
      this.flushRandomViewDuration();
      this.randomIndex = index;
      this.startRandomViewTimer();
    },
    randomPrev() {
      this.changeRandomQuestion(this.randomIndex - 1);
    },
    randomNext() {
      this.changeRandomQuestion(this.randomIndex + 1);
    },
    openMetricDialog(key) {
      if (!this.selectedDate) return;
      const data = this.todayData || {};
      const valueMap = { count: data.count, duration: data.duration, mastered: data.mastered, favorite: data.favorite, note: data.note };
      const value = Number(valueMap[key]) || 0;
      if (!value) {
        this.$message.info(`当日${this.metricName(key)}为 0，暂无详情`);
        return;
      }
      if (key === 'count') this.openCountDialog();
      else if (key === 'duration') this.openDurationDialog();
      else if (key === 'mastered') this.openMasteredDialog();
      else if (key === 'favorite') this.openFavoriteDialog();
      else if (key === 'note') this.openNoteDialog();
    },
    metricName(key) {
      const map = { count: '学习数量', duration: '学习时间', mastered: '掌握数量', favorite: '收藏数量', note: '笔记数量' };
      return map[key] || '';
    },
    openCountDialog() {
      this.countDialogVisible = true;
      this.countLoading = true;
      getKnowledgeDailyQuestions(this.selectedDate, 'view').then(res => {
        this.countList = res.dataList || [];
      }).catch(() => { this.countList = []; }).finally(() => {
        this.countLoading = false;
      });
    },
    openMasteredDialog() {
      this.masteredDialogVisible = true;
      this.masteredLoading = true;
      getKnowledgeDailyQuestions(this.selectedDate, 'master').then(res => {
        this.masteredList = res.dataList || [];
      }).catch(() => { this.masteredList = []; }).finally(() => {
        this.masteredLoading = false;
      });
    },
    openFavoriteDialog() {
      this.favoriteDialogVisible = true;
      this.favoriteLoading = true;
      getKnowledgeDailyQuestions(this.selectedDate, 'favorite').then(res => {
        this.favoriteList = res.dataList || [];
      }).catch(() => { this.favoriteList = []; }).finally(() => {
        this.favoriteLoading = false;
      });
    },
    openNoteDialog() {
      this.noteDialogVisible = true;
      this.noteLoading = true;
      getKnowledgeDailyQuestions(this.selectedDate, 'note').then(res => {
        this.noteList = res.dataList || [];
      }).catch(() => { this.noteList = []; }).finally(() => {
        this.noteLoading = false;
      });
    },
    openDurationDialog() {
      this.durationDialogVisible = true;
      this.durationLoading = true;
      getKnowledgeDailyDurationByQuestion(this.selectedDate).then(res => {
        this.durationList = res.dataList || [];
      }).catch(() => { this.durationList = []; }).finally(() => {
        this.durationLoading = false;
      });
    },
    onDurationDialogOpened() {
      this.$nextTick(() => {
        if (this.durationList.length) this.renderRoseChart();
      });
    },
    onDurationDialogClosed() {
      if (this.roseChart) { this.roseChart.dispose(); this.roseChart = null; }
    },
    renderRoseChart() {
      if (!this.$refs.roseChart) return;
      if (this.roseChart) { this.roseChart.dispose(); this.roseChart = null; }
      this.roseChart = echarts.init(this.$refs.roseChart);
      const data = this.durationList.map(r => ({
        name: this.truncate(r.question, 15) || `题 #${r.id}`,
        value: r.value || 0
      }));
      this.roseChart.setOption({
        color: CHART_COLORS,
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(0,0,0,0.75)',
          borderWidth: 0,
          textStyle: { color: '#fff', fontSize: 12 },
          formatter: p => `${p.name}<br/>耗时：${this.formatSecondsWithMinutes(p.value)}（${p.percent}%）`
        },
        legend: { bottom: 0, type: 'scroll', textStyle: { color: 'rgba(0,0,0,0.65)' } },
        series: [{
          name: '学习时间',
          type: 'pie',
          roseType: 'radius',
          radius: ['15%', '72%'],
          center: ['50%', '46%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
          label: {
            fontSize: 11,
            formatter: p => `${p.name}\n${this.formatSecondsWithMinutes(p.value)}`,
            color: 'rgba(0,0,0,0.65)'
          },
          data
        }]
      }, true);
      this.roseChart.resize();
    },
    openRandomDialog() {
      this.randomDialogVisible = true;
      this.fetchRandomList();
    },
    markRandomMastered() {
      const item = this.currentRandom;
      if (!item || this.masteringId) return;
      const mastered = item.delFlag === 1;
      this.masteringId = item.id;
      (mastered ? unignoreKnowledge(item.id) : ignoreKnowledge(item.id)).then(() => {
        this.$message.success(mastered ? '已取消掌握' : '已标记为掌握');
        this.flushRandomViewDuration();
        if (mastered) {
          // 取消掌握后题目仍留在随机列表中，原地更新状态
          this.$set(item, 'delFlag', 0);
        } else {
          this.randomList = this.randomList.filter(q => q.id !== item.id);
          if (this.randomIndex >= this.randomList.length) this.randomIndex = Math.max(0, this.randomList.length - 1);
          this.startRandomViewTimer();
        }
        this.fetchSingleDay();
      }).catch(() => {
        this.$message.error(mastered ? '取消掌握失败' : '标记失败');
      }).finally(() => {
        this.masteringId = null;
      });
    },
    openTagDialog(tag) {
      const metricLabel = (TAG_METRICS[this.tagTab] || {}).label || '';
      this.tagDialogTitle = `${this.tagName(tag)} · ${metricLabel}`;
      this.tagDialogVisible = true;
      this.tagLoading = true;
      getKnowledgeByTag(tag, this.tagTab).then(res => {
        this.tagList = res.dataList || [];
      }).catch(() => { this.tagList = []; }).finally(() => {
        this.tagLoading = false;
      });
    },
    openQuestionDialog(id, rank = null) {
      this.questionDialogVisible = true;
      this.questionLoading = true;
      this.questionItem = null;
      this.questionRank = rank;
      // 排行里含已标记掌握的题，需按全部掌握状态查询，否则后端会按「知识点不存在」返回
      getKnowledgeById(id, undefined, 'all').then(res => {
        this.questionItem = res.daoResult || null;
      }).catch(() => { this.questionItem = null; }).finally(() => {
        this.questionLoading = false;
      });
    },
    refreshRandom() {
      this.fetchRandomList();
    },
    fetchRandomList() {
      this.flushRandomViewDuration();
      this.stopRandomViewTimer();
      this.randomLoading = true;
      getKnowledgeDailyRandomPractice(this.selectedDate).then(res => {
        this.randomList = res.dataList || [];
        this.randomIndex = 0;
        this.startRandomViewTimer();
      }).catch(() => {
        this.randomList = [];
        this.randomIndex = 0;
      }).finally(() => {
        this.randomLoading = false;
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
    last7FullDates() {
      const dates = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      }
      return dates;
    },
    dailyMap() {
      const map = {};
      this.dailyData.forEach(r => {
        const key = (r.date || '').slice(5, 10);
        map[key] = r;
      });
      return map;
    },
    drillToDay(fullDate) {
      if (!fullDate || fullDate === this.selectedDate) return;
      this.selectedDate = fullDate;
      this.activeTab = 'today';
      this.onDateChange();
    },
    renderDailyChart() {
      if (!this.dailyChart) return;
      const metric = DAILY_METRICS[this.dailyTab];
      const isDuration = !!metric.duration;
      const { valueText, labelText, labelLayout } = this.durationChartText(metric.unit, isDuration);
      const days = this.last7Days();
      const fullDates = this.last7FullDates();
      const map = this.dailyMap();
      const values = days.map(d => {
        const row = map[d];
        if (!row) return 0;
        return row[this.dailyTab] || 0;
      });
      const tooltipText = (name, value) => `${name}<br/>${metric.label}：${valueText(value)}`;
      const baseTooltip = {
        backgroundColor: 'rgba(0,0,0,0.75)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 }
      };
      const baseAxis = {
        axisLine: { lineStyle: { color: '#f0f0f0' } },
        axisLabel: { color: 'rgba(0,0,0,0.65)' },
        splitLine: { lineStyle: { color: '#f5f5f5' } }
      };
      this.dailyChart.off('click');
      this.dailyChart.on('click', p => {
        const date = p.data && p.data.fullDate ? p.data.fullDate : fullDates[p.dataIndex];
        if (date) this.drillToDay(date);
      });
      if (this.dailyChartType === 'pie') {
        this.dailyChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            ...baseTooltip,
            trigger: 'item',
            formatter: p => tooltipText(p.name, p.value) + `（${p.percent}%）`
          },
          legend: { bottom: 0, type: 'scroll', textStyle: { color: 'rgba(0,0,0,0.65)' } },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['35%', '65%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            ...labelLayout,
            itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
            label: { formatter: isDuration ? p => `${p.name}\n${valueText(p.value)}` : '{b}\n{c} ' + metric.unit, color: 'rgba(0,0,0,0.65)' },
            data: days.map((d, i) => ({ name: d, value: values[i], fullDate: fullDates[i] }))
          }]
        }, true);
        return;
      }
      if (this.dailyChartType === 'hbar') {
        const rDays = [...days].reverse();
        const rValues = [...values].reverse();
        const rDates = [...fullDates].reverse();
        this.dailyChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 70, right: isDuration ? 130 : 60, top: 10, bottom: 10 },
          xAxis: { type: 'value', show: false, max: 'dataMax' },
          yAxis: {
            type: 'category',
            data: rDays,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: 'rgba(0,0,0,0.65)', fontSize: 12 }
          },
          series: [{
            name: metric.label,
            type: 'bar',
            data: rValues.map((v, i) => ({ value: v, fullDate: rDates[i] })),
            barWidth: 18,
            ...labelLayout,
            label: { show: true, position: 'right', fontSize: 12, color: 'rgba(0,0,0,0.88)', formatter: labelText },
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: metric.color },
                { offset: 1, color: `${metric.color}80` }
              ])
            },
            showBackground: true,
            backgroundStyle: { color: 'rgba(0,0,0,0.04)', borderRadius: [0, 4, 4, 0] }
          }]
        }, true);
        return;
      }
      if (this.dailyChartType === 'line') {
        this.dailyChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 50, right: isDuration ? 70 : 30, top: 30, bottom: 30 },
          xAxis: { type: 'category', data: days, boundaryGap: false, ...baseAxis },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
          series: [{
            name: metric.label,
            type: 'line',
            data: values.map((v, i) => ({ value: v, fullDate: fullDates[i] })),
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: { color: metric.color, width: 2 },
            itemStyle: { color: metric.color },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: `${metric.color}33` },
                { offset: 1, color: `${metric.color}08` }
              ])
            },
            ...labelLayout,
            label: { show: true, position: 'top', color: metric.color, fontSize: 11, formatter: labelText }
          }]
        }, true);
        return;
      }
      this.dailyChart.setOption({
        tooltip: {
          ...baseTooltip,
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: params => tooltipText(params[0].name, params[0].value)
        },
        grid: { left: 50, right: 30, top: 30, bottom: 30 },
        xAxis: { type: 'category', data: days, ...baseAxis },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values.map((v, i) => ({ value: v, fullDate: fullDates[i] })),
          barMaxWidth: 36,
          ...labelLayout,
          label: { show: true, position: 'top', color: 'rgba(0,0,0,0.65)', fontSize: 11, formatter: labelText },
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: metric.color },
              { offset: 1, color: `${metric.color}80` }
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
            text: '暂无当日数据',
            left: 'center',
            top: 'middle',
            textStyle: { fontSize: 14, color: 'rgba(0,0,0,0.45)', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }
      // 学习时间在分布图中统一换算成分钟，其余指标沿用原值与单位
      const indicators = this.todayMetrics.map(i => (
        i.key === 'duration'
          ? { ...i, value: String(this.minutesOf(i.rawValue)), unit: '分钟', rawValue: this.minutesOf(i.rawValue) }
          : i
      ));
      const values = indicators.map(i => i.rawValue);

      // 非仪表模式下销毁仪表实例，并 resize todayChart（v-show 切回来容器恢复可见尺寸）
      if (this.todayChartType !== 'gauge') {
        this.destroyGauges();
        this.todayChart.resize();
      }

      if (this.todayChartType === 'bar') {
        const names = indicators.map(i => i.name).reverse();
        const rawValues = indicators.map(i => i.rawValue).reverse();
        const colors = indicators.map(i => i.color).reverse();
        const labels = indicators.map(i => `${i.value}${i.unit ? ' ' + i.unit : ''}`).reverse();
        this.todayChart.setOption({
          tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            backgroundColor: 'rgba(0,0,0,0.75)',
            borderWidth: 0,
            textStyle: { color: '#fff', fontSize: 12 },
            formatter: p => {
              const m = indicators[indicators.length - 1 - p[0].dataIndex];
              return `${m.name}<br/>${m.value}${m.unit ? ' ' + m.unit : ''}`;
            }
          },
          grid: { left: 90, right: 80, top: 20, bottom: 20 },
          xAxis: { type: 'value', show: false, max: 'dataMax' },
          yAxis: {
            type: 'category',
            data: names,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: 'rgba(0,0,0,0.65)', fontSize: 13 }
          },
          series: [{
            type: 'bar',
            data: rawValues.map((v, i) => ({ value: v, itemStyle: { color: colors[i] } })),
            barWidth: 22,
            label: {
              show: true,
              position: 'right',
              fontSize: 13,
              fontWeight: 600,
              color: 'rgba(0,0,0,0.88)',
              formatter: p => labels[p.dataIndex]
            },
            itemStyle: { borderRadius: [0, 6, 6, 0] },
            showBackground: true,
            backgroundStyle: { color: 'rgba(0,0,0,0.04)', borderRadius: [0, 6, 6, 0] }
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
                  color: [[values[i] / gaugeMax, item.color], [1, '#f0f0f0']]
                }
              },
              axisTick: { show: false },
              splitLine: { show: false },
              axisLabel: { show: false },
              pointer: { length: '60%', width: 5, itemStyle: { color: item.color } },
              detail: {
                formatter: `${item.value}${item.unit ? ' ' + item.unit : ''}`,
                fontSize: 13,
                offsetCenter: [0, '60%'],
                color: 'rgba(0,0,0,0.88)'
              },
              title: { offsetCenter: [0, '92%'], fontSize: 12, color: 'rgba(0,0,0,0.65)' },
              data: [{ value: values[i], name: item.name }]
            }]
          }, true);
          chart.resize();
        });
        return;
      }

      if (this.todayChartType === 'funnel') {
        const funnelIndicators = indicators.map(item => ({
          name: item.name,
          value: item.rawValue,
          label: `${item.value}${item.unit ? ' ' + item.unit : ''}`
        })).sort((a, b) => b.value - a.value);
        this.todayChart.setOption({
          tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(0,0,0,0.75)',
            borderWidth: 0,
            textStyle: { color: '#fff', fontSize: 12 },
            formatter: p => `${p.name}：${funnelIndicators[p.dataIndex].label}`
          },
          legend: { bottom: 0, textStyle: { color: 'rgba(0,0,0,0.65)' } },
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
              formatter: p => `${p.name}  ${funnelIndicators[p.dataIndex].label}`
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
            textStyle: { fontSize: 14, color: 'rgba(0,0,0,0.45)', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }

      const names = rows.map(r => this.tagName(r.tag));
      const tags = rows.map(r => r.tag);
      const values = rows.map(r => r[this.tagTab] || 0);
      const isDuration = !!metric.duration;
      const { valueText, labelText, labelLayout } = this.durationChartText(metric.unit, isDuration);
      const tooltipText = (name, value) => `${name}<br/>${metric.label}：${valueText(value)}`;
      const baseTooltip = {
        backgroundColor: 'rgba(0,0,0,0.75)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 }
      };
      const baseAxis = {
        axisLine: { lineStyle: { color: '#f0f0f0' } },
        axisLabel: { color: 'rgba(0,0,0,0.65)' },
        splitLine: { lineStyle: { color: '#f5f5f5' } }
      };
      const clickHandler = p => {
        const tag = p.data && p.data.tag !== undefined ? p.data.tag : tags[p.dataIndex];
        if (tag !== undefined) this.openTagDialog(tag);
      };
      this.tagChart.off('click');
      this.tagChart.on('click', clickHandler);
      if (this.tagChartType === 'pie') {
        this.tagChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            ...baseTooltip,
            trigger: 'item',
            formatter: p => tooltipText(p.name, p.value) + `（${p.percent}%）`
          },
          legend: { bottom: 0, type: 'scroll', textStyle: { color: 'rgba(0,0,0,0.65)' } },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['30%', '62%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            ...labelLayout,
            itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
            label: {
              fontSize: 11,
              formatter: isDuration ? p => `${p.name}\n${valueText(p.value)}` : '{b}\n{c}' + metric.unit,
              color: 'rgba(0,0,0,0.65)'
            },
            data: names.map((n, i) => ({ name: n, value: values[i], tag: tags[i] }))
          }]
        }, true);
        return;
      }
      if (this.tagChartType === 'line') {
        this.tagChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 60, right: isDuration ? 70 : 30, top: 30, bottom: 60 },
          xAxis: {
            type: 'category',
            data: names,
            boundaryGap: false,
            axisLabel: { rotate: this.mobile ? 40 : 25, interval: 0, color: 'rgba(0,0,0,0.65)' },
            axisLine: { lineStyle: { color: '#f0f0f0' } }
          },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
          series: [{
            name: metric.label,
            type: 'line',
            data: values.map((v, i) => ({ value: v, tag: tags[i] })),
            smooth: true,
            symbol: 'circle',
            symbolSize: 8,
            lineStyle: { color: '#667eea', width: 2 },
            itemStyle: { color: '#667eea' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#667eea33' },
                { offset: 1, color: '#667eea08' }
              ])
            },
            ...labelLayout,
            label: { show: true, position: 'top', fontSize: 10, color: '#667eea', formatter: labelText }
          }]
        }, true);
        return;
      }
      if (this.tagChartType === 'hbar') {
        const rNames = [...names].reverse();
        const rTags = [...tags].reverse();
        const rValues = [...values].reverse();
        this.tagChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: params => tooltipText(params[0].name, params[0].value)
          },
          grid: { left: 90, right: isDuration ? 130 : 50, top: 10, bottom: 10 },
          xAxis: { type: 'value', show: false, max: 'dataMax' },
          yAxis: {
            type: 'category',
            data: rNames,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: 'rgba(0,0,0,0.65)', fontSize: 12 }
          },
          series: [{
            name: metric.label,
            type: 'bar',
            data: rValues.map((v, i) => ({ value: v, tag: rTags[i] })),
            barWidth: 18,
            label: { show: true, position: 'right', fontSize: 12, color: 'rgba(0,0,0,0.88)', formatter: labelText },
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#667eea' },
                { offset: 1, color: '#764ba2' }
              ])
            },
            showBackground: true,
            backgroundStyle: { color: 'rgba(0,0,0,0.04)', borderRadius: [0, 4, 4, 0] }
          }]
        }, true);
        return;
      }
      this.tagChart.setOption({
        tooltip: {
          ...baseTooltip,
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: params => tooltipText(params[0].name, params[0].value)
        },
        grid: { left: 60, right: 30, top: 30, bottom: 60 },
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { rotate: this.mobile ? 40 : 25, interval: 0, color: 'rgba(0,0,0,0.65)' },
          axisLine: { lineStyle: { color: '#f0f0f0' } }
        },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values.map((v, i) => ({ value: v, tag: tags[i] })),
          barMaxWidth: 32,
          ...labelLayout,
          label: { show: true, position: 'top', fontSize: 10, color: 'rgba(0,0,0,0.65)', formatter: labelText },
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#667eea80' }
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
            textStyle: { fontSize: 14, color: 'rgba(0,0,0,0.45)', fontWeight: 'normal' }
          },
          series: []
        }, true);
        return;
      }

      const byDay = !!metric.byDay;
      const names = byDay
        ? rows.map(r => (r.date || '').slice(5))
        : rows.map((r, i) => {
          const q = (r.question || '').replace(/<[^>]*>/g, '').trim();
          if (!q) return `第 ${i + 1} 名`;
          return q.length > 14 ? q.slice(0, 14) + '…' : q;
        });
      const fullNames = byDay
        ? rows.map(r => r.date)
        : rows.map((r, i) => {
          const q = (r.question || '').replace(/<[^>]*>/g, '').trim();
          return q || `第 ${i + 1} 名（题 #${r.id}）`;
        });
      const ids = rows.map(r => (byDay ? r.date : r.id));
      const values = rows.map(r => Number(r.value) || 0);
      const { valueText, labelText, labelLayout } = this.durationChartText(metric.unit, !!metric.duration);
      const baseTooltip = {
        backgroundColor: 'rgba(0,0,0,0.75)',
        borderWidth: 0,
        textStyle: { color: '#fff', fontSize: 12 }
      };
      const baseAxis = {
        axisLine: { lineStyle: { color: '#f0f0f0' } },
        axisLabel: { color: 'rgba(0,0,0,0.65)' },
        splitLine: { lineStyle: { color: '#f5f5f5' } }
      };
      this.topChart.off('click');
      this.topChart.on('click', p => {
        const key = p.data && p.data.qid !== undefined ? p.data.qid : ids[p.dataIndex];
        if (!key) return;
        if (byDay) this.drillToDay(key);
        else this.openQuestionDialog(key, p.data && p.data.rank ? p.data.rank : p.dataIndex + 1);
      });

      if (this.topChartType === 'pie') {
        this.topChart.setOption({
          color: CHART_COLORS,
          tooltip: {
            ...baseTooltip,
            trigger: 'item',
            formatter: p => {
              const full = fullNames[p.dataIndex] || p.name;
              return `${full}<br/>${metric.label}：${valueText(p.value)}（${p.percent}%）`;
            }
          },
          legend: { bottom: 0, type: 'scroll', textStyle: { color: 'rgba(0,0,0,0.65)' } },
          series: [{
            name: metric.label,
            type: 'pie',
            radius: ['30%', '62%'],
            center: ['50%', '46%'],
            avoidLabelOverlap: true,
            ...labelLayout,
            itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
            label: {
              fontSize: 11,
              formatter: metric.duration ? p => `${p.name}\n${valueText(p.value)}` : '{b}\n{c}' + metric.unit,
              color: 'rgba(0,0,0,0.65)'
            },
            data: names.map((n, i) => ({ name: n, value: values[i], qid: ids[i], rank: i + 1 }))
          }]
        }, true);
        return;
      }

      if (this.topChartType === 'line') {
        this.topChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            formatter: p => `${fullNames[p[0].dataIndex]}<br/>${metric.label}：${valueText(p[0].value)}`
          },
          grid: { left: 60, right: metric.duration ? 70 : 40, top: 30, bottom: 100 },
          xAxis: {
            type: 'category',
            data: names,
            boundaryGap: false,
            axisLabel: { rotate: this.mobile ? 45 : 30, interval: 0, fontSize: 11, color: 'rgba(0,0,0,0.65)' },
            axisLine: { lineStyle: { color: '#f0f0f0' } }
          },
          yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
          series: [{
            name: metric.label,
            type: 'line',
            data: values.map((v, i) => ({ value: v, qid: ids[i], rank: i + 1 })),
            smooth: true,
            symbol: 'circle',
            symbolSize: 10,
            lineStyle: { color: '#667eea', width: 2 },
            itemStyle: { color: '#667eea' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#667eea33' },
                { offset: 1, color: '#667eea08' }
              ])
            },
            ...labelLayout,
            label: { show: true, position: 'top', fontSize: 11, color: '#667eea', formatter: labelText }
          }]
        }, true);
        return;
      }

      if (this.topChartType === 'hbar') {
        const rNames = [...names].reverse();
        const rFull = [...fullNames].reverse();
        const rIds = [...ids].reverse();
        const rValues = [...values].reverse();
        this.topChart.setOption({
          tooltip: {
            ...baseTooltip,
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: p => `${rFull[p[0].dataIndex]}<br/>${metric.label}：${valueText(p[0].value)}`
          },
          grid: { left: 160, right: metric.duration ? 130 : 60, top: 10, bottom: 10 },
          xAxis: { type: 'value', show: false, max: 'dataMax' },
          yAxis: {
            type: 'category',
            data: rNames,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: 'rgba(0,0,0,0.65)', fontSize: 11, width: 150, overflow: 'truncate' }
          },
          series: [{
            name: metric.label,
            type: 'bar',
            data: rValues.map((v, i) => ({ value: v, qid: rIds[i], rank: rValues.length - i })),
            barWidth: 18,
            label: { show: true, position: 'right', fontSize: 12, color: 'rgba(0,0,0,0.88)', formatter: labelText },
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#667eea' },
                { offset: 1, color: '#764ba2' }
              ])
            },
            showBackground: true,
            backgroundStyle: { color: 'rgba(0,0,0,0.04)', borderRadius: [0, 4, 4, 0] }
          }]
        }, true);
        return;
      }

      this.topChart.setOption({
        tooltip: {
          ...baseTooltip,
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: p => `${fullNames[p[0].dataIndex]}<br/>${metric.label}：${valueText(p[0].value)}`
        },
        grid: { left: 60, right: 30, top: 30, bottom: 100 },
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { rotate: this.mobile ? 45 : 30, interval: 0, fontSize: 11, color: 'rgba(0,0,0,0.65)' },
          axisLine: { lineStyle: { color: '#f0f0f0' } }
        },
        yAxis: { type: 'value', name: metric.unit, minInterval: 1, ...baseAxis },
        series: [{
          name: metric.label,
          type: 'bar',
          data: values.map((v, i) => ({ value: v, qid: ids[i], rank: i + 1 })),
          barMaxWidth: 32,
          ...labelLayout,
          label: { show: true, position: 'top', fontSize: 11, color: 'rgba(0,0,0,0.65)', formatter: labelText },
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#667eea' },
              { offset: 1, color: '#667eea80' }
            ])
          }
        }]
      }, true);
    },
    handleResize() {
      ['dailyChart', 'tagChart', 'topChart', 'todayChart'].forEach(k => {
        if (this[k]) this[k].resize();
      });
      if (this.roseChart) this.roseChart.resize();
      this.todayGauges.forEach(g => { if (g) g.resize(); });
    }
  }
};
</script>

<style scoped>
.knowledge-stats {
  --stats-primary: #667eea;
  --stats-primary-hover: #5a6fd6;
  --stats-text: rgba(0, 0, 0, 0.88);
  --stats-text-secondary: rgba(0, 0, 0, 0.65);
  --stats-text-muted: rgba(0, 0, 0, 0.45);
  --stats-border: #f0f0f0;
  --stats-border-strong: #d9d9d9;
  --stats-bg-header: #fafafa;
  --stats-bg-fill: #f5f5f5;
  padding: 0;
  color: var(--stats-text);
}
.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  padding: 0;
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
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.12) 0%, rgba(118, 75, 162, 0.12) 100%);
  color: var(--stats-primary);
  font-size: 22px;
}
.stats-title h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: 0.3px;
}
.stats-title p {
  margin: 4px 0 0;
  color: var(--stats-text-muted);
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
}
.stats-refresh {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 16px;
  border: 1px solid var(--stats-border-strong);
  border-radius: 8px;
  background: #fff;
  color: var(--stats-text-secondary);
  font-size: 13px;
  font-weight: 400;
  transition: all 0.2s ease;
}
.stats-refresh >>> i {
  margin-right: 4px;
  font-size: 14px;
}
.stats-refresh:not(.is-disabled):hover {
  border-color: var(--stats-primary);
  color: var(--stats-primary);
  background: rgba(102, 126, 234, 0.04);
}
.stats-refresh:not(.is-disabled):active {
  background: rgba(102, 126, 234, 0.08);
}
.stats-refresh.is-loading {
  opacity: 0.7;
  cursor: progress;
}
.stats-body {
  min-height: 480px;
}
.stats-tabs {
  overflow: hidden;
  border: 1px solid var(--stats-border);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(31, 45, 77, 0.04);
}
.stats-tabs >>> .el-tabs__header {
  margin: 0;
  padding: 0 8px;
  background: var(--stats-bg-header);
  border-bottom: 1px solid var(--stats-border);
}
.stats-tabs >>> .el-tabs__nav-wrap {
  padding: 0 8px;
}
.stats-tabs >>> .el-tabs__nav-wrap::after {
  display: none;
}
.stats-tabs >>> .el-tabs__item {
  height: 52px;
  padding: 0 20px;
  color: var(--stats-text-secondary);
  font-size: 14px;
  line-height: 52px;
  transition: color 0.2s ease;
}
.stats-tabs >>> .el-tabs__item.is-active {
  color: var(--stats-primary);
  font-weight: 500;
}
.stats-tabs >>> .el-tabs__item:hover {
  color: var(--stats-primary);
}
.stats-tabs >>> .el-tabs__active-bar {
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
}
.stats-tabs >>> .el-tabs__content {
  padding: 24px;
}
.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.tab-label i {
  font-size: 14px;
}
.today-overview {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.today-metric {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  padding: 20px 20px 20px 24px;
  border: 1px solid var(--stats-border);
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
}
.metric-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  opacity: 0.9;
}
.today-metric-content {
  flex: 1;
  min-width: 0;
}
.today-metric-clickable {
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}
.today-metric-clickable:hover {
  border-color: rgba(102, 126, 234, 0.35);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.08);
  transform: translateY(-2px);
}
.today-metric-label {
  color: var(--stats-text-secondary);
  font-size: 13px;
  line-height: 20px;
}
.metric-arrow {
  flex-shrink: 0;
  margin-left: 8px;
  color: var(--stats-text-muted);
  font-size: 14px;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.today-metric-clickable:hover .metric-arrow {
  opacity: 1;
  transform: translateX(0);
}
.today-metric-value {
  margin-top: 6px;
  color: var(--stats-text);
  font-size: 30px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 38px;
  white-space: nowrap;
}
.today-metric-value span {
  margin-left: 4px;
  color: var(--stats-text-muted);
  font-size: 12px;
  font-weight: 400;
}
.metric-diff {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: 4px;
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.metric-diff i {
  font-size: 12px;
  font-weight: 700;
}
.metric-diff.is-up {
  color: #67c23a;
}
.metric-diff.is-down {
  color: #f56c6c;
}
.metric-diff.is-flat {
  color: var(--stats-text-muted);
}
.metric-diff-label {
  margin-left: 4px;
  color: var(--stats-text-muted);
  font-size: 11px;
}
.today-empty {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 20px 24px;
  border: 1px dashed var(--stats-border);
  border-radius: 8px;
  background: #fafbfe;
}
.today-empty > i {
  flex-shrink: 0;
  color: var(--stats-primary);
  font-size: 32px;
}
.today-empty-text {
  flex: 1;
  min-width: 0;
}
.today-empty-text p {
  margin: 0;
  color: var(--stats-text);
  font-size: 14px;
  font-weight: 500;
}
.today-empty-text span {
  display: block;
  margin-top: 2px;
  color: var(--stats-text-muted);
  font-size: 12px;
}
.chart-clickable {
  cursor: pointer;
}
.chart-panel {
  min-width: 0;
}
.chart-panel-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.chart-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--stats-text);
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}
.title-bar {
  display: inline-block;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
}
.chart-description {
  margin: 4px 0 0;
  padding-left: 12px;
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
  border-radius: 6px;
  background: var(--stats-bg-fill);
  color: var(--stats-text-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 26px;
}
.rank-badge {
  border-color: rgba(102, 126, 234, 0.2);
  background: rgba(102, 126, 234, 0.06);
  color: var(--stats-primary);
  font-weight: 500;
  letter-spacing: 0.5px;
}
.tab-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
  padding: 12px 16px;
  border: 1px solid var(--stats-border);
  border-radius: 8px;
  background: var(--stats-bg-header);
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
  border-color: var(--stats-border-strong);
}
.tab-controls >>> .el-radio-button__orig-radio:checked + .el-radio-button__inner {
  border-color: var(--stats-primary);
  background-color: var(--stats-primary);
  box-shadow: -1px 0 0 0 var(--stats-primary);
}
.chart-content {
  min-width: 0;
  padding: 20px;
  border: 1px solid var(--stats-border);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(31, 45, 77, 0.04);
}
.chart {
  width: 100%;
}
.chart-tab {
  height: 400px;
}
.today-gauge-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.chart-today-gauge-item {
  height: 184px;
  border: 1px solid var(--stats-border);
  border-radius: 8px;
  background: var(--stats-bg-header);
}

.heading-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.date-picker {
  width: 160px;
}
.dialog-list {
  max-height: 60vh;
  padding: 4px;
  overflow-y: auto;
}
.dialog-list::-webkit-scrollbar {
  width: 6px;
}
.dialog-list::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.15);
}
.dialog-list::-webkit-scrollbar-track {
  background: transparent;
}
.dialog-card {
  margin-bottom: 16px;
}
.dialog-card:last-child {
  margin-bottom: 0;
}
.rose-chart {
  width: 100%;
  height: 420px;
}
.random-actions {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--stats-border);
}
.random-nav-group {
  display: flex;
  gap: 6px;
}
.random-dialog-body {
  outline: none;
}
.random-progress {
  margin-bottom: 16px;
}
.random-progress-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.random-progress-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  min-width: 0;
}
.random-progress-timer {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--stats-text-muted);
  font-size: 12px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.random-progress-text {
  color: var(--stats-text);
  font-size: 14px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.random-progress-tip {
  color: var(--stats-text-muted);
  font-size: 12px;
}
.random-progress >>> .el-progress-bar__outer {
  border-radius: 4px;
  background: var(--stats-bg-fill);
}
.random-progress >>> .el-progress-bar__inner {
  border-radius: 4px;
}

@media (max-width: 1024px) {
  .metric-control {
    flex-basis: 100%;
  }
  .today-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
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
    border-radius: 10px;
  }
  .stats-tabs >>> .el-tabs__header {
    padding: 0 4px;
  }
  .stats-tabs >>> .el-tabs__nav-wrap {
    padding: 0 4px;
  }
  .stats-tabs >>> .el-tabs__nav-scroll {
    overflow-x: auto;
  }
  .stats-tabs >>> .el-tabs__nav-scroll::-webkit-scrollbar {
    display: none;
  }
  .stats-tabs >>> .el-tabs__item {
    height: 46px;
    padding: 0 12px;
    font-size: 13px;
    line-height: 46px;
  }
  .stats-tabs >>> .el-tabs__content {
    padding: 16px 12px;
  }
  .today-overview {
    display: flex;
    gap: 10px;
    margin-bottom: 16px;
    padding-bottom: 6px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
  }
  .today-overview::-webkit-scrollbar {
    display: none;
  }
  .today-metric {
    flex: 0 0 44%;
    min-width: 140px;
    scroll-snap-align: start;
    padding: 16px 16px 16px 20px;
  }
  .today-metric-label {
    font-size: 12px;
  }
  .today-metric-value {
    font-size: 24px;
    line-height: 32px;
  }
  .metric-arrow {
    display: none;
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
    border: 1px solid var(--stats-border-strong);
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
  .random-progress-tip {
    display: none;
  }
  .random-actions {
    flex-wrap: wrap;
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

<style>
.stats-dialog {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(31, 45, 77, 0.12);
}
.stats-dialog::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  z-index: 1;
}
.stats-dialog .el-dialog__header {
  padding: 24px 24px 16px;
  border-bottom: 1px solid #f0f0f0;
}
.stats-dialog .el-dialog__title {
  font-size: 16px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.stats-dialog .el-dialog__headerbtn {
  top: 24px;
}
.stats-dialog .el-dialog__body {
  padding: 20px 24px 24px;
}
.stats-dialog .el-empty {
  padding: 40px 0;
}

@media (max-width: 768px) {
  .stats-dialog .el-dialog__header {
    padding: 20px 16px 12px;
  }
  .stats-dialog .el-dialog__headerbtn {
    top: 20px;
  }
  .stats-dialog .el-dialog__body {
    padding: 16px;
  }
}
</style>
