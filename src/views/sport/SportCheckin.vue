<template>
  <div class="sport-checkin work-page">
    <div class="page-header">
      <div class="header-inner">
        <div class="header-title">
          <i class="el-icon-trophy" />
          运动打卡
        </div>
        <router-link to="/portal" class="back-link">
          <i class="el-icon-back" />
          返回首页
        </router-link>
      </div>
    </div>

    <div class="page-body">
      <!-- 统计卡片 -->
      <el-row :gutter="16" class="stats-row">
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-label">连续打卡</div>
            <div class="stat-value">{{ stats.streakDays }} <span class="stat-unit">天</span></div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-label">本周打卡</div>
            <div class="stat-value">{{ stats.weekDays }} <span class="stat-unit">天</span></div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-label">本月打卡</div>
            <div class="stat-value">{{ stats.monthDays }} <span class="stat-unit">天</span></div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-label">累计时长</div>
            <div class="stat-value">{{ stats.totalDuration }} <span class="stat-unit">分钟</span></div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="16" class="main-row">
        <!-- 日历 -->
        <el-col :span="14">
          <el-card>
            <div slot="header" class="card-header">
              <span><i class="el-icon-date" /> 打卡日历</span>
              <el-button type="primary" size="small" icon="el-icon-plus" @click="openAdd">立即打卡</el-button>
            </div>
            <el-calendar v-model="calendarDate">
              <template slot="dateCell" slot-scope="{ data }">
                <div class="calendar-cell" :class="{ 'is-checked': isChecked(data.day) }">
                  <div class="day-num">{{ Number(data.day.split('-')[2]) }}</div>
                  <div v-if="isChecked(data.day)" class="check-dot"></div>
                </div>
              </template>
            </el-calendar>
          </el-card>
        </el-col>

        <!-- 打卡记录 -->
        <el-col :span="10">
          <el-card>
            <div slot="header" class="card-header">
              <span><i class="el-icon-document" /> 打卡记录</span>
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                size="small"
                value-format="yyyy-MM-dd"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                style="width: 240px;"
                @change="loadList"
              />
            </div>
            <el-table
              v-loading="listLoading"
              :data="tableData"
              border
              stripe
              size="small"
              style="width: 100%;"
              empty-text="暂无打卡记录"
              max-height="600"
            >
              <el-table-column prop="checkinDate" label="日期" width="100" />
              <el-table-column label="类型" width="90">
                <template slot-scope="scope">{{ typeName(scope.row.sportTypeCode) }}</template>
              </el-table-column>
              <el-table-column prop="sportDuration" label="时长" width="70">
                <template slot-scope="scope">
                  <span v-if="scope.row.sportDuration != null">{{ scope.row.sportDuration }}′</span>
                  <span v-else>-</span>
                </template>
              </el-table-column>
              <el-table-column prop="note" label="备注" min-width="120" show-overflow-tooltip />
              <el-table-column label="操作" width="110" fixed="right">
                <template slot-scope="scope">
                  <el-button type="text" size="mini" @click="openEdit(scope.row)">编辑</el-button>
                  <el-button type="text" size="mini" class="danger-btn" @click="handleDelete(scope.row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      :title="form.id ? '编辑打卡' : '立即打卡'"
      :visible.sync="dialogVisible"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form ref="form" :model="form" :rules="rules" label-width="90px" size="small">
        <el-form-item label="打卡日期" prop="checkinDate">
          <el-date-picker
            v-model="form.checkinDate"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="选择日期"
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
        <el-form-item label="备注">
          <el-input
            v-model="form.note"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="选填，最多 500 字"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="handleSubmit">提交</el-button>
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
  getSportTypes
} from '../../api/sportCheckin';

export default {
  name: 'SportCheckin',
  data() {
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    return {
      stats: { streakDays: 0, weekDays: 0, monthDays: 0, totalDuration: 0 },
      calendarDate: today,
      checkedDays: [],
      tableData: [],
      listLoading: false,
      dateRange: null,
      dialogVisible: false,
      submitting: false,
      sportTypes: [],
      form: {
        id: null,
        checkinDate: '',
        sportTypeCode: '',
        sportDuration: null,
        note: ''
      },
      rules: {
        checkinDate: [{ required: true, message: '请选择打卡日期', trigger: 'change' }],
        sportTypeCode: [{ required: true, message: '请选择运动类型', trigger: 'change' }]
      },
      pickerOptions: {
        disabledDate(time) {
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          sevenDaysAgo.setHours(0, 0, 0, 0);
          return time.getTime() > today.getTime() || time.getTime() < sevenDaysAgo.getTime();
        }
      }
    };
  },
  watch: {
    calendarDate(val) {
      this.loadCalendar();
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
      this.form = {
        id: null,
        checkinDate: this.formatDate(new Date()),
        sportTypeCode: '',
        sportDuration: null,
        note: ''
      };
      this.dialogVisible = true;
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate();
      });
    },
    openEdit(row) {
      this.form = {
        id: row.id,
        checkinDate: row.checkinDate,
        sportTypeCode: row.sportTypeCode,
        sportDuration: row.sportDuration,
        note: row.note || ''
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
          const payload = {
            id: this.form.id,
            checkinDate: this.form.checkinDate,
            sportTypeCode: this.form.sportTypeCode,
            sportDuration: this.form.sportDuration,
            note: this.form.note
          };
          if (this.form.id) {
            await updateCheckin(payload);
            this.$message.success('修改成功');
          } else {
            await addCheckin(payload);
            this.$message.success('打卡成功');
          }
          this.dialogVisible = false;
          await Promise.all([this.loadStats(), this.loadCalendar(), this.loadList()]);
        } catch (e) {
          // 拦截器已提示
        } finally {
          this.submitting = false;
        }
      });
    },
    handleDelete(row) {
      this.$confirm('确认删除该条打卡记录吗？', '提示', {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(async () => {
        try {
          await deleteCheckin(row.id);
          this.$message.success('已删除');
          await Promise.all([this.loadStats(), this.loadCalendar(), this.loadList()]);
        } catch (e) { /* 拦截器已提示 */ }
      }).catch(() => {});
    }
  }
};
</script>

<style scoped>
.sport-checkin {
  min-height: 100vh;
  background: #f5f7fb;
}

.page-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 18px 0;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-title {
  font-size: 20px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
}

.back-link {
  color: rgba(255, 255, 255, 0.9);
  text-decoration: none;
  font-size: 14px;
  transition: color 0.2s;
}

.back-link:hover {
  color: #fff;
}

.page-body {
  max-width: 1400px;
  margin: 20px auto;
  padding: 0 20px;
}

.stats-row {
  margin-bottom: 16px;
}

.stat-card {
  text-align: center;
  padding: 8px 0;
}

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #667eea;
}

.stat-unit {
  font-size: 14px;
  color: #909399;
  margin-left: 2px;
}

.main-row {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.card-header i {
  margin-right: 6px;
}

/* 日历单元格 */
.calendar-cell {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}

.day-num {
  font-size: 14px;
}

.check-dot {
  position: absolute;
  bottom: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #67c23a;
}

.calendar-cell.is-checked .day-num {
  color: #67c23a;
  font-weight: 600;
}

.danger-btn {
  color: #f56c6c;
}

.danger-btn:hover {
  color: #f78989;
}

/* 调整日历默认高度，避免过大 */
::v-deep .el-calendar__body {
  padding: 12px 20px 20px;
}

::v-deep .el-calendar-table .el-calendar-day {
  height: 60px;
  padding: 4px;
}
</style>
