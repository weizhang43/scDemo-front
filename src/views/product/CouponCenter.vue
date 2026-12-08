<template>
  <div class="coupon-center">
    <el-card>
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">领券中心</span>
        </div>
        <el-radio-group v-model="activeTab" size="small">
          <el-radio-button label="center">可领取</el-radio-button>
          <el-radio-button label="mine">我的券</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 可领取 -->
      <div v-if="activeTab === 'center'" v-loading="loading" class="coupon-grid">
        <div v-for="tpl in templates" :key="tpl.id" class="coupon-item" :class="{ disabled: tpl.claimed || soldOut(tpl) }">
          <div class="coupon-left">
            <div class="coupon-value">
              <template v-if="tpl.type === 1">
                <span class="currency">¥</span>{{ num(tpl.offAmount) }}
              </template>
              <template v-else>{{ rateText(tpl.discountRate) }}<span class="currency">折</span></template>
            </div>
            <div class="coupon-threshold">{{ thresholdText(tpl) }}</div>
          </div>
          <div class="coupon-mid">
            <div class="coupon-name">{{ tpl.name }}</div>
            <div class="coupon-time">{{ formatTime(tpl.validStart) }} ~ {{ formatTime(tpl.validEnd) }}</div>
            <div class="coupon-remain">剩余 {{ tpl.redisRemain == null ? tpl.remainCount : tpl.redisRemain }} 张</div>
          </div>
          <div class="coupon-right">
            <el-button
              v-if="tpl.claimed"
              size="small"
              round
              disabled
            >已领取</el-button>
            <el-button
              v-else-if="soldOut(tpl)"
              size="small"
              round
              disabled
            >{{ unavailableText(tpl) }}</el-button>
            <el-button
              v-else
              type="primary"
              size="small"
              round
              :loading="claimingId === tpl.id"
              @click="handleClaim(tpl)"
            >立即领取</el-button>
          </div>
        </div>
        <el-empty v-if="!loading && templates.length === 0" description="暂无可领取的优惠券" />
      </div>

      <!-- 我的券 -->
      <div v-else v-loading="loading" class="coupon-grid">
        <div v-for="item in mineList" :key="item.id" class="coupon-item" :class="{ disabled: isMineInvalid(item) }">
          <div class="coupon-left">
            <div class="coupon-value">
              <template v-if="item.type === 1">
                <span class="currency">¥</span>{{ num(item.offAmount) }}
              </template>
              <template v-else>{{ rateText(item.discountRate) }}<span class="currency">折</span></template>
            </div>
            <div class="coupon-threshold">{{ thresholdText(item) }}</div>
          </div>
          <div class="coupon-mid">
            <div class="coupon-name">{{ item.name }}</div>
            <div class="coupon-time"><i class="el-icon-time" />{{ formatTime(item.validStart) }} ~ {{ formatTime(item.validEnd) }}</div>
            <div class="coupon-remain"><i class="el-icon-postcard" />领取于 {{ formatTime(item.claimTime) }}</div>
          </div>
          <div class="coupon-right">
            <span class="coupon-status" :class="'is-' + statusOf(item).type">{{ statusOf(item).label }}</span>
          </div>
        </div>
        <el-empty v-if="!loading && mineList.length === 0" description="还没有优惠券，去领券中心看看吧">
          <el-button type="primary" size="small" round @click="activeTab = 'center'">去领券</el-button>
        </el-empty>
      </div>
    </el-card>
  </div>
</template>

<script>
import { couponCenter, claimCoupon, myCoupons } from '../../api/coupon';
import { formatTime } from '../../utils/format';

const UC_STATUS = {
  0: { label: '未使用', type: 'success' },
  1: { label: '已锁定', type: 'warning' },
  2: { label: '已使用', type: 'info' },
  3: { label: '已过期', type: 'danger' }
};

export default {
  name: 'CouponCenter',
  data() {
    return {
      activeTab: 'center',
      loading: false,
      templates: [],
      mineList: [],
      claimingId: null
    };
  },
  watch: {
    activeTab() {
      this.refresh();
    }
  },
  created() {
    this.refresh();
  },
  methods: {
    formatTime,
    refresh() {
      if (this.activeTab === 'center') {
        this.fetchCenter();
      } else {
        this.fetchMine();
      }
    },
    fetchCenter() {
      this.loading = true;
      couponCenter()
        .then(res => { this.templates = res.dataList || []; })
        .finally(() => { this.loading = false; });
    },
    fetchMine() {
      this.loading = true;
      myCoupons()
        .then(res => { this.mineList = res.dataList || []; })
        .finally(() => { this.loading = false; });
    },
    /** 无余量、未到开始时间、已过结束时间都不可领取 */
    soldOut(tpl) {
      const remain = tpl.redisRemain == null ? tpl.remainCount : tpl.redisRemain;
      if (!remain || remain <= 0) return true;
      const now = Date.now();
      if (tpl.validStart && new Date(String(tpl.validStart).replace(/-/g, '/')).getTime() > now) return true;
      if (tpl.validEnd && new Date(String(tpl.validEnd).replace(/-/g, '/')).getTime() < now) return true;
      return false;
    },
    /** 券不可领的原因，用于按钮文案 */
    unavailableText(tpl) {
      const now = Date.now();
      if (tpl.validStart && new Date(String(tpl.validStart).replace(/-/g, '/')).getTime() > now) return '未开始';
      if (tpl.validEnd && new Date(String(tpl.validEnd).replace(/-/g, '/')).getTime() < now) return '已过期';
      return '已领完';
    },
    num(v) {
      return Number(v || 0).toFixed(2).replace(/\.00$/, '');
    },
    rateText(rate) {
      return (Number(rate || 0) * 10).toFixed(1).replace(/\.0$/, '');
    },
    thresholdText(tpl) {
      const t = Number(tpl.thresholdAmount || 0);
      return t > 0 ? `满 ${this.num(t)} 元可用` : '无门槛';
    },
    statusOf(row) {
      return UC_STATUS[row.status] || { label: '未知', type: 'info' };
    },
    /** 已使用 / 已过期的券灰化展示；已锁定（订单占用中）保持彩色 */
    isMineInvalid(row) {
      const status = Number(row.status);
      return status === 2 || status === 3;
    },
    handleClaim(tpl) {
      this.claimingId = tpl.id;
      claimCoupon(tpl.id)
        .then(() => {
          this.$message.success('领取成功');
          this.fetchCenter();
        })
        .finally(() => { this.claimingId = null; });
    }
  }
};
</script>

<style scoped>
.coupon-center { width: 100%; min-width: 0; }
.coupon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap: 16px; }
.coupon-item {
  display: flex; align-items: center; border-radius: var(--radius-md); overflow: hidden;
  background: var(--gradient-brand);
  color: #fff; padding: 16px; min-height: 92px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);
}
.coupon-item.disabled { filter: grayscale(0.7); opacity: 0.75; }
.coupon-left { flex: 0 0 110px; text-align: center; border-right: 1px dashed rgba(255,255,255,0.5); padding-right: 12px; }
.coupon-value { font-size: 28px; font-weight: 700; line-height: 1.2; }
.currency { font-size: 14px; margin: 0 2px; }
.coupon-threshold { font-size: 12px; opacity: 0.9; margin-top: 4px; }
.coupon-mid { flex: 1; padding: 0 14px; min-width: 0; }
.coupon-name { font-size: 15px; font-weight: 600; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.coupon-time { font-size: 12px; opacity: 0.85; }
.coupon-remain { font-size: 12px; opacity: 0.85; margin-top: 4px; }
.coupon-right { flex: 0 0 auto; }
/* 我的券：状态胶囊 + 信息行图标 */
.coupon-status { display: inline-block; padding: 5px 14px; border-radius: 999px; font-size: 12px; font-weight: 600; letter-spacing: 0.5px; background: rgba(255, 255, 255, 0.92); box-shadow: 0 2px 6px rgba(31, 45, 77, 0.12); white-space: nowrap; }
.coupon-status.is-success { color: #16a34a; }
.coupon-status.is-warning { color: #d97706; }
.coupon-status.is-info { color: #7183a2; }
.coupon-status.is-danger { color: #dc2626; }
.coupon-mid .coupon-time i, .coupon-mid .coupon-remain i { margin-right: 4px; font-size: 13px; vertical-align: -1px; }
/* 空态在网格中占满整行 */
.coupon-grid >>> .el-empty { grid-column: 1 / -1; }
@media (max-width: 600px) {
  .coupon-item { flex-wrap: wrap; gap: 12px; }
  .coupon-left { flex-basis: 78px; padding-right: 8px; }
  .coupon-value { font-size: 22px; }
  .coupon-mid { padding: 0; }
  .coupon-time { overflow-wrap: anywhere; }
  .coupon-right { width: 100%; text-align: right; }
  .coupon-center >>> .el-card__header .card-header { flex-wrap: wrap; gap: 8px; }
}
</style>
