<template>
  <div class="seckill-zone list-page">
    <el-card v-loading="loading">
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">限时秒杀</span>
          <span class="header-meta">{{ headerMeta }}</span>
        </div>
        <div class="header-actions">
          <el-button type="default" plain icon="el-icon-refresh" class="toolbar-action" @click="fetchData">刷新</el-button>
        </div>
      </div>

      <el-tabs v-model="activeTab" class="status-tabs pill-tabs" @tab-click="handleTabChange">
        <el-tab-pane label="进行中" name="running" />
        <el-tab-pane label="历史秒杀" name="history" />
        <el-tab-pane label="我的秒杀" name="my" />
      </el-tabs>

      <!-- 进行中 / 历史秒杀 -->
      <template v-if="activeTab !== 'my'">
        <el-row v-if="filteredList.length" :gutter="16">
        <el-col v-for="item in filteredList" :key="item.id" :xs="24" :sm="12" :md="8">
          <div class="seckill-card" :class="{ 'seckill-card--disabled': !isRunning(item) || item.remainStock <= 0 }">
            <div class="seckill-image-wrap">
              <el-image v-if="item.imageUrl" :src="item.imageUrl" fit="cover" class="seckill-image">
                <div slot="error" class="seckill-image-fallback"><i class="el-icon-picture-outline" /></div>
              </el-image>
              <div v-else class="seckill-image-fallback"><i class="el-icon-picture-outline" /></div>
              <div v-if="maskTextOf(item)" class="sold-out-mask">{{ maskTextOf(item) }}</div>
              <div class="phase-badge" :class="'phase-badge--' + phaseOf(item).key">{{ phaseOf(item).text }}</div>
            </div>

            <div class="seckill-body">
              <div class="seckill-name" :title="item.pName">{{ item.pName }}</div>
              <div class="seckill-price-row">
                <span class="seckill-price">¥ {{ item.seckillPrice }}</span>
                <span class="price-origin">¥ {{ item.price }}</span>
              </div>
              <el-progress
                :percentage="quotaPercent(item)"
                :show-text="false"
                :stroke-width="8"
                color="#f56c6c"
                class="quota-bar"
              />
              <div class="quota-text">
                <span>剩余 <b>{{ item.remainStock }}</b> / {{ item.seckillStock }} 份</span>
                <span class="countdown">{{ countdownOf(item) }}</span>
              </div>
              <el-button
                type="danger"
                size="small"
                class="grab-btn"
                :loading="grabbingId === item.id"
                :disabled="!isRunning(item) || item.remainStock <= 0"
                @click="openGrab(item)"
              >{{ grabButtonText(item) }}</el-button>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-empty v-else-if="!loading" description="暂无秒杀活动" />
      </template>

      <!-- 我的秒杀 -->
      <template v-else>
        <el-table v-loading="myLoading" :data="myRecords" border stripe style="width:100%;"
          :header-cell-style="{ background:'#f5f7fb', color:'#4a5568', fontWeight:600, textAlign:'center' }"
          :cell-style="{ textAlign:'center' }"
          empty-text="还没有秒杀记录，快去抢购吧">
          <el-table-column type="index" label="序号" width="70" align="center" :index="myIndexMethod" />
          <el-table-column label="商品" min-width="200" align="left">
            <template slot-scope="scope">{{ scope.row.pName || scope.row.productName || '-' }}</template>
          </el-table-column>
          <el-table-column label="下单人" width="120" align="center">
            <template slot-scope="scope">{{ scope.row.addPerson || '-' }}</template>
          </el-table-column>
          <el-table-column label="订单编号" min-width="180">
            <template slot-scope="scope">{{ scope.row.orderNo }}</template>
          </el-table-column>
          <el-table-column label="金额" width="120">
            <template slot-scope="scope">¥ {{ scope.row.orderAmount }}</template>
          </el-table-column>
          <el-table-column label="状态" width="120" align="center">
            <template slot-scope="scope">
              <el-tag :type="orderStatusTag(scope.row.orderStatus)" size="small" effect="light">
                {{ orderStatusText(scope.row.orderStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="下单时间" width="180">
            <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
          </el-table-column>
        </el-table>
        <div v-if="myTotal" class="pagination-wrap">
          <el-pagination background layout="total, prev, pager, next" :total="myTotal"
            :page-size="myPageSize" :current-page.sync="myPageNo" @current-change="loadMyRecords" />
        </div>
      </template>
    </el-card>

    <!-- 抢购确认 -->
    <el-dialog title="确认抢购" :visible.sync="grabVisible" width="480px" :close-on-click-modal="false">
      <el-form label-width="90px">
        <el-form-item label="商品">
          <span class="dialog-name">{{ current && current.pName }}</span>
        </el-form-item>
        <el-form-item label="秒杀价">
          <span class="seckill-price">¥ {{ current && current.seckillPrice }}</span>
          <span class="dialog-hint">每人限购 1 件</span>
        </el-form-item>
        <el-form-item label="收货地址">
          <el-select v-model="addressId" placeholder="请选择收货地址" :disabled="!addressList.length" style="width:100%;">
            <el-option
              v-for="addr in addressList"
              :key="addr.aId"
              :label="formatAddressLabel(addr)"
              :value="addr.aId"
            />
          </el-select>
          <el-button v-if="!addressList.length" type="warning" plain size="small" icon="el-icon-plus" class="action-add" @click="goAddress">暂无收货地址，去添加</el-button>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="grabVisible = false">取消</el-button>
        <el-button type="danger" :loading="grabbing" @click="submitGrab">立即抢购</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { activeSeckillList, historySeckillList, getMySeckillRecords } from '../../api/seckill';
import { seckill, seckillResult } from '../../api/order';
import { getMyAddressList } from '../../api/address';
import { formatTime } from '../../utils/format';

const ORDER_STATUS_MAP = { '-1': '已取消', '0': '待付款', '1': '已支付', '2': '已完成', '3': '已发货' };
const ORDER_STATUS_TAG = { '-1': 'info', '0': 'warning', '1': 'success', '2': '', '3': 'success' };

/** 结果轮询：秒杀是异步落库，PENDING 期间最多等这么久 */
const POLL_INTERVAL = 1000;
const POLL_MAX_TIMES = 15;

export default {
  name: 'SeckillZone',
  data() {
    return {
      list: [],
      historyList: [],
      historyLoading: false,
      historyLoaded: false,
      loading: false,
      now: Date.now(),
      tickTimer: null,
      addressList: [],
      addressId: null,
      grabVisible: false,
      grabbing: false,
      grabbingId: null,
      current: null,
      pollTimer: null,
      pollTimes: 0,
      pollChecking: false,
      pollGeneration: 0,
      dataRequest: 0,
      addressRequest: 0,
      grabRequest: 0,
      pendingGrab: null,
      grabSubmitting: false,
      pageActive: true,
      hasDeactivated: false,
      activeTab: 'running',
      myRecords: [],
      myLoading: false,
      myPageNo: 1,
      myPageSize: 10,
      myTotal: 0
    };
  },
  computed: {
    headerMeta() {
      if (this.activeTab === 'my') return '我参与的 ' + this.myTotal + ' 场';
      if (this.activeTab === 'history') return '共 ' + this.historyList.length + ' 场';
      return '共 ' + this.list.length + ' 场';
    },
    filteredList() {
      if (this.activeTab === 'running') {
        return this.list.filter(item => this.isRunning(item));
      }
      if (this.activeTab === 'history') {
        return this.historyList;
      }
      return this.list;
    }
  },
  created() {
    this.fetchData();
    this.loadAddresses();
    this.startClock();
  },
  activated() {
    if (!this.hasDeactivated) return;
    this.pageActive = true;
    this.startClock();
    this.fetchData();
    this.loadAddresses();
    if (this.pendingGrab) this.startPolling(this.pendingGrab.uId, this.pendingGrab.activityId);
    else if (this.grabbing && !this.grabSubmitting) this.finishGrab();
  },
  deactivated() {
    this.hasDeactivated = true;
    this.pageActive = false;
    this.dataRequest += 1;
    this.addressRequest += 1;
    this.loading = false;
    this.stopClock();
    this.stopPolling();
  },
  beforeDestroy() {
    this.pageActive = false;
    this.dataRequest += 1;
    this.addressRequest += 1;
    this.loading = false;
    this.stopClock();
    this.stopPolling();
    this.grabRequest += 1;
    this.grabSubmitting = false;
    this.pendingGrab = null;
  },
  methods: {
    formatTime,
    startClock() {
      this.now = Date.now();
      if (!this.tickTimer) this.tickTimer = setInterval(() => { this.now = Date.now(); }, 1000);
    },
    stopClock() {
      if (this.tickTimer) clearInterval(this.tickTimer);
      this.tickTimer = null;
    },
    fetchData() {
      this.loading = true;
      const request = ++this.dataRequest;
      activeSeckillList()
        .then(res => {
          if (this.pageActive && request === this.dataRequest) this.list = res.dataList || [];
        })
        .catch(() => {})
        .finally(() => { if (this.pageActive && request === this.dataRequest) this.loading = false; });
    },
    handleTabChange(tab) {
      if (tab.name === 'my' && !this.myRecords.length) this.loadMyRecords();
      if (tab.name === 'history' && !this.historyLoaded) this.loadHistory();
    },
    loadHistory() {
      this.historyLoading = true;
      const request = ++this.dataRequest;
      historySeckillList()
        .then(res => {
          this.historyLoaded = true;
          if (this.pageActive && request === this.dataRequest) {
            this.historyList = res.dataList || [];
          }
        })
        .catch(() => {
          this.historyLoaded = true;
          if (this.pageActive && request === this.dataRequest) this.historyList = [];
        })
        .finally(() => {
          if (this.pageActive && request === this.dataRequest) this.historyLoading = false;
        });
    },
    loadMyRecords() {
      this.myLoading = true;
      getMySeckillRecords({ pageNo: this.myPageNo, pageSize: this.myPageSize })
        .then(res => {
          const data = res.daoResult || {};
          this.myRecords = data.records || [];
          this.myTotal = Number(data.total) || 0;
        })
        .catch(() => {})
        .finally(() => { this.myLoading = false; });
    },
    myIndexMethod(index) {
      return (this.myPageNo - 1) * this.myPageSize + index + 1;
    },
    orderStatusText(status) { return ORDER_STATUS_MAP[status] || '未知'; },
    orderStatusTag(status) { return ORDER_STATUS_TAG[status] || 'info'; },
    loadAddresses() {
      const user = this.$store.state.userInfo || {};
      if (!user.uId) return;
      const request = ++this.addressRequest;
      getMyAddressList()
        .then(res => {
          if (!this.pageActive || request !== this.addressRequest) return;
          const list = res.dataList || [];
          this.addressList = Array.isArray(list) ? list : [];
          const def = this.addressList.find(a => a.isDefault === 1);
          if (!this.addressList.some(a => a.aId === this.addressId)) {
            this.addressId = def ? def.aId : (this.addressList[0] && this.addressList[0].aId) || null;
          }
        })
        .catch(() => { if (this.pageActive && request === this.addressRequest) this.addressList = []; });
    },
    formatAddressLabel(addr) {
      if (!addr) return '';
      const region = [addr.province, addr.city, addr.district].filter(v => v).join('');
      return `${addr.consignee} ${addr.phone} ${region}${addr.detail || ''}${addr.isDefault === 1 ? '（默认）' : ''}`;
    },
    /** 后端返回 'yyyy-MM-dd HH:mm:ss'，替换成 '/' 兼容 Safari 解析 */
    parseTime(s) {
      return new Date(String(s || '').replace(/-/g, '/')).getTime();
    },
    phaseOf(item) {
      if (this.now < this.parseTime(item.startTime)) return { key: 'upcoming', text: '未开始' };
      if (this.now > this.parseTime(item.endTime)) return { key: 'ended', text: '已结束' };
      return { key: 'running', text: '进行中' };
    },
    isRunning(item) {
      return this.phaseOf(item).key === 'running';
    },
    maskTextOf(item) {
      const phase = this.phaseOf(item).key;
      if (phase === 'ended') return '已结束';
      if (phase === 'running' && item.remainStock <= 0) return '已抢完';
      return '';
    },
    quotaPercent(item) {
      const total = Number(item.seckillStock) || 0;
      if (!total) return 0;
      const remain = Math.max(Number(item.remainStock) || 0, 0);
      return Math.round(remain / total * 100);
    },
    countdownOf(item) {
      const phase = this.phaseOf(item).key;
      if (phase === 'ended') return '活动已结束';
      const target = phase === 'upcoming' ? this.parseTime(item.startTime) : this.parseTime(item.endTime);
      const prefix = phase === 'upcoming' ? '距开始 ' : '距结束 ';
      let sec = Math.max(Math.floor((target - this.now) / 1000), 0);
      const d = Math.floor(sec / 86400);
      sec -= d * 86400;
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      const pad = n => String(n).padStart(2, '0');
      return prefix + (d > 0 ? `${d} 天 ` : '') + `${pad(h)}:${pad(m)}:${pad(s)}`;
    },
    grabButtonText(item) {
      const phase = this.phaseOf(item).key;
      if (phase === 'upcoming') return '即将开始';
      if (phase === 'ended') return '已结束';
      return item.remainStock <= 0 ? '已抢完' : '立即抢购';
    },
    openGrab(item) {
      this.current = item;
      this.grabVisible = true;
      if (!this.addressList.length) this.loadAddresses();
    },
    submitGrab() {
      if (this.grabbing) return;
      if (!this.addressId) {
        this.$message.warning('请选择收货地址');
        return;
      }
      const user = this.$store.state.userInfo || {};
      this.grabbing = true;
      this.grabSubmitting = true;
      this.grabbingId = this.current.id;
      const activityId = this.current.id;
      const request = ++this.grabRequest;
      seckill({
        activityId,
        addressId: this.addressId,
        addPerson: user.uName || user.realName || 'anonymous'
      })
        .then(res => {
          if (request !== this.grabRequest) return;
          this.grabSubmitting = false;
          const vo = res.daoResult || {};
          if (vo.status === 'FAILED') {
            if (this.pageActive) this.$message.error(vo.msg || '抢购失败');
            this.finishGrab();
            return;
          }
          this.grabVisible = false;
          this.pendingGrab = { uId: user.uId, activityId };
          if (!this.pageActive) return;
          this.$message.info('已抢到名额，正在生成订单…');
          this.startPolling(user.uId, activityId);
        })
        .catch(() => {
          if (request !== this.grabRequest) return;
          this.grabSubmitting = false;
          this.finishGrab();
        });
    },
    /** 秒杀是「预扣 → 入队 → 异步落库」，终态只能靠轮询 */
    startPolling(uId, activityId) {
      this.stopPolling();
      if (!this.pageActive) return;
      this.pendingGrab = { uId, activityId };
      this.pollTimes = 0;
      this.pollChecking = false;
      const generation = this.pollGeneration;
      this.pollTimer = setInterval(() => {
        if (!this.pageActive || generation !== this.pollGeneration || this.pollChecking) return;
        this.pollTimes += 1;
        if (this.pollTimes > POLL_MAX_TIMES) {
          this.stopPolling();
          this.pendingGrab = null;
          this.finishGrab();
          this.$message.warning('订单处理中，请稍后到订单列表查看');
          return;
        }
        this.pollChecking = true;
        seckillResult(activityId)
          .then(res => {
            if (!this.pageActive || generation !== this.pollGeneration) return;
            const vo = res.daoResult;
            if (!vo || vo.status === 'PENDING') return;
            this.stopPolling();
            this.pendingGrab = null;
            this.finishGrab();
            if (vo.status === 'SUCCESS') {
              const oid = vo.oid || vo.oId;
              this.$confirm(oid ? '秒杀成功，订单已生成，是否立即去支付？' : '秒杀成功，订单已生成，去订单列表查看？', '抢购成功', {
                confirmButtonText: oid ? '去支付' : '查看订单',
                cancelButtonText: oid ? '查看订单' : '稍后查看',
                type: 'success'
              })
                .then(() => { if (this.pageActive) this.$router.push(oid ? `/pay/${oid}` : '/my-orders'); })
                .catch(action => {
                  if (this.pageActive && oid && action === 'cancel') this.$router.push('/my-orders');
                });
            } else if (vo.status === 'FAILED') {
              this.$message.error(vo.msg || '秒杀失败');
            }
            this.fetchData();
          })
          .catch(() => {
            if (!this.pageActive || generation !== this.pollGeneration) return;
            this.stopPolling();
            this.pendingGrab = null;
            this.finishGrab();
          })
          .finally(() => { if (generation === this.pollGeneration) this.pollChecking = false; });
      }, POLL_INTERVAL);
    },
    stopPolling() {
      this.pollGeneration += 1;
      this.pollChecking = false;
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    },
    finishGrab() {
      this.grabbing = false;
      this.grabbingId = null;
    },
    goAddress() {
      const user = this.$store.state.userInfo || {};
      this.$router.push(`/user/${user.uId}/address`);
    }
  }
};
</script>

<style scoped>
.seckill-card {
  background: #fff;
  border: 1px solid #eef0f4;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 16px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.seckill-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 22px rgba(31, 41, 59, 0.1);
}
.seckill-card--disabled {
  opacity: 0.72;
}
.seckill-card--disabled:hover {
  transform: none;
  box-shadow: none;
}
.seckill-image-wrap {
  position: relative;
  width: 100%;
  height: 180px;
  background: #f7f8fb;
}
.seckill-image {
  width: 100%;
  height: 100%;
  display: block;
}
.seckill-image-fallback {
  width: 100%;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c3c9d4;
  font-size: 34px;
}
.sold-out-mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(31, 41, 59, 0.45);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 2px;
}
.phase-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 2px 10px;
  border-radius: var(--radius-md);
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  background: var(--gradient-brand);
}
.phase-badge--running {
  background: linear-gradient(135deg, #f56c6c 0%, #cf1322 100%);
}
.phase-badge--ended {
  background: #9aa3b2;
}
.seckill-body {
  padding: 12px 14px 14px;
}
.seckill-name {
  font-size: 15px;
  font-weight: 600;
  color: #1f2733;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.seckill-price-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 8px 0 10px;
}
.seckill-price {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-price);
  font-variant-numeric: tabular-nums;
}
.price-origin {
  font-size: 13px;
  color: #9aa3b2;
  text-decoration: line-through;
  font-variant-numeric: tabular-nums;
}
.quota-bar {
  margin-bottom: 6px;
}
.quota-text {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #8a93a4;
  margin-bottom: 12px;
}
.quota-text b {
  color: #cf1322;
}
.countdown {
  font-variant-numeric: tabular-nums;
}
.grab-btn {
  width: 100%;
  border-radius: var(--radius-sm);
}
.dialog-name {
  font-weight: 600;
  color: #1f2733;
}
.dialog-hint {
  margin-left: 10px;
  font-size: 12px;
  color: #8a93a4;
}
@media (max-width: 768px) {
  .seckill-zone {
    padding: 12px;
  }
}
</style>

<style>
.seckill-zone .seckill-image .el-image__inner {
  object-fit: cover;
}
</style>
