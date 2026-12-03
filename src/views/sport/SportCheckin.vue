<template>
  <div class="sport-checkin work-page">
    <header class="page-header">
      <div class="header-track" aria-hidden="true"></div>
      <div class="header-word" aria-hidden="true">MOVE</div>
      <div class="header-inner">
        <div class="header-main">
          <div class="header-title">
            <span class="brand-mark"><i class="el-icon-trophy" /></span>
            <div>
              <span class="brand-eyebrow">DAILY MOVEMENT</span>
              <h1>运动打卡</h1>
            </div>
          </div>
        </div>
      </div>
    </header>

    <main class="page-body">
      <!-- 统计卡片 -->
      <el-row :gutter="18" class="stats-row">
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <div class="stat-top"><span class="stat-label">连续打卡</span><i class="el-icon-lightning" /></div>
            <div class="stat-value">{{ stats.streakDays }}<span class="stat-unit">天</span></div>
            <p class="stat-caption">每一份坚持都算数</p>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <div class="stat-top"><span class="stat-label">本周打卡</span><i class="el-icon-date" /></div>
            <div class="stat-value">{{ stats.weekDays }}<span class="stat-unit">天</span></div>
            <div class="stat-progress"><span :style="{ width: weekPercent + '%' }" /></div>
            <p class="stat-caption">周目标 {{ weekGoalDays }} 天 · 已完成 {{ weekPercent }}%</p>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <div class="stat-top"><span class="stat-label">本月打卡</span><i class="el-icon-data-analysis" /></div>
            <div class="stat-value">{{ stats.monthDays }}<span class="stat-unit">天</span></div>
            <div class="stat-progress"><span :style="{ width: monthPercent + '%' }" /></div>
            <p class="stat-caption">月目标 {{ monthGoalDays }} 天 · 已完成 {{ monthPercent }}%</p>
          </el-card>
        </el-col>
        <el-col :xs="12" :sm="12" :md="6">
          <el-card shadow="never" class="stat-card">
            <div class="stat-top"><span class="stat-label">累计时长</span><i class="el-icon-time" /></div>
            <div class="stat-value">{{ stats.totalDuration }}<span class="stat-unit">分钟</span></div>
            <p class="stat-caption">时间见证每一点改变</p>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="main-row">
        <!-- 日历 -->
        <el-col :xs="24" :md="14">
          <el-card shadow="never" class="panel-card calendar-card">
            <div slot="header" class="card-header">
              <div class="card-title-wrap">
                <span class="card-icon"><i class="el-icon-date" /></span>
                <div><span class="section-kicker">CALENDAR</span><h3>打卡日历</h3></div>
              </div>
              <el-button
                class="checkin-button"
                :type="todayChecked ? 'success' : 'primary'"
                :icon="todayChecked ? 'el-icon-check' : 'el-icon-plus'"
                @click="openAdd"
              >
                {{ todayChecked ? '今日已完成' : '立即打卡' }}
              </el-button>
            </div>
            <div class="calendar-legend"><span><i></i> 已完成运动打卡</span><small>点击日期可切换月份</small></div>
            <el-calendar v-model="calendarDate">
              <template slot="dateCell" slot-scope="{ data }">
                <div class="calendar-cell" :class="{ 'is-checked': isChecked(data.day) }">
                  <div class="day-num">{{ Number(data.day.split('-')[2]) }}</div>
                  <i v-if="isChecked(data.day)" class="check-icon" :class="dayIcon(data.day)" />
                </div>
              </template>
            </el-calendar>
          </el-card>
        </el-col>

        <!-- 打卡记录 -->
        <el-col :xs="24" :md="10">
          <el-card shadow="never" class="panel-card records-card">
            <div slot="header" class="card-header records-header">
              <div class="card-title-wrap">
                <span class="card-icon"><i class="el-icon-document" /></span>
                <div><span class="section-kicker">ACTIVITIES</span><h3>打卡记录</h3></div>
              </div>
              <el-date-picker
                v-model="dateRange"
                class="date-filter"
                popper-class="sport-date-range-popper"
                type="daterange"
                size="small"
                value-format="yyyy-MM-dd"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                unlink-panels
                @change="loadList"
              />
            </div>
            <el-table
              v-loading="listLoading"
              class="desktop-record-table"
              :data="tableData"
              stripe
              size="small"
              style="width: 100%;"
              empty-text="暂无打卡记录"
              max-height="560"
            >
              <el-table-column prop="checkinDate" label="日期" width="100" />
              <el-table-column label="类型" width="110">
                <template slot-scope="scope">
                  <span class="type-cell"><i :class="typeIcon(scope.row.sportTypeCode)" />{{ typeName(scope.row.sportTypeCode) }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="sportDuration" label="时长" width="70">
                <template slot-scope="scope">
                  <span v-if="scope.row.sportDuration != null">{{ scope.row.sportDuration }}′</span>
                  <span v-else>-</span>
                </template>
              </el-table-column>
            </el-table>

            <!-- 手机端使用卡片列表，避免表格横向滚动 -->
            <div v-loading="listLoading" class="mobile-record-list">
              <article v-for="row in tableData" :key="row.id" class="record-item">
                <div class="record-main">
                  <div class="record-heading">
                    <div class="record-title">
                      <span class="record-type-icon"><i :class="typeIcon(row.sportTypeCode)" /></span>
                      <div>
                        <time :datetime="row.checkinDate">{{ row.checkinDate }}</time>
                        <h4>{{ typeName(row.sportTypeCode) }}</h4>
                      </div>
                    </div>
                    <span v-if="row.sportDuration != null" class="duration-badge"><i class="el-icon-time" /> {{ row.sportDuration }} 分钟</span>
                  </div>
                </div>
              </article>
              <div v-if="!tableData.length" class="mobile-empty">
                <i class="el-icon-document" />
                <strong>暂无打卡记录</strong>
                <span>完成一次运动，来留下今天的足迹吧</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </main>

    <!-- 打卡弹窗 -->
    <el-dialog
      title="立即打卡"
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
        <el-form-item label="时长（分）">
          <el-input-number v-model="form.sportDuration" :min="0" :max="1440" style="width: 100%;" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button class="dialog-submit" type="primary" :loading="submitting" @click="handleSubmit">提交打卡</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  addCheckin,
  listCheckin,
  getCalendar,
  getStats,
  getSportTypes
} from '../../api/sportCheckin';

const SPORT_ICONS = {
  run: 'el-icon-position',
  walk: 'el-icon-guide',
  cycle: 'el-icon-bicycle',
  strength: 'el-icon-basketball',
  'jump-rope': 'el-icon-connection',
  yoga: 'el-icon-sunny',
  swim: 'el-icon-hot-water',
  badminton: 'el-icon-football',
  other: 'el-icon-more'
};

const WEEK_GOAL_DAYS = 5;
const MONTH_GOAL_DAYS = 15;

export default {
  name: 'SportCheckin',
  data() {
    const today = new Date();
    return {
      weekGoalDays: WEEK_GOAL_DAYS,
      monthGoalDays: MONTH_GOAL_DAYS,
      stats: { streakDays: 0, weekDays: 0, monthDays: 0, totalDuration: 0 },
      calendarDate: today,
      checkedDays: [],
      todayChecked: false,
      tableData: [],
      listLoading: false,
      dateRange: null,
      dialogVisible: false,
      submitting: false,
      sportTypes: [],
      form: {
        checkinDate: '',
        sportTypeCode: '',
        sportDuration: null
      },
      rules: {
        checkinDate: [{ required: true, message: '请选择打卡日期', trigger: 'change' }],
        sportTypeCode: [{ required: true, message: '请选择运动类型', trigger: 'change' }]
      },
      pickerOptions: {
        disabledDate(time) {
          const now = new Date();
          const pad = n => String(n).padStart(2, '0');
          const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
          const timeStr = `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
          return timeStr !== todayStr;
        }
      }
    };
  },
  watch: {
    calendarDate(val) {
      this.loadCalendar();
    }
  },
  computed: {
    weekPercent() {
      return Math.min(100, Math.round(this.stats.weekDays / WEEK_GOAL_DAYS * 100));
    },
    monthPercent() {
      return Math.min(100, Math.round(this.stats.monthDays / MONTH_GOAL_DAYS * 100));
    }
  },
  created() {
    this.loadAll();
  },
  methods: {
    async loadAll() {
      await Promise.all([
        this.loadTypes(),
        this.loadStats(),
        this.loadCalendar(),
        this.loadList()
      ]);
    },
    async loadTypes() {
      try {
        const res = await getSportTypes();
        this.sportTypes = res.dataList || res.daoResult || [];
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadStats() {
      try {
        const res = await getStats();
        this.stats = res.daoResult || { streakDays: 0, weekDays: 0, monthDays: 0, totalDuration: 0 };
      } catch (e) { /* 拦截器已提示 */ }
    },
    async loadCalendar() {
      try {
        const month = this.formatMonth(this.calendarDate);
        const res = await getCalendar({ month });
        this.checkedDays = res.dataList || res.daoResult || [];
      } catch (e) { /* 拦截器已提示 */ }
      this.todayChecked = this.checkedDays.indexOf(this.formatDate(new Date())) > -1;
    },
    async loadList() {
      this.listLoading = true;
      try {
        const params = {};
        if (this.dateRange && this.dateRange.length === 2) {
          params.startDate = this.dateRange[0];
          params.endDate = this.dateRange[1];
        }
        const res = await listCheckin(params);
        this.tableData = res.dataList || [];
      } catch (e) {
        // 拦截器已提示
      } finally {
        this.listLoading = false;
      }
    },
    isChecked(day) {
      return this.checkedDays.indexOf(day) > -1;
    },
    typeName(code) {
      const item = this.sportTypes.find(t => t.code === code);
      return item ? item.name : code;
    },
    typeIcon(code) {
      return SPORT_ICONS[code] || SPORT_ICONS.other;
    },
    dayIcon(day) {
      const row = this.tableData.find(r => r.checkinDate === day);
      return row ? this.typeIcon(row.sportTypeCode) : 'el-icon-check';
    },
    async refreshAll() {
      await Promise.all([this.loadStats(), this.loadCalendar(), this.loadList()]);
    },
    formatMonth(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    },
    formatDate(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    },
    openAdd() {
      if (this.todayChecked) {
        this.$message.info('今天已经打卡啦，明天继续坚持');
        return;
      }
      this.form = {
        checkinDate: this.formatDate(new Date()),
        sportTypeCode: '',
        sportDuration: null
      };
      this.dialogVisible = true;
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate();
      });
    },
    handleSubmit() {
      this.$refs.form.validate(async valid => {
        if (!valid) return;
        this.submitting = true;
        try {
          await addCheckin({
            checkinDate: this.form.checkinDate,
            sportTypeCode: this.form.sportTypeCode,
            sportDuration: this.form.sportDuration
          });
          this.$message.success('打卡成功');
          this.dialogVisible = false;
          await this.refreshAll();
        } catch (e) {
          // 拦截器已提示
        } finally {
          this.submitting = false;
        }
      });
    }
  }
};
</script>

<style scoped>
.sport-checkin {
  --sport-bg: #f4f5ef;
  --sport-surface: #ffffff;
  --sport-ink: #173f35;
  --sport-text: #263b35;
  --sport-muted: #62716b;
  --sport-line: #e2e7df;
  --sport-soft: #edf2e9;
  --sport-stripe: #fafbf8;
  --sport-accent: #d9f99d;
  --sport-accent-strong: #bde76d;
  --sport-header: #123d32;
  --sport-header-deep: #0c2e26;
  --sport-on-dark: #f6f8f2;
  --sport-danger: #c74848;
  --sport-shadow: 0 8px 28px rgba(23, 63, 53, 0.08);
  --sport-shadow-hover: 0 18px 40px rgba(23, 63, 53, 0.12);
  --sport-radius: 18px;
  --font-display: 'Bahnschrift', 'DIN Alternate', 'Avenir Next', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --font-body: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  min-height: 100vh;
  overflow-x: hidden;
  color: var(--sport-text);
  background:
    radial-gradient(circle at 8% 36%, rgba(217, 249, 157, 0.22), transparent 24rem),
    radial-gradient(circle at 94% 78%, rgba(23, 63, 53, 0.06), transparent 28rem),
    var(--sport-bg);
  font-family: var(--font-body);
  -webkit-font-smoothing: antialiased;
}

.sport-checkin .page-header {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  padding: 0;
  color: var(--sport-on-dark);
  background:
    radial-gradient(circle at 82% 28%, rgba(217, 249, 157, 0.13), transparent 20rem),
    linear-gradient(125deg, var(--sport-header-deep), var(--sport-header));
  box-shadow: none;
}

.header-track {
  position: absolute;
  z-index: -1;
  top: 24px;
  right: -12%;
  width: 68%;
  height: 260px;
  border: 1px solid rgba(217, 249, 157, 0.22);
  border-radius: 50%;
  opacity: 0.7;
  transform: rotate(-9deg);
  background: repeating-linear-gradient(
    0deg,
    transparent 0,
    transparent 39px,
    rgba(217, 249, 157, 0.12) 40px,
    transparent 41px
  );
}

.header-word {
  position: absolute;
  z-index: -1;
  right: 2%;
  bottom: -36px;
  color: transparent;
  font-family: var(--font-display);
  font-size: 190px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.06em;
  -webkit-text-stroke: 1px rgba(246, 248, 242, 0.08);
  user-select: none;
}

.sport-checkin .header-inner {
  position: relative;
  max-width: 1240px;
  height: auto;
  margin: 0 auto;
  padding: 24px 32px 56px;
  display: block;
  box-sizing: border-box;
}

.header-main,
.header-title,
.stat-top,
.card-header,
.card-title-wrap,
.record-heading {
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
  width: 46px;
  height: 46px;
  place-items: center;
  color: var(--sport-header);
  background: var(--sport-accent);
  border-radius: 14px 14px 14px 4px;
  font-size: 22px;
  transform: rotate(-4deg);
}

.brand-eyebrow,
.section-kicker {
  font-family: var(--font-display);
  letter-spacing: 0.14em;
}

.brand-eyebrow {
  display: block;
  margin-bottom: 3px;
  color: rgba(246, 248, 242, 0.62);
  font-size: 10px;
  font-weight: 600;
}

.header-title h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.sport-checkin .page-body {
  position: relative;
  z-index: 2;
  max-width: 1240px;
  margin: -40px auto 0;
  padding: 0 32px 40px;
  box-sizing: border-box;
}

.stats-row {
  margin-bottom: 2px;
}

.stats-row .el-col {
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
  min-height: 142px;
  transition: transform 180ms ease-out, box-shadow 180ms ease-out;
}

.stats-row .el-col:first-child .stat-card {
  border-color: var(--sport-accent);
  background: var(--sport-accent);
}

::v-deep .stat-card .el-card__body {
  padding: 20px 22px;
}

.stat-top {
  justify-content: space-between;
  gap: 12px;
}

.stat-top > i {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  color: var(--sport-ink);
  background: var(--sport-soft);
  border-radius: 10px;
  font-size: 16px;
}

.stats-row .el-col:first-child .stat-top > i {
  background: rgba(23, 63, 53, 0.09);
}

.stat-label {
  color: var(--sport-muted);
  font-size: 13px;
  font-weight: 500;
}

.stats-row .el-col:first-child .stat-label,
.stats-row .el-col:first-child .stat-caption {
  color: rgba(23, 63, 53, 0.72);
}

.stat-value {
  display: flex;
  align-items: baseline;
  gap: 7px;
  margin-top: 9px;
  overflow-wrap: anywhere;
  color: var(--sport-ink);
  font-family: var(--font-display);
  font-size: 36px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}

.stat-unit {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0;
}

.stat-caption {
  margin: 7px 0 0;
  color: var(--sport-muted);
  font-size: 11px;
  line-height: 1.5;
}

.stat-progress {
  height: 5px;
  margin-top: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--sport-soft);
}

.stat-progress > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--sport-accent-strong), var(--sport-ink));
  transition: width 600ms cubic-bezier(0.16, 1, 0.3, 1);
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
  padding: 20px 22px;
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
  width: 40px;
  height: 40px;
  place-items: center;
  color: var(--sport-ink);
  background: var(--sport-soft);
  border-radius: 12px;
  font-size: 18px;
}

.section-kicker {
  display: block;
  margin-bottom: 2px;
  color: var(--sport-muted);
  font-size: 9px;
  font-weight: 600;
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
  min-height: 42px;
  padding: 0 20px;
  color: var(--sport-header-deep);
  border-color: var(--sport-accent);
  border-radius: 12px;
  background: var(--sport-accent);
  font-weight: 600;
  transition: background-color 180ms ease-out, border-color 180ms ease-out, transform 180ms ease-out;
}

.sport-checkin .checkin-button.el-button:hover,
.sport-checkin .checkin-button.el-button:focus,
.sport-checkin .dialog-submit.el-button:hover,
.sport-checkin .dialog-submit.el-button:focus {
  color: var(--sport-header-deep);
  border-color: var(--sport-accent-strong);
  background: var(--sport-accent-strong);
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

/* 列表里的运动类型图标 */
.type-cell {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.type-cell > i {
  display: grid;
  width: 26px;
  height: 26px;
  place-items: center;
  color: var(--sport-ink);
  background: var(--sport-soft);
  border-radius: 8px;
  font-size: 14px;
}

.record-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.record-type-icon {
  display: grid;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  place-items: center;
  color: var(--sport-header-deep);
  background: var(--sport-accent);
  border-radius: 12px 12px 12px 4px;
  font-size: 18px;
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

::v-deep .calendar-card .el-calendar__title {
  color: var(--sport-ink);
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
}

::v-deep .calendar-card .el-calendar__button-group .el-button {
  min-height: 34px;
  color: var(--sport-text);
  border-color: var(--sport-line);
  background: var(--sport-surface);
}

::v-deep .calendar-card .el-calendar__button-group .el-button:hover,
::v-deep .calendar-card .el-calendar__button-group .el-button:focus {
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
  height: 66px;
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
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  flex-direction: column;
}

.day-num {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 10px;
  color: var(--sport-text);
  font-family: var(--font-display);
  font-size: 14px;
  transition: color 160ms ease-out, background-color 160ms ease-out, transform 160ms ease-out;
}

.calendar-cell.is-checked .day-num {
  color: var(--sport-header-deep);
  background: var(--sport-accent);
  box-shadow: 0 4px 10px rgba(103, 129, 53, 0.16);
  font-weight: 600;
  transform: rotate(-3deg);
}

.check-icon {
  position: absolute;
  bottom: 3px;
  color: var(--sport-ink);
  font-size: 12px;
  animation: sport-pop 420ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes sport-pop {
  from { opacity: 0; transform: scale(0); }
  to { opacity: 1; transform: scale(1); }
}

.records-header {
  align-items: flex-start;
  flex-direction: column;
}

.date-filter {
  width: 100%;
}

::v-deep .records-card .el-card__body {
  padding: 0 0 12px;
}

::v-deep .date-filter.el-range-editor.el-input__inner {
  border-color: var(--sport-line);
  border-radius: 10px;
  background: var(--sport-bg);
}

::v-deep .date-filter .el-range-input {
  color: var(--sport-text);
  background: transparent;
  font-size: 12px;
}

::v-deep .desktop-record-table {
  color: var(--sport-text);
  background: var(--sport-surface);
}

::v-deep .desktop-record-table th.el-table__cell {
  padding: 10px 0;
  color: var(--sport-muted);
  border-bottom-color: var(--sport-line);
  background: var(--sport-bg);
  font-size: 12px;
  font-weight: 500;
}

::v-deep .desktop-record-table td.el-table__cell {
  padding: 11px 0;
  border-bottom-color: var(--sport-line);
}

::v-deep .desktop-record-table .el-table__row--striped td.el-table__cell {
  background: var(--sport-stripe);
}

::v-deep .desktop-record-table .el-table__body tr:hover > td.el-table__cell {
  background: var(--sport-soft);
}

::v-deep .desktop-record-table .el-button--text {
  min-width: 42px;
  min-height: 36px;
  color: var(--sport-ink);
}

.mobile-record-list {
  display: none;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.dialog-footer .el-button {
  min-height: 42px;
  margin: 0;
  padding: 0 20px;
  border-radius: 12px;
}

::v-deep .sport-dialog {
  overflow: hidden;
  border-radius: 20px;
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

::v-deep .sport-dialog .el-input__inner,
::v-deep .sport-dialog .el-textarea__inner {
  border-color: var(--sport-line);
  border-radius: 10px;
}

::v-deep .sport-dialog .el-input__inner:focus,
::v-deep .sport-dialog .el-textarea__inner:focus {
  border-color: var(--sport-ink);
}

.sport-checkin .el-button:focus-visible {
  outline: 2px solid var(--sport-accent-strong);
  outline-offset: 3px;
}

@keyframes sport-rise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (hover: hover) {
  .stat-card:hover {
    box-shadow: var(--sport-shadow-hover);
    transform: translateY(-4px);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .stats-row .el-col,
  .main-row > .el-col {
    animation: sport-rise 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .stats-row .el-col:nth-child(1) { animation-delay: 120ms; }
  .stats-row .el-col:nth-child(2) { animation-delay: 180ms; }
  .stats-row .el-col:nth-child(3) { animation-delay: 240ms; }
  .stats-row .el-col:nth-child(4) { animation-delay: 300ms; }
  .main-row > .el-col:nth-child(1) { animation-delay: 340ms; }
  .main-row > .el-col:nth-child(2) { animation-delay: 400ms; }
}

@media (max-width: 991px) {
  .main-row > .el-col { width: 100%; }
  ::v-deep .desktop-record-table { display: table; }
}

@media (max-width: 768px) {
  .sport-checkin .header-inner {
    padding: 18px 20px 50px;
  }

  .header-word {
    right: -24px;
    bottom: -12px;
    font-size: 112px;
  }

  .header-track {
    right: -42%;
    width: 120%;
  }

  .brand-mark {
    width: 42px;
    height: 42px;
  }

  .sport-checkin .page-body {
    margin-top: -32px;
    padding: 0 16px 28px;
  }

  .stats-row { margin-right: -6px !important; margin-left: -6px !important; }
  .stats-row .el-col { padding-right: 6px !important; padding-left: 6px !important; margin-bottom: 12px; }
  .stat-card { min-height: 126px; }
  ::v-deep .stat-card .el-card__body { padding: 16px; }
  .stat-value { gap: 5px; font-size: 29px; }
  .stat-caption { font-size: 10px; }
  .stat-progress { height: 4px; margin-top: 8px; }
  .stat-top > i { width: 30px; height: 30px; }

  .main-row { margin-right: 0 !important; margin-left: 0 !important; }
  .main-row > .el-col { padding: 0 !important; margin-bottom: 14px; }
  ::v-deep .panel-card > .el-card__header { padding: 16px; }
  .card-icon { width: 36px; height: 36px; }
  .sport-checkin .checkin-button.el-button { min-height: 44px; padding: 0 16px; }

  .calendar-legend { padding: 12px 16px 0; }
  .calendar-legend small { display: none; }
  ::v-deep .calendar-card .el-calendar__header { padding: 16px 14px 8px; }
  ::v-deep .calendar-card .el-calendar__body { padding: 4px 8px 10px; }
  ::v-deep .calendar-card .el-calendar-table .el-calendar-day { height: 52px; padding: 3px; }
  ::v-deep .calendar-card .el-calendar-table thead th { padding: 8px 0; }
  .day-num { width: 30px; height: 30px; border-radius: 9px; }
  .check-icon { bottom: 0; font-size: 10px; }

  ::v-deep .desktop-record-table { display: none; }
  .mobile-record-list { display: block; min-height: 150px; padding: 4px 16px 12px; }
  .record-item {
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 0;
    border-bottom: 1px solid var(--sport-line);
  }
  .record-item:last-of-type { border-bottom: 0; }
  .record-main { min-width: 0; flex: 1; }
  .record-heading { align-items: flex-start; justify-content: space-between; gap: 8px; }
  .record-heading time { display: block; color: var(--sport-muted); font-family: var(--font-display); font-size: 11px; }
  .record-heading h4 { margin: 4px 0 0; color: var(--sport-ink); font-size: 16px; font-weight: 600; }
  .duration-badge {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    gap: 4px;
    padding: 5px 8px;
    color: var(--sport-ink);
    background: var(--sport-soft);
    border-radius: 8px;
    font-size: 11px;
  }
  .mobile-empty { display: flex; align-items: center; justify-content: center; min-height: 210px; flex-direction: column; color: var(--sport-muted); }
  .mobile-empty > i { margin-bottom: 12px; color: var(--sport-accent-strong); font-size: 34px; }
  .mobile-empty strong { color: var(--sport-text); font-size: 14px; }
  .mobile-empty span { margin-top: 7px; font-size: 11px; }

  ::v-deep .sport-dialog {
    display: flex;
    width: calc(100% - 28px) !important;
    max-height: calc(100vh - 32px);
    max-height: calc(100dvh - 32px);
    margin: 16px auto !important;
    flex-direction: column;
    border-radius: 18px;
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
  ::v-deep .stat-card .el-card__body { padding: 14px 12px; }
  .stat-label { font-size: 12px; }
  .stat-value { font-size: 26px; }
  .card-header { gap: 10px; }
  .card-title-wrap { gap: 8px; }
  .sport-checkin .checkin-button.el-button { padding: 0 12px; }
  .record-item { gap: 6px; }
  .duration-badge { padding: 4px 6px; }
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

<!-- 日期面板挂载到 body，移动端单列显示，避免超出屏幕 -->
<style>
@media (max-width: 768px) {
  .sport-date-range-popper.el-date-range-picker {
    width: calc(100vw - 24px) !important;
  }
  .sport-date-range-popper .el-picker-panel__body {
    min-width: 0;
  }
  .sport-date-range-popper .el-date-range-picker__content {
    width: 100%;
    padding: 12px;
  }
  .sport-date-range-popper .el-date-range-picker__content.is-left {
    border-right: 0;
  }
  .sport-date-range-popper .el-date-range-picker__content.is-right {
    display: none;
  }
  .sport-date-range-popper .el-date-range-picker__header div {
    margin-right: 42px;
    margin-left: 42px;
    font-size: 14px;
  }
}
</style>
