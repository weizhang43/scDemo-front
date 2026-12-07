<template>
  <div class="sport-checkin work-page">
    <header class="page-header">
      <div class="header-inner">
        <div class="header-main">
          <div class="header-title">
            <span class="brand-mark"><i class="el-icon-trophy" /></span>
            <div>
              <span class="brand-eyebrow">DAILY MOVEMENT</span>
              <h1>运动打卡</h1>
            </div>
          </div>
          <p class="header-subtitle">记录每一次运动，让坚持看得见</p>
        </div>
      </div>
    </header>

    <main class="page-body">
      <!-- 统计卡片 -->
      <el-row :gutter="18" class="stats-row">
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <el-skeleton :loading="!statsLoaded" animated :rows="2">
              <template>
                <div class="stat-top"><span class="stat-label">连续打卡</span><i class="el-icon-lightning" /></div>
                <div class="stat-value">{{ stats.streakDays }}<span class="stat-unit">天</span></div>
                <p class="stat-caption">每一份坚持都算数</p>
              </template>
            </el-skeleton>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <el-skeleton :loading="!statsLoaded" animated :rows="2">
              <template>
                <div class="stat-top"><span class="stat-label">本周打卡</span><i class="el-icon-date" /></div>
                <div class="stat-value">{{ stats.weekDays }}<span class="stat-unit">天</span></div>
                <div class="stat-progress"><span :style="{ width: weekPercent + '%' }" /></div>
                <p class="stat-caption">周目标 {{ weekGoalDays }} 天 · 已完成 {{ weekPercent }}%</p>
              </template>
            </el-skeleton>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <el-skeleton :loading="!statsLoaded" animated :rows="2">
              <template>
                <div class="stat-top"><span class="stat-label">{{ isCurrentMonth ? '本月打卡' : currentMonthLabel + '打卡' }}</span><i class="el-icon-data-analysis" /></div>
                <div class="stat-value">{{ stats.monthDays }}<span class="stat-unit">天</span></div>
                <div class="stat-progress"><span :style="{ width: monthPercent + '%' }" /></div>
                <p class="stat-caption">月目标 {{ monthGoalDays }} 天 · 已完成 {{ monthPercent }}%</p>
              </template>
            </el-skeleton>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <el-skeleton :loading="!statsLoaded" animated :rows="2">
              <template>
                <div class="stat-top"><span class="stat-label">{{ isCurrentMonth ? '累计时长' : currentMonthLabel + '时长' }}</span><i class="el-icon-time" /></div>
                <div class="stat-value">{{ stats.totalDuration }}<span class="stat-unit">分钟</span></div>
                <p class="stat-caption">时间见证每一点改变</p>
              </template>
            </el-skeleton>
          </el-card>
        </el-col>
      </el-row>

      <!-- 成就徽章：仅显示已达成项 -->
      <div v-if="milestones.length" class="milestone-strip">
        <span
          v-for="m in milestones"
          :key="m.key"
          class="milestone-chip is-hit"
        >
          <i class="el-icon-medal" />
          {{ m.label }}
        </span>
      </div>

      <el-row :gutter="20" class="main-row">
        <!-- 日历 -->
        <el-col :span="24">
          <el-card shadow="never" class="panel-card calendar-card">
            <div slot="header" class="card-header">
              <div class="card-title-wrap">
                <span class="card-icon"><i class="el-icon-date" /></span>
                <div><span class="section-kicker">CALENDAR</span><h3>打卡日历</h3></div>
              </div>
              <div class="calendar-actions">
                <el-button class="ghost-btn" icon="el-icon-setting" circle size="small" aria-label="目标设置" @click="openSetting" />
                <el-button
                  class="checkin-button"
                  :type="todayChecked ? 'success' : 'primary'"
                  :icon="todayChecked ? 'el-icon-check' : 'el-icon-plus'"
                  @click="openAdd"
                >
                  {{ todayChecked ? '补卡' : '立即打卡' }}
                </el-button>
              </div>
            </div>
            <div class="calendar-legend">
              <span><i></i> 绿色标记表示已打卡，点击查看详情</span>
              <span class="legend-tip" v-if="retroDays > 0">可补最近 {{ retroDays }} 天</span>
            </div>
            <div v-if="isCurrentMonth && statsLoaded && !todayChecked" class="calendar-banner" :class="{ 'is-empty': !hasMonthRecords }">
              <i :class="hasMonthRecords ? 'el-icon-bell' : 'el-icon-magic-stick'" />
              <span v-if="!hasMonthRecords">本月还没有打卡记录，点击「立即打卡」开始第一次运动</span>
              <span v-else-if="stats.streakDays > 0">今天还没打卡，连续 {{ stats.streakDays }} 天的记录别断在今天</span>
              <span v-else>打卡已断签{{ retroDays > 0 ? '，补卡窗口内仍可续上连续记录' : '' }}</span>
            </div>
            <el-calendar v-model="calendarDate" v-loading="!statsLoaded">
              <template slot="header" slot-scope="{ date }">
                <div class="calendar-toolbar">
                  <el-button
                    class="month-nav"
                    icon="el-icon-arrow-left"
                    circle
                    size="small"
                    aria-label="上个月"
                    @click="changeMonth(-1)"
                  />
                  <span class="calendar-month">{{ formatMonthTitle(date) }}</span>
                  <el-button
                    class="month-nav"
                    icon="el-icon-arrow-right"
                    circle
                    size="small"
                    aria-label="下个月"
                    @click="changeMonth(1)"
                  />
                </div>
              </template>
              <template slot="dateCell" slot-scope="{ data }">
                <div
                  class="calendar-cell"
                  :class="{ 'is-checked': isChecked(data.day), 'is-today': isToday(data.day) }"
                  :role="isChecked(data.day) ? 'button' : null"
                  :tabindex="isChecked(data.day) ? 0 : null"
                  :aria-label="ariaLabelForDay(data.day)"
                  @click="handleDayClick(data.day)"
                  @keydown.enter="handleDayClick(data.day)"
                >
                  <div class="day-num">
                    {{ Number(data.day.split('-')[2]) }}
                    <span v-if="isChecked(data.day)" class="check-dot" aria-hidden="true"></span>
                  </div>
                </div>
              </template>
            </el-calendar>
          </el-card>
        </el-col>

        <!-- 图表 -->
        <el-col :span="24">
          <el-card shadow="never" class="panel-card chart-card" v-loading="!statsLoaded">
            <div slot="header" class="card-header">
              <div class="card-title-wrap">
                <span class="card-icon"><i class="el-icon-pie-chart" /></span>
                <div><span class="section-kicker">CHARTS</span><h3>{{ isCurrentMonth ? '本月' : currentMonthLabel }}运动数据</h3></div>
              </div>
            </div>
            <el-row :gutter="20" class="chart-row">
              <el-col :xs="24" :md="10">
                <div class="chart-block">
                  <p class="chart-title">运动类型分布</p>
                  <div ref="pieChart" class="chart-canvas" />
                  <div v-if="!hasMonthRecords" class="chart-empty"><i class="el-icon-pie-chart" /><span>暂无数据</span></div>
                </div>
              </el-col>
              <el-col :xs="24" :md="14">
                <div class="chart-block">
                  <p class="chart-title">每日时长趋势</p>
                  <div ref="trendChart" class="chart-canvas" />
                  <div v-if="!hasMonthRecords" class="chart-empty"><i class="el-icon-data-line" /><span>暂无数据</span></div>
                </div>
              </el-col>
            </el-row>
          </el-card>
        </el-col>
      </el-row>
    </main>

    <!-- 打卡详情弹窗 -->
    <el-dialog
      :title="detail.date + ' 打卡详情'"
      :visible.sync="detailVisible"
      width="400px"
      custom-class="sport-dialog"
    >
      <div v-if="detail.record" class="detail-body">
        <div class="detail-icon" :style="{ backgroundColor: typeColor(detail.record.sportTypeCode) }">{{ typeIcon(detail.record.sportTypeCode) }}</div>
        <h3 class="detail-type">{{ typeName(detail.record.sportTypeCode) }}</h3>
        <p class="detail-date">{{ detail.date }}</p>
        <div class="detail-meta">
          <div class="meta-item">
            <span>运动时长</span>
            <strong>{{ detail.record.sportDuration != null ? detail.record.sportDuration + ' 分钟' : '-' }}</strong>
          </div>
          <div class="meta-item">
            <span>打卡时间</span>
            <strong>{{ detail.record.submitTime || '-' }}</strong>
          </div>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="danger" plain icon="el-icon-delete" @click="handleDelete">删除</el-button>
        <el-button type="primary" icon="el-icon-edit" @click="openEdit">编辑</el-button>
      </div>
    </el-dialog>

    <!-- 删除确认弹窗 -->
    <el-dialog
      title="删除确认"
      :visible.sync="deleteConfirmVisible"
      width="420px"
      top="32vh"
      custom-class="sport-dialog delete-confirm-dialog"
      :close-on-click-modal="false"
    >
      <div class="delete-confirm-body">
        <span class="delete-confirm-icon"><i class="el-icon-warning-outline" /></span>
        <div class="delete-confirm-text">
          <p class="delete-confirm-title">确认删除这条打卡记录？</p>
          <p class="delete-confirm-desc">{{ deleteConfirmDate }} 的记录将被移除，此操作不可恢复。</p>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="deleteConfirmVisible = false">取消</el-button>
        <el-button type="danger" :loading="deleting" @click="confirmDelete">确定删除</el-button>
      </div>
    </el-dialog>

    <!-- 打卡/补卡弹窗 -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="dialogVisible"
      width="480px"
      custom-class="sport-dialog"
      :close-on-click-modal="false"
    >
      <el-form ref="form" :model="form" :rules="rules" label-width="90px" size="small">
        <el-form-item label="打卡日期" prop="checkinDate">
          <el-date-picker
            v-model="form.checkinDate"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="选择日期"
            :clearable="false"
            :picker-options="pickerOptions"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="运动类型" prop="sportTypeCode">
          <el-select v-model="form.sportTypeCode" placeholder="请选择" style="width: 100%;">
            <el-option
              v-for="t in sportTypes"
              :key="t.code"
              :label="t.name"
              :value="t.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="时长（分）" prop="sportDuration">
          <el-input-number v-model="form.sportDuration" :min="1" :max="1440" style="width: 100%;" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button class="dialog-submit" type="primary" :loading="submitting" @click="handleSubmit">{{ form.id ? '保存' : '提交打卡' }}</el-button>
      </div>
    </el-dialog>

    <!-- 目标设置弹窗 -->
    <el-dialog
      title="自定义目标"
      :visible.sync="settingVisible"
      width="420px"
      custom-class="sport-dialog"
      :close-on-click-modal="false"
    >
      <el-form ref="settingForm" :model="settingForm" label-width="90px" size="small">
        <el-form-item label="周目标">
          <el-input-number v-model="settingForm.weekGoalDays" :min="1" :max="7" style="width: 100%;" />
          <span class="setting-hint">范围 1-7 天</span>
        </el-form-item>
        <el-form-item label="月目标">
          <el-input-number v-model="settingForm.monthGoalDays" :min="1" :max="31" style="width: 100%;" />
          <span class="setting-hint">范围 1-31 天</span>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="settingVisible = false">取消</el-button>
        <el-button type="primary" :loading="settingSaving" @click="handleSaveSetting">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  addCheckin,
  updateCheckin,
  deleteCheckin,
  listCheckin,
  getCalendar,
  getStats,
  getSportTypes,
  getSetting,
  saveSetting
} from '../../api/sportCheckin';
import echarts from '../statistics/echarts';

const SPORT_ICONS = {
  run: '🏃',
  walk: '🚶',
  cycle: '🚴',
  strength: '🏋️',
  'jump-rope': '➰',
  yoga: '🧘',
  swim: '🏊',
  badminton: '🏸',
  other: '🏆'
};

/* 每种运动的专属色：图表、图标徽章与详情弹窗共用 */
const SPORT_COLORS = {
  run: '#fff4e6',
  walk: '#ebfbee',
  cycle: '#e7f5ff',
  strength: '#fff0f0',
  'jump-rope': '#fff9db',
  yoga: '#f8f0fc',
  swim: '#e3fafc',
  badminton: '#f3f0ff',
  other: '#f1f3f5'
};

/* 图表配色：与页面深林绿主题一致，避免使用紫色 CHART_COLORS */
const CHART_GREENS = ['#2f855a', '#38a169', '#48bb78', '#68d391', '#9ae6b4', '#2c7a7b', '#234e52'];

const TYPES_CACHE_KEY = 'sc_sport_types';
const TYPES_CACHE_TTL = 24 * 60 * 60 * 1000;
const DEFAULT_WEEK_GOAL = 5;
const DEFAULT_MONTH_GOAL = 20;

export default {
  name: 'SportCheckin',
  data() {
    const today = new Date();
    return {
      weekGoalDays: DEFAULT_WEEK_GOAL,
      monthGoalDays: DEFAULT_MONTH_GOAL,
      retroDays: 0,
      stats: { streakDays: 0, weekDays: 0, monthDays: 0, totalDuration: 0, totalCount: 0 },
      statsLoaded: false,
      calendarDate: today,
      checkedDays: [],
      todayChecked: false,
      records: [],
      monthRequest: 0,
      detailVisible: false,
      detail: { date: '', record: null },
      deleteConfirmVisible: false,
      deleteConfirmDate: '',
      deleting: false,
      dialogVisible: false,
      submitting: false,
      settingVisible: false,
      settingSaving: false,
      settingForm: { weekGoalDays: DEFAULT_WEEK_GOAL, monthGoalDays: DEFAULT_MONTH_GOAL },
      sportTypes: [],
      form: {
        id: null,
        checkinDate: '',
        sportTypeCode: '',
        sportDuration: null
      },
      rules: {
        checkinDate: [{ required: true, message: '请选择打卡日期', trigger: 'change' }],
        sportTypeCode: [{ required: true, message: '请选择运动类型', trigger: 'change' }],
        sportDuration: [{
          validator: (rule, value, callback) => {
            if (value == null || value <= 0) callback(new Error('运动时长必须大于 0 分钟'));
            else callback();
          },
          trigger: 'change'
        }]
      }
    };
  },
  watch: {
    calendarDate(newVal, oldVal) {
      if (oldVal && this.formatMonth(newVal) === this.formatMonth(oldVal)) return;
      this.loadMonth();
    },
    records() { this.$nextTick(() => this.renderCharts()); },
    sportTypes() { this.$nextTick(() => this.renderCharts()); }
  },
  computed: {
    isCurrentMonth() {
      return this.formatMonth(this.calendarDate) === this.formatMonth(new Date());
    },
    currentMonthLabel() {
      return `${this.calendarDate.getMonth() + 1} 月`;
    },
    weekPercent() {
      return Math.min(100, Math.round(this.stats.weekDays / Math.max(1, this.weekGoalDays) * 100));
    },
    monthPercent() {
      return Math.min(100, Math.round(this.stats.monthDays / Math.max(1, this.monthGoalDays) * 100));
    },
    hasMonthRecords() {
      return this.records.length > 0;
    },
    milestones() {
      const s = this.stats;
      return [
        { key: 'streak3', label: '连续 3 天', hit: s.streakDays >= 3 },
        { key: 'streak7', label: '连续 7 天', hit: s.streakDays >= 7 },
        { key: 'streak14', label: '连续 14 天', hit: s.streakDays >= 14 },
        { key: 'streak30', label: '连续 30 天', hit: s.streakDays >= 30 },
        { key: 'total10', label: '累计 10 次', hit: s.totalCount >= 10 },
        { key: 'total30', label: '累计 30 次', hit: s.totalCount >= 30 },
        { key: 'total100', label: '累计 100 次', hit: s.totalCount >= 100 },
        { key: 'monthHit', label: '本月目标达成', hit: s.monthDays >= this.monthGoalDays }
      ].filter(m => m.hit);
    },
    pickerOptions() {
      const retro = this.retroDays || 0;
      const pad = n => String(n).padStart(2, '0');
      const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const now = new Date();
      const todayStr = fmt(now);
      const min = new Date(now);
      min.setDate(min.getDate() - retro);
      const minStr = fmt(min);
      return {
        disabledDate(time) {
          const s = fmt(time);
          return s > todayStr || s < minStr;
        }
      };
    },
    dialogTitle() {
      return this.form.id ? '编辑打卡' : '立即打卡';
    }
  },
  created() {
    this.loadAll();
  },
  mounted() {
    window.addEventListener('resize', this.handleResize);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize);
    this.disposeCharts();
  },
  methods: {
    async loadAll() {
      await Promise.all([
        this.loadTypes(),
        this.loadSetting(),
        this.loadMonth(true)
      ]);
    },
    async loadTypes() {
      try {
        const cached = this.readTypesCache();
        if (cached) {
          this.sportTypes = cached;
          return;
        }
        const res = await getSportTypes();
        const list = res.dataList || res.daoResult || [];
        this.sportTypes = list;
        this.writeTypesCache(list);
      } catch (e) { /* 拦截器已提示 */ }
    },
    readTypesCache() {
      try {
        const raw = localStorage.getItem(TYPES_CACHE_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !obj.list || !obj.at) return null;
        if (Date.now() - obj.at > TYPES_CACHE_TTL) return null;
        return Array.isArray(obj.list) ? obj.list : null;
      } catch (e) { return null; }
    },
    writeTypesCache(list) {
      try {
        localStorage.setItem(TYPES_CACHE_KEY, JSON.stringify({ at: Date.now(), list }));
      } catch (e) { /* 忽略存储异常 */ }
    },
    async loadSetting() {
      try {
        const res = await getSetting();
        const d = res.daoResult || {};
        this.weekGoalDays = d.weekGoalDays || DEFAULT_WEEK_GOAL;
        this.monthGoalDays = d.monthGoalDays || DEFAULT_MONTH_GOAL;
        this.retroDays = d.retroDays || 0;
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadMonth(first) {
      const req = ++this.monthRequest;
      const month = this.formatMonth(this.calendarDate);
      if (first) this.statsLoaded = false;
      await Promise.all([
        this.loadStats(req, month),
        this.loadCalendar(req, month),
        this.loadList(req, month)
      ]);
      if (req === this.monthRequest) this.statsLoaded = true;
    },
    async loadStatsQuiet() {
      await this.loadStats(this.monthRequest, this.formatMonth(this.calendarDate));
    },
    async loadStats(req, month) {
      try {
        const res = await getStats({ month });
        if (req !== this.monthRequest) return;
        const d = res.daoResult || {};
        this.stats = {
          streakDays: d.streakDays || 0,
          weekDays: d.weekDays || 0,
          monthDays: d.monthDays || 0,
          totalDuration: d.totalDuration || 0,
          totalCount: d.totalCount || 0
        };
        if (d.weekGoalDays) this.weekGoalDays = d.weekGoalDays;
        if (d.monthGoalDays) this.monthGoalDays = d.monthGoalDays;
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadCalendar(req, month) {
      try {
        const res = await getCalendar({ month });
        if (req !== this.monthRequest) return;
        this.checkedDays = res.dataList || res.daoResult || [];
        if (this.isCurrentMonth) {
          this.todayChecked = this.checkedDays.indexOf(this.formatDate(new Date())) > -1;
        }
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadList(req, month) {
      try {
        const range = this.monthRange(month);
        const res = await listCheckin(range);
        if (req !== this.monthRequest) return;
        this.records = res.dataList || [];
      } catch (e) { /* 拦截器已提示 */ }
    },
    monthRange(month) {
      const [y, m] = month.split('-').map(Number);
      const last = new Date(y, m, 0).getDate();
      const pad = n => String(n).padStart(2, '0');
      return { startDate: `${month}-01`, endDate: `${month}-${pad(last)}` };
    },
    isChecked(day) {
      return this.checkedDays.indexOf(day) > -1;
    },
    isToday(day) {
      return day === this.formatDate(new Date());
    },
    recordOf(day) {
      return this.records.find(r => r.checkinDate === day) || null;
    },
    typeName(code) {
      const item = this.sportTypes.find(t => t.code === code);
      return item ? item.name : code;
    },
    typeIcon(code) {
      return SPORT_ICONS[code] || SPORT_ICONS.other;
    },
    typeColor(code) {
      return SPORT_COLORS[code] || SPORT_COLORS.other;
    },
    handleDayClick(day) {
      if (!this.isChecked(day)) return;
      this.detail = { date: day, record: this.recordOf(day) };
      this.detailVisible = true;
    },
    ariaLabelForDay(day) {
      const parts = day.split('-');
      const label = `${parts[1]} 月 ${parts[2]} 日`;
      return this.isChecked(day) ? `${label} 已打卡，回车查看详情` : label;
    },
    openAdd() {
      const today = this.formatDate(new Date());
      const retro = this.retroDays || 0;
      if (this.isChecked(today) && retro === 0) {
        this.$message.info('今天已经打卡啦，明天继续坚持');
        return;
      }
      let defaultDate = today;
      if (this.isChecked(today)) {
        for (let i = 1; i <= retro; i++) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const ds = this.formatDate(d);
          if (!this.isChecked(ds)) { defaultDate = ds; break; }
          if (i === retro) defaultDate = null;
        }
      }
      if (!defaultDate) {
        this.$message.info('最近可补卡日期都已打卡，继续保持');
        return;
      }
      this.form = { id: null, checkinDate: defaultDate, sportTypeCode: '', sportDuration: null };
      this.dialogVisible = true;
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate();
      });
    },
    openEdit() {
      const r = this.detail.record;
      if (!r) return;
      this.form = {
        id: r.id,
        checkinDate: r.checkinDate,
        sportTypeCode: r.sportTypeCode,
        sportDuration: r.sportDuration != null ? r.sportDuration : null
      };
      this.detailVisible = false;
      this.dialogVisible = true;
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate();
      });
    },
    handleDelete() {
      const r = this.detail.record;
      if (!r) return;
      this.deleteConfirmDate = this.detail.date;
      this.deleteConfirmVisible = true;
    },
    confirmDelete() {
      const r = this.detail.record;
      if (!r) return;
      this.deleting = true;
      deleteCheckin(r.id)
        .then(() => {
          this.deleting = false;
          this.$message.success('已删除');
          this.deleteConfirmVisible = false;
          this.detailVisible = false;
          this.loadMonth();
        })
        .catch(() => {
          this.deleting = false;
        });
    },
    handleSubmit() {
      this.$refs.form.validate(async valid => {
        if (!valid) return;
        this.submitting = true;
        const payload = {
          checkinDate: this.form.checkinDate,
          sportTypeCode: this.form.sportTypeCode,
          sportDuration: this.form.sportDuration
        };
        try {
          if (this.form.id) {
            payload.id = this.form.id;
            await updateCheckin(payload);
            this.$message.success('已更新');
            this.dialogVisible = false;
            this.loadMonth();
          } else {
            const res = await addCheckin(payload);
            this.applyOptimisticAdd(res && res.daoResult, payload);
            this.$message.success('打卡成功');
            this.dialogVisible = false;
            this.loadStatsQuiet();
          }
        } catch (e) {
          // 拦截器已提示
        } finally {
          this.submitting = false;
        }
      });
    },
    applyOptimisticAdd(created, payload) {
      const day = (created && created.checkinDate) || payload.checkinDate;
      if (!day) return;
      if (this.checkedDays.indexOf(day) < 0) {
        this.checkedDays = this.checkedDays.concat(day).sort();
      }
      const sameMonth = this.formatMonth(this.calendarDate) === day.slice(0, 7);
      if (sameMonth) {
        const rec = Object.assign({ id: created && created.id, submitTime: created && created.submitTime }, payload);
        const next = [rec].concat(this.records.filter(r => r.checkinDate !== day));
        this.records = next;
      }
      if (day === this.formatDate(new Date())) this.todayChecked = true;
    },
    openSetting() {
      this.settingForm = {
        weekGoalDays: this.weekGoalDays,
        monthGoalDays: this.monthGoalDays
      };
      this.settingVisible = true;
      this.$nextTick(() => {
        if (this.$refs.settingForm) this.$refs.settingForm.clearValidate();
      });
    },
    handleSaveSetting() {
      this.settingSaving = true;
      saveSetting({
        weekGoalDays: this.settingForm.weekGoalDays,
        monthGoalDays: this.settingForm.monthGoalDays
      }).then(() => {
        this.weekGoalDays = this.settingForm.weekGoalDays;
        this.monthGoalDays = this.settingForm.monthGoalDays;
        this.$message.success('目标已保存');
        this.settingVisible = false;
      }).catch(() => { /* 拦截器已提示 */ })
        .finally(() => { this.settingSaving = false; });
    },
    formatMonth(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    },
    formatMonthTitle(date) {
      return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
    },
    changeMonth(offset) {
      const d = new Date(this.calendarDate);
      d.setDate(1);
      d.setMonth(d.getMonth() + offset);
      this.calendarDate = d;
    },
    formatDate(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    },
    /* 图表：饼图（类型分布）+ 折线图（每日时长） */
    chartData() {
      const typeCount = {};
      const dayDuration = {};
      this.records.forEach(r => {
        const code = r.sportTypeCode || 'other';
        typeCount[code] = (typeCount[code] || 0) + 1;
        const day = r.checkinDate;
        dayDuration[day] = (dayDuration[day] || 0) + (r.sportDuration || 0);
      });
      const pieData = Object.keys(typeCount).map(code => ({
        name: this.typeName(code),
        value: typeCount[code]
      }));
      const [y, m] = this.formatMonth(this.calendarDate).split('-').map(Number);
      const last = new Date(y, m, 0).getDate();
      const days = [];
      const durations = [];
      for (let i = 1; i <= last; i++) {
        const ds = `${this.formatMonth(this.calendarDate)}-${String(i).padStart(2, '0')}`;
        days.push(String(i));
        durations.push(dayDuration[ds] || 0);
      }
      return { pieData, days, durations };
    },
    renderCharts() {
      if (!this.$refs.pieChart || !this.$refs.trendChart) return;
      if (!this.pieChart) this.pieChart = echarts.init(this.$refs.pieChart);
      if (!this.trendChart) this.trendChart = echarts.init(this.$refs.trendChart);
      const { pieData, days, durations } = this.chartData();
      this.pieChart.setOption({
        color: CHART_GREENS,
        tooltip: { trigger: 'item', formatter: '{b}: {c} 次 ({d}%)' },
        legend: { bottom: 0, textStyle: { fontSize: 11 } },
        series: [{
          type: 'pie',
          radius: ['40%', '65%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { formatter: '{b}: {c}' },
          data: pieData
        }]
      }, true);
      this.trendChart.setOption({
        color: [CHART_GREENS[0]],
        tooltip: { trigger: 'axis', formatter: p => `${p[0].axisValue} 日：${p[0].data} 分钟` },
        grid: { left: 36, right: 18, top: 18, bottom: 28 },
        xAxis: { type: 'category', boundaryGap: false, data: days },
        yAxis: { type: 'value', name: '分钟', minInterval: 1 },
        series: [{
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { width: 3 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(47,133,90,0.28)' },
              { offset: 1, color: 'rgba(47,133,90,0.02)' }
            ])
          },
          data: durations
        }]
      }, true);
    },
    handleResize() {
      if (this.pieChart) this.pieChart.resize();
      if (this.trendChart) this.trendChart.resize();
    },
    disposeCharts() {
      if (this.pieChart) { this.pieChart.dispose(); this.pieChart = null; }
      if (this.trendChart) { this.trendChart.dispose(); this.trendChart = null; }
    }
  }
};
</script>

<style scoped>
.sport-checkin {
  --sport-bg: #f5f7f6;
  --sport-surface: #ffffff;
  --sport-ink: #173f35;
  --sport-text: #263b35;
  --sport-muted: #6b7872;
  --sport-line: #e3eae6;
  --sport-soft: #eef6f1;
  --sport-accent: #2f855a;
  --sport-accent-strong: #276749;
  --sport-header: #2f855a;
  --sport-header-deep: #276749;
  --sport-on-dark: #ffffff;
  --sport-danger: #c74848;
  --sport-shadow: 0 1px 2px rgba(23, 63, 53, 0.04), 0 6px 20px rgba(23, 63, 53, 0.04);
  --sport-shadow-hover: 0 8px 24px rgba(23, 63, 53, 0.1);
  --sport-radius: 12px;
  --sport-gradient: linear-gradient(135deg, #38a169 0%, #2f855a 55%, #276749 100%);
  --font-display: 'Bahnschrift', 'DIN Alternate', 'Avenir Next', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --font-body: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  min-height: 100vh;
  overflow-x: hidden;
  color: var(--sport-text);
  background: var(--sport-bg);
  font-family: var(--font-body);
  -webkit-font-smoothing: antialiased;
}

.sport-checkin .page-header {
  position: relative;
  padding: 0;
  color: var(--sport-text);
  border-bottom: 1px solid var(--sport-line);
  background: var(--sport-surface);
  box-shadow: none;
}

.sport-checkin .header-inner {
  position: relative;
  max-width: 1240px;
  height: auto;
  margin: 0 auto;
  padding: 24px 32px;
  display: block;
  box-sizing: border-box;
}

.header-main,
.header-title,
.stat-top,
.card-header,
.card-title-wrap {
  display: flex;
  align-items: center;
}

.header-main {
  justify-content: space-between;
  gap: 24px;
}

.header-title {
  gap: 12px;
}

.brand-mark {
  display: grid;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  place-items: center;
  color: var(--sport-on-dark);
  background: var(--sport-gradient);
  border-radius: 12px;
  font-size: 20px;
  box-shadow: 0 4px 10px rgba(47, 133, 90, 0.25);
}

.brand-eyebrow,
.section-kicker {
  font-family: var(--font-display);
  letter-spacing: 0.14em;
}

.brand-eyebrow {
  display: block;
  margin-bottom: 3px;
  color: var(--sport-accent);
  font-size: 10px;
  font-weight: 600;
}

.header-title h1 {
  margin: 0;
  color: var(--sport-ink);
  font-size: 24px;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.header-subtitle {
  margin: 0;
  color: var(--sport-muted);
  font-size: 13px;
  line-height: 1.6;
}

.sport-checkin .page-body {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 24px 32px 40px;
  box-sizing: border-box;
}

.stats-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  margin-bottom: 2px;
}

.stats-row .el-col {
  display: flex;
  align-items: stretch;
  margin-bottom: 18px;
}

.stat-card,
.panel-card {
  border: 1px solid var(--sport-line);
  border-radius: var(--sport-radius);
  background: var(--sport-surface);
  box-shadow: var(--sport-shadow);
}

.stat-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 108px;
  transition: border-color 180ms ease-out, box-shadow 180ms ease-out, transform 180ms ease-out;
}

::v-deep .stat-card .el-card__body {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 16px 20px;
}

/* el-skeleton 的根节点始终包裹一层 div，需透传 flex 布局给卡片内容 */
::v-deep .stat-card .el-card__body > div {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.stat-top {
  justify-content: flex-start;
  gap: 8px;
}

.stat-top > i {
  position: absolute;
  top: 16px;
  right: 18px;
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  color: var(--sport-accent);
  background: var(--sport-soft);
  border-radius: 8px;
  font-size: 14px;
}

.stat-label {
  color: var(--sport-muted);
  font-size: 13px;
  font-weight: 500;
}

.stat-value {
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin-top: 4px;
  overflow-wrap: anywhere;
  color: var(--sport-ink);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.stat-unit {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0;
}

.stat-caption {
  margin: auto 0 0;
  padding-top: 4px;
  color: var(--sport-muted);
  font-size: 12px;
  line-height: 1.5;
}

.stat-progress {
  height: 4px;
  margin-top: 6px;
  overflow: hidden;
  border-radius: 2px;
  background: var(--sport-soft);
}

.stat-progress > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #68d391, #2f855a);
  transition: width 300ms ease-out;
}

.main-row {
  display: flex;
  flex-wrap: wrap;
}

.main-row > .el-col {
  display: flex;
  margin-bottom: 20px;
}

.panel-card {
  width: 100%;
  overflow: hidden;
}

::v-deep .panel-card > .el-card__header {
  padding: 20px 24px;
  border-bottom-color: var(--sport-line);
  background: var(--sport-surface);
}

.card-header {
  justify-content: space-between;
  gap: 16px;
}

.card-title-wrap {
  flex-shrink: 0;
  gap: 12px;
}

.card-icon {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  color: var(--sport-accent);
  background: var(--sport-soft);
  border-radius: 6px;
  font-size: 17px;
}

.section-kicker {
  display: block;
  margin-bottom: 2px;
  color: var(--sport-muted);
  font-size: 10px;
  font-weight: 500;
}

.card-title-wrap h3 {
  margin: 0;
  color: var(--sport-ink);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.sport-checkin .checkin-button.el-button,
.sport-checkin .dialog-submit.el-button {
  min-height: 40px;
  padding: 0 20px;
  color: var(--sport-on-dark);
  border-color: transparent;
  border-radius: 8px;
  background: var(--sport-gradient);
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(47, 133, 90, 0.22);
  transition: background-color 180ms ease-out, border-color 180ms ease-out, box-shadow 180ms ease-out, transform 180ms ease-out;
}

.sport-checkin .checkin-button.el-button:hover,
.sport-checkin .checkin-button.el-button:focus,
.sport-checkin .dialog-submit.el-button:hover,
.sport-checkin .dialog-submit.el-button:focus {
  color: var(--sport-on-dark);
  border-color: transparent;
  background: var(--sport-accent-strong);
  box-shadow: 0 6px 16px rgba(47, 133, 90, 0.3);
  transform: translateY(-1px);
}

/* 今日已完成：按钮切换为墨绿实底 + 勾选图标 */
.sport-checkin .checkin-button.el-button--success {
  color: var(--sport-on-dark);
  border-color: var(--sport-header);
  background: var(--sport-header);
}

.sport-checkin .checkin-button.el-button--success:hover,
.sport-checkin .checkin-button.el-button--success:focus {
  color: var(--sport-on-dark);
  border-color: var(--sport-header-deep);
  background: var(--sport-header-deep);
  transform: none;
}

.calendar-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 22px 0;
  color: var(--sport-muted);
  font-size: 11px;
}

.calendar-legend span {
  display: flex;
  align-items: center;
  gap: 7px;
}

.calendar-legend i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--sport-accent-strong);
  box-shadow: 0 0 0 3px var(--sport-soft);
}

::v-deep .calendar-card .el-card__body {
  padding: 0 0 12px;
}

::v-deep .calendar-card .el-calendar__header {
  padding: 18px 22px 10px;
  border-bottom: 0;
}

/* 自定义月份切换栏：左右箭头 + 年月标题 */
.calendar-toolbar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  gap: 20px;
}

.calendar-month {
  min-width: 110px;
  color: var(--sport-ink);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.sport-checkin .month-nav.el-button {
  color: var(--sport-text);
  border-color: var(--sport-line);
  background: var(--sport-surface);
}

.sport-checkin .month-nav.el-button:hover,
.sport-checkin .month-nav.el-button:focus {
  color: var(--sport-ink);
  border-color: var(--sport-accent-strong);
  background: var(--sport-soft);
}

::v-deep .calendar-card .el-calendar__body {
  padding: 6px 14px 12px;
}

::v-deep .calendar-card .el-calendar-table thead th {
  padding: 10px 0;
  color: var(--sport-muted);
  font-size: 11px;
  font-weight: 500;
}

::v-deep .calendar-card .el-calendar-table .el-calendar-day {
  height: 72px;
  padding: 5px;
  transition: background-color 160ms ease-out;
}

::v-deep .calendar-card .el-calendar-table .el-calendar-day:hover {
  background: var(--sport-soft);
}

::v-deep .calendar-card .el-calendar-table td.is-selected .el-calendar-day {
  background: var(--sport-soft);
}

.calendar-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  gap: 4px;
  flex-direction: column;
}

.day-num {
  position: relative;
  display: grid;
  width: 34px;
  height: 34px;
  box-sizing: border-box;
  place-items: center;
  border: 1.5px solid transparent;
  border-radius: 50%;
  color: var(--sport-text);
  font-family: var(--font-display);
  font-size: 14px;
  transition: color 160ms ease-out, background-color 160ms ease-out, box-shadow 160ms ease-out;
}

.calendar-cell.is-checked {
  cursor: pointer;
}

.calendar-cell.is-checked .day-num {
  color: #ffffff;
  border-color: transparent;
  background: var(--sport-gradient);
  font-weight: 600;
  box-shadow: 0 3px 8px rgba(47, 133, 90, 0.3);
}

.calendar-cell.is-today:not(.is-checked) .day-num {
  color: var(--sport-accent-strong);
  border-color: var(--sport-accent);
  font-weight: 600;
}

.calendar-cell.is-today.is-checked .day-num {
  box-shadow: 0 0 0 3px rgba(47, 133, 90, 0.16), 0 3px 8px rgba(47, 133, 90, 0.3);
}

.check-dot {
  position: absolute;
  right: -3px;
  bottom: -3px;
  display: grid;
  width: 15px;
  height: 15px;
  place-items: center;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(23, 63, 53, 0.22);
}

.check-dot::before {
  content: '✓';
  color: var(--sport-accent-strong);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}

.calendar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sport-checkin .ghost-btn.el-button {
  color: var(--sport-text);
  border-color: var(--sport-line);
  background: var(--sport-surface);
}

.sport-checkin .ghost-btn.el-button:hover,
.sport-checkin .ghost-btn.el-button:focus {
  color: var(--sport-ink);
  border-color: var(--sport-accent-strong);
  background: var(--sport-soft);
}

.legend-tip {
  color: var(--sport-muted);
  font-size: 11px;
}

/* 日历卡片内的引导 / 断签提醒横幅 */
.calendar-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 22px 0;
  padding: 10px 14px;
  color: #6b4f13;
  background: #fdf6e3;
  border: 1px solid #f1e3bb;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.5;
}

.calendar-banner > i {
  color: #b7791f;
  font-size: 15px;
}

.calendar-banner.is-empty {
  color: #1f4637;
  background: var(--sport-soft);
  border-color: #d3e7dc;
}

.calendar-banner.is-empty > i {
  color: var(--sport-accent-strong);
}

/* 成就徽章条 */
.milestone-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: -6px 0 20px;
}

.milestone-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  color: var(--sport-muted);
  background: var(--sport-surface);
  border: 1px solid var(--sport-line);
  border-radius: 999px;
  font-size: 11px;
  transition: color 180ms ease-out, border-color 180ms ease-out, background-color 180ms ease-out;
}

.milestone-chip.is-hit {
  color: #8a5a12;
  background: linear-gradient(135deg, #fff7e0, #fdeec8);
  border-color: #f0dfae;
  font-weight: 500;
  box-shadow: 0 2px 6px rgba(183, 121, 31, 0.08);
}

.milestone-chip > i {
  font-size: 12px;
}

.milestone-chip.is-hit > i {
  color: #c08a1e;
}

/* 图表卡片 */
.chart-card {
  margin-top: 0;
}

.chart-row {
  padding: 6px 12px 8px;
}

.chart-block {
  position: relative;
  box-sizing: border-box;
  min-width: 0;
  padding: 16px 16px 12px;
  background: #fafcfb;
  border: 1px solid var(--sport-border);
  border-radius: 10px;
}

.chart-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
  color: var(--sport-ink);
  font-size: 14px;
  font-weight: 600;
}

.chart-title::before {
  content: '';
  flex-shrink: 0;
  width: 4px;
  height: 14px;
  border-radius: 2px;
  background: var(--sport-gradient);
}

.chart-canvas {
  width: 100%;
  height: 300px;
}

.chart-empty {
  position: absolute;
  top: 48px;
  left: 0;
  display: flex;
  width: 100%;
  height: 260px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  color: var(--sport-muted);
  background: var(--sport-surface);
}

.chart-empty > i {
  margin-bottom: 10px;
  color: var(--sport-accent-strong);
  font-size: 30px;
}

.chart-empty span {
  font-size: 12px;
}

/* 目标设置弹窗 */
.setting-hint {
  display: block;
  margin-top: 5px;
  color: var(--sport-muted);
  font-size: 11px;
}

/* 打卡详情弹窗 */
.detail-body {
  text-align: center;
}

.detail-icon {
  display: grid;
  width: 64px;
  height: 64px;
  margin: 0 auto 14px;
  place-items: center;
  border-radius: 18px 18px 18px 6px;
  font-size: 34px;
  line-height: 1;
  box-shadow: 0 6px 16px rgba(23, 63, 53, 0.12);
}

.detail-type {
  margin: 0;
  color: var(--sport-ink);
  font-size: 20px;
  font-weight: 600;
}

.detail-date {
  margin: 6px 0 0;
  color: var(--sport-muted);
  font-family: var(--font-display);
  font-size: 13px;
}

.detail-meta {
  margin-top: 20px;
  border: 1px solid var(--sport-line);
  border-radius: 12px;
  background: var(--sport-bg);
}

.meta-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
}

.meta-item + .meta-item {
  border-top: 1px solid var(--sport-line);
}

.meta-item span {
  color: var(--sport-muted);
  font-size: 13px;
}

.meta-item strong {
  color: var(--sport-ink);
  font-size: 14px;
  font-weight: 600;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.dialog-footer .el-button {
  min-height: 40px;
  margin: 0;
  padding: 0 20px;
  border-radius: 6px;
}

::v-deep .sport-dialog {
  overflow: hidden;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(23, 63, 53, 0.14);
}

::v-deep .sport-dialog .el-dialog__header {
  padding: 24px 24px 16px;
  border-bottom: 1px solid var(--sport-line);
}

::v-deep .sport-dialog .el-dialog__title {
  color: var(--sport-ink);
  font-size: 18px;
  font-weight: 600;
}

::v-deep .sport-dialog .el-dialog__body {
  padding: 24px;
}

::v-deep .sport-dialog .el-dialog__footer {
  padding: 16px 24px 22px;
  border-top: 1px solid var(--sport-line);
}

::v-deep .delete-confirm-dialog .el-dialog__header {
  padding: 20px 24px 14px;
}

::v-deep .delete-confirm-dialog .el-dialog__body {
  padding: 4px 24px 12px;
}

::v-deep .delete-confirm-dialog .el-dialog__footer {
  padding: 12px 24px 18px;
}

.delete-confirm-body {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.delete-confirm-icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 10px;
  background: #fff7e6;
  color: #e6a23c;
  font-size: 18px;
}

.delete-confirm-text {
  min-width: 0;
}

.delete-confirm-title {
  margin: 2px 0 4px;
  color: var(--sport-ink);
  font-size: 15px;
  font-weight: 600;
}

.delete-confirm-desc {
  margin: 0;
  color: var(--sport-muted);
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 768px) {
  ::v-deep .delete-confirm-dialog {
    margin-top: 28vh !important;
  }
}

::v-deep .sport-dialog .el-input__inner,
::v-deep .sport-dialog .el-textarea__inner {
  border-color: var(--sport-line);
  border-radius: 6px;
}

::v-deep .sport-dialog .el-input__inner:focus,
::v-deep .sport-dialog .el-textarea__inner:focus {
  border-color: var(--sport-accent);
  box-shadow: 0 0 0 2px rgba(47, 133, 90, 0.08);
}

.sport-checkin .el-button:focus-visible {
  outline: 2px solid var(--sport-accent-strong);
  outline-offset: 3px;
}

@media (hover: hover) {
  .stat-card:hover {
    border-color: #cfded5;
    box-shadow: var(--sport-shadow-hover);
    transform: translateY(-2px);
  }
}

@media (max-width: 991px) {
  .main-row > .el-col { width: 100%; }
}

@media (max-width: 768px) {
  .sport-checkin .header-inner {
    padding: 20px;
  }

  .header-subtitle {
    display: none;
  }

  .brand-mark {
    width: 40px;
    height: 40px;
  }

  .header-title h1 {
    font-size: 22px;
  }

  .sport-checkin .page-body {
    margin-top: 0;
    padding: 20px 16px 28px;
  }

  .stats-row { margin-right: -6px !important; margin-left: -6px !important; }
  .stats-row .el-col { padding-right: 6px !important; padding-left: 6px !important; margin-bottom: 12px; }
  .stat-card { min-height: 104px; }
  ::v-deep .stat-card .el-card__body { padding: 14px 16px; }
  .stat-value { gap: 5px; font-size: 26px; }
  .stat-caption { font-size: 11px; }
  .stat-progress { height: 4px; margin-top: 6px; }
  .stat-top > i { top: 14px; right: 14px; width: 26px; height: 26px; font-size: 13px; }

  .main-row { margin-right: 0 !important; margin-left: 0 !important; }
  .main-row > .el-col { padding: 0 !important; margin-bottom: 14px; }
  ::v-deep .panel-card > .el-card__header { padding: 16px; }
  .card-icon { width: 36px; height: 36px; }
  .sport-checkin .checkin-button.el-button { min-height: 44px; padding: 0 16px; }

  .calendar-legend { padding: 12px 16px 0; }
  ::v-deep .calendar-card .el-calendar__header { padding: 16px 14px 8px; }
  ::v-deep .calendar-card .el-calendar__body { padding: 4px 8px 10px; }
  ::v-deep .calendar-card .el-calendar-table .el-calendar-day { height: 58px; padding: 3px; }
  ::v-deep .calendar-card .el-calendar-table thead th { padding: 8px 0; }
  .calendar-cell { gap: 2px; }
  .day-num { width: 30px; height: 30px; border-radius: 50%; }

  ::v-deep .sport-dialog {
    display: flex;
    width: calc(100% - 28px) !important;
    max-height: calc(100vh - 32px);
    max-height: calc(100dvh - 32px);
    margin: 16px auto !important;
    flex-direction: column;
    border-radius: 12px;
  }
  ::v-deep .sport-dialog .el-dialog__header { padding: 20px 20px 14px; }
  ::v-deep .sport-dialog .el-dialog__body { overflow-y: auto; padding: 20px; }
  ::v-deep .sport-dialog .el-dialog__footer { padding: 14px 20px 18px; }
  ::v-deep .sport-dialog .el-form-item__label { float: none; width: auto !important; padding: 0 0 8px; line-height: 1.4; text-align: left; }
  ::v-deep .sport-dialog .el-form-item__content { margin-left: 0 !important; }
  ::v-deep .sport-dialog .el-form-item { margin-bottom: 18px; }
  ::v-deep .sport-dialog .el-input__inner { height: 44px; line-height: 44px; font-size: 16px; }
  ::v-deep .sport-dialog .el-input-number { line-height: 42px; }
  ::v-deep .sport-dialog .el-input-number__decrease,
  ::v-deep .sport-dialog .el-input-number__increase { height: 42px; line-height: 42px; }
  .dialog-footer .el-button { flex: 1; min-height: 44px; }
}

@media (max-width: 374px) {
  .sport-checkin .header-inner { padding-right: 16px; padding-left: 16px; }
  .sport-checkin .page-body { padding-right: 12px; padding-left: 12px; }
  ::v-deep .stat-card .el-card__body { padding: 12px; }
  .stat-label { font-size: 12px; }
  .stat-value { font-size: 24px; }
  .stat-top > i { top: 12px; right: 12px; width: 24px; height: 24px; font-size: 12px; }
  .card-header { gap: 10px; }
  .card-title-wrap { gap: 8px; }
  .sport-checkin .checkin-button.el-button { padding: 0 12px; }
}

@media (prefers-reduced-motion: reduce) {
  .sport-checkin *,
  .sport-checkin *::before,
  .sport-checkin *::after {
    scroll-behavior: auto !important;
    animation: none !important;
    transition: none !important;
  }
}
</style>

