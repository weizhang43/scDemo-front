<template>
  <div class="order-pay detail-page">
    <el-card v-loading="loading">
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">订单支付</span>
          <span v-if="order" class="header-meta">订单 {{ order.orderNo || '#' + order.oid }}</span>
        </div>
        <div class="header-actions">
          <el-button v-if="order" type="default" plain icon="el-icon-document" @click="goDetail">订单详情</el-button>
          <el-button type="default" plain icon="el-icon-back" @click="goOrders">返回订单列表</el-button>
        </div>
      </div>

      <div v-if="order" class="detail-body">
        <div class="detail-hero">
          <div class="hero-icon">
            <i class="el-icon-wallet"></i>
          </div>
          <div class="hero-info">
            <div class="hero-amount">应付金额 ¥ {{ formatAmount(order.orderAmount) }}</div>
            <div class="hero-sub">
              <el-tag :type="statusTagType(order.orderStatus)" size="small" effect="light">
                {{ statusText(order.orderStatus) }}
              </el-tag>
              <span v-if="isPending && expireTime" class="countdown" :class="{ expired: remainMs <= 0 }">
                <i :class="remainMs <= 0 ? 'el-icon-warning' : 'el-icon-alarm-clock'"></i>
                {{ remainMs > 0 ? '剩余支付时间 ' + countdownText : '支付已超时' }}
              </span>
            </div>
          </div>
        </div>

        <el-descriptions :column="2" border class="detail-desc">
          <el-descriptions-item label="订单编号">
            <span class="desc-no">{{ order.orderNo || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="订单ID">
            <span class="desc-id">#{{ order.oid }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="下单人">
            <i class="el-icon-user-solid desc-icon"></i>{{ order.addPerson || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="statusTagType(order.orderStatus)" size="small" effect="light">
              {{ statusText(order.orderStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="下单时间" :span="2">
            <i class="el-icon-time desc-icon"></i>{{ formatTime(order.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">
            <i class="el-icon-location-outline desc-icon"></i>{{ order.orderAddress || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="订单金额" :span="2">
            <i class="el-icon-wallet desc-icon"></i>
            <span class="desc-amount">¥{{ formatAmount(order.orderAmount) }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="isPending" class="pay-block">
          <div class="block-title">选择支付方式</div>
          <el-radio-group v-model="payMethod" class="pay-methods">
            <el-radio v-for="m in payMethods" :key="m.value" :label="m.value" class="pay-method">
              <i :class="m.icon" :style="{ color: m.color }"></i>{{ m.label }}
            </el-radio>
          </el-radio-group>
          <div class="pay-actions">
            <el-button
              type="primary"
              icon="el-icon-wallet"
              :loading="paying || polling"
              :disabled="!canPay"
              @click="handlePay"
            >确认支付 ¥ {{ formatAmount(order.orderAmount) }}</el-button>
            <el-button type="danger" plain icon="el-icon-close" :loading="cancelling" :disabled="cancelling" @click="handleCancel">取消订单</el-button>
            <el-button
              v-if="payNo && !polling"
              type="default"
              plain
              icon="el-icon-refresh"
              :loading="rechecking"
              @click="recheckPayment"
            >重新查询支付结果</el-button>
            <span class="form-tip">{{ polling ? '正在确认支付结果…' : '将跳转到模拟收银台完成支付' }}</span>
          </div>
        </div>

        <div v-else class="pay-result">
          <i class="result-icon" :class="resultInfo.icon" :style="{ color: resultInfo.color }"></i>
          <div class="result-text">{{ resultInfo.text }}</div>
          <el-button type="primary" @click="resultInfo.action">{{ resultInfo.actionText }}</el-button>
        </div>
      </div>

      <el-empty v-else-if="!loading" description="未找到订单信息" />
    </el-card>
  </div>
</template>

<script>
import { getOrderById, updateOrderStatus } from '../../api/order';
import { getMyTimeoutOrders } from '../../api/home';
import { createPay, getPayStatus } from '../../api/pay';
import { formatAmount, ORDER_STATUS_MAP as STATUS_MAP } from '../../utils/format';

const PAY_METHODS = [
  { value: 'alipay', label: '支付宝', icon: 'el-icon-wallet', color: '#1677ff' },
  { value: 'wechat', label: '微信支付', icon: 'el-icon-chat-dot-round', color: '#07c160' },
  { value: 'bank', label: '银行卡', icon: 'el-icon-bank-card', color: '#764ba2' }
];

export default {
  name: 'OrderPay',
  data() {
    return {
      order: null,
      payMethods: PAY_METHODS,
      payMethod: 'alipay',
      expireTime: null,
      now: Date.now(),
      timer: null,
      loading: false,
      paying: false,
      polling: false,
      cancelling: false,
      rechecking: false,
      pollTimer: null,
      pollCount: 0,
      pageActive: true,
      hasDeactivated: false,
      pollGeneration: 0,
      pollNo: null,
      orderRequest: 0,
      expireRequest: 0,
      payRequest: 0,
      cancelRequest: 0
    };
  },
  computed: {
    isPending() {
      return !!this.order && Number(this.order.orderStatus) === 0;
    },
    canPay() {
      // expireTime 已取到且已超时则禁止支付；expireTime 未取到时不误伤（后端仍会校验）
      const expired = this.expireTime && this.remainMs <= 0;
      return this.isPending && !this.paying && !this.polling && !expired;
    },
    /** 后端 @JsonFormat 出来的是 '2026-07-31 10:00:00'，部分浏览器直接 new Date() 会得到 Invalid Date */
    remainMs() {
      if (!this.expireTime) return 0;
      const ts = new Date(String(this.expireTime).replace(/-/g, '/')).getTime();
      if (isNaN(ts)) return 0;
      return ts - this.now;
    },
    countdownText() {
      const total = Math.floor(Math.max(this.remainMs, 0) / 1000);
      const h = Math.floor(total / 3600);
      const m = Math.floor((total % 3600) / 60);
      const s = total % 60;
      const p = v => (v < 10 ? '0' + v : v);
      return `${p(h)}:${p(m)}:${p(s)}`;
    },
    resultInfo() {
      const status = Number(this.order && this.order.orderStatus);
      if (status === 1) {
        return {
          icon: 'el-icon-success',
          color: '#67c23a',
          text: '该订单已支付，等待发货',
          actionText: '查看我的订单',
          action: this.goOrders
        };
      }
      if (status === 2) {
        return {
          icon: 'el-icon-success',
          color: '#67c23a',
          text: '该订单已完成',
          actionText: '查看我的订单',
          action: this.goOrders
        };
      }
      return {
        icon: 'el-icon-circle-close',
        color: '#909399',
        text: '该订单已取消（待支付订单超时会被自动取消）',
        actionText: '重新选购',
        action: this.goGallery
      };
    }
  },
  created() {
    this.fetchOrder();
    this.fetchExpire();
    this.startClock();
    // 从收银台回跳时带 payNo：进入轮询等待网关异步回调驱动订单状态
    if (this.$route.query.payNo) {
      this.startPolling(this.$route.query.payNo);
    }
  },
  activated() {
    if (!this.hasDeactivated) return;
    this.pageActive = true;
    this.startClock();
    this.fetchOrder();
    this.fetchExpire();
    if (this.pollNo && (!this.order || this.isPending)) this.startPolling(this.pollNo);
    else this.pollNo = null;
  },
  deactivated() {
    this.hasDeactivated = true;
    this.pageActive = false;
    this.orderRequest += 1;
    this.expireRequest += 1;
    this.payRequest += 1;
    this.cancelRequest += 1;
    this.paying = false;
    this.loading = false;
    this.stopClock();
    this.stopPolling();
  },
  beforeDestroy() {
    this.pageActive = false;
    this.orderRequest += 1;
    this.expireRequest += 1;
    this.payRequest += 1;
    this.cancelRequest += 1;
    this.paying = false;
    this.loading = false;
    this.stopClock();
    this.stopPolling();
    this.pollNo = null;
  },
  methods: {
    startClock() {
      this.now = Date.now();
      if (!this.timer) this.timer = setInterval(() => { this.now = Date.now(); }, 1000);
    },
    stopClock() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    },
    fetchOrder() {
      const id = this.$route.params.id;
      if (!id) return;
      this.loading = true;
      const request = ++this.orderRequest;
      // GET /order/{id} 返回裸 Order，没有 ResponseDto 包装；归属校验不通过时是 null
      getOrderById(id)
        .then(res => {
          if (!this.pageActive || request !== this.orderRequest) return;
          this.order = res || null;
          if (!this.isPending && this.pollNo) {
            this.stopPolling();
            this.pollNo = null;
          }
        })
        .catch(() => {
          if (this.pageActive && request === this.orderRequest) this.order = null;
        })
        .finally(() => {
          if (this.pageActive && request === this.orderRequest) this.loading = false;
        });
    },
    /** 到期时间取服务端算好的 expireTime —— order-timeout-minute 是 Nacos 配置，前端猜不出来 */
    fetchExpire() {
      const id = String(this.$route.params.id);
      const request = ++this.expireRequest;
      getMyTimeoutOrders()
        .then(res => {
          if (!this.pageActive || request !== this.expireRequest) return;
          const row = (res.dataList || []).find(r => String(r.oid) === id);
          this.expireTime = row ? row.expireTime : null;
        })
        // 倒计时是辅助信息，取不到就不渲染，不能挡住支付主流程
        .catch(() => {
          if (this.pageActive && request === this.expireRequest) this.expireTime = null;
        });
    },
    handlePay() {
      if (!this.canPay) return;
      this.paying = true;
      const orderId = this.order.oid;
      const request = ++this.payRequest;
      // 真实网关语义：创建支付单 → 跳收银台，订单状态由网关异步回调驱动
      createPay(orderId, this.payMethod)
        .then(res => {
          if (!this.pageActive || request !== this.payRequest) return;
          const vo = res.daoResult || {};
          if (!vo.transactionId) {
            this.$message.error('创建支付单失败，请重试');
            return;
          }
          this.$router.push({
            path: `/cashier/${vo.transactionId}`,
            query: { oid: String(orderId), payNo: vo.payNo }
          });
        })
        // 失败多半是订单已被超时自动取消，回源刷新让页面自己说明白
        .catch(() => {
          if (!this.pageActive || request !== this.payRequest) return;
          this.fetchOrder();
          this.fetchExpire();
        })
        .finally(() => {
          if (request === this.payRequest) this.paying = false;
        });
    },
    /**
     * 收银台回跳后轮询支付单状态：前 1 分钟每 2s 一次，之后退避为每 5s 一次，
     * 一直轮询到订单支付到期（expireTime 来自服务端，对应 Nacos 的 order-timeout-minute）。
     * expireTime 取不到时兜底只轮询 30 次（约 1 分钟），避免无界轮询。
     */
    startPolling(payNo) {
      if (!this.pageActive) return;
      this.stopPolling();
      this.pollNo = payNo;
      this.polling = true;
      this.pollCount = 0;
      this.now = Date.now();
      this.schedulePoll(payNo, this.pollGeneration);
    },
    schedulePoll(payNo, generation) {
      if (!this.pageActive || generation !== this.pollGeneration) return;
      const interval = this.pollCount < 30 ? 2000 : 5000;
      this.pollTimer = setTimeout(() => this.pollOnce(payNo, generation), interval);
    },
    pollOnce(payNo, generation) {
      if (!this.pageActive || generation !== this.pollGeneration) return;
      this.pollTimer = null;
      this.now = Date.now();
      this.pollCount += 1;
      const deadlineReached = this.expireTime ? this.remainMs <= 0 : this.pollCount > 30;
      if (deadlineReached) {
        this.stopPolling();
        // 保留 pollNo，供"重新查询支付结果"按钮使用
        this.$message.warning('支付结果确认超时，可点击"重新查询支付结果"或稍后在订单中查看');
        this.fetchOrder();
        return;
      }
      getPayStatus(payNo)
        .then(res => {
          if (!this.pageActive || generation !== this.pollGeneration) return;
          const status = Number(res.daoResult && res.daoResult.status);
          if (status === 1) {
            this.stopPolling();
            this.pollNo = null;
            this.$message.success('支付成功');
            this.goOrders();
          } else if (status === 2) {
            this.stopPolling();
            this.pollNo = null;
            this.$message.error('支付失败，可重新发起支付');
            this.fetchOrder();
          } else if (status === 3 || status === 4 || status === 5) {
            this.stopPolling();
            this.pollNo = null;
            this.$message.info(status === 3 ? '支付已关闭（订单可能已取消）' : '订单已取消，支付款将自动退回');
            this.fetchOrder();
          } else {
            // 0：待支付，继续轮询
            this.schedulePoll(payNo, generation);
          }
        })
        // 瞬时网络错误不终止轮询，到期判断会兜底收尾
        .catch(() => {
          this.schedulePoll(payNo, generation);
        });
    },
    stopPolling() {
      this.pollGeneration += 1;
      if (this.pollTimer) {
        clearTimeout(this.pollTimer);
        this.pollTimer = null;
      }
      this.polling = false;
    },
    recheckPayment() {
      if (!this.payNo || this.polling || this.rechecking) return;
      this.rechecking = true;
      getPayStatus(this.payNo)
        .then(res => {
          const status = Number(res.daoResult && res.daoResult.status);
          if (status === 1) {
            this.$message.success('支付成功');
            this.stopPolling();
            this.pollNo = null;
            this.goOrders();
          } else if (status === 2) {
            this.$message.error('支付失败，可重新发起支付');
            this.fetchOrder();
          } else if (status === 3 || status === 4 || status === 5) {
            this.$message.info('支付单已关闭或订单已取消，正在刷新订单');
            this.fetchOrder();
          } else {
            this.$message.info('尚未收到支付结果，请稍后再查');
          }
        })
        .catch(() => {})
        .finally(() => { this.rechecking = false; });
    },
    handleCancel() {
      if (this.cancelling) return;
      const orderId = this.order.oid;
      const request = ++this.cancelRequest;
      this.$confirm('确认取消该订单吗？取消后库存将自动返还。', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          if (!this.pageActive || request !== this.cancelRequest) return null;
          this.cancelling = true;
          return updateOrderStatus(orderId, -1);
        })
        .then(() => {
          if (!this.pageActive || request !== this.cancelRequest) return;
          this.$message.success('订单已取消');
          this.fetchOrder();
          this.expireTime = null;
        })
        .catch(() => {})
        .finally(() => { this.cancelling = false; });
    },
    goDetail() {
      this.$router.push(`/order/${this.order.oid}`);
    },
    goOrders() {
      this.$router.push('/my-orders');
    },
    goGallery() {
      this.$router.push('/gallery');
    },
    statusText(status) {
      return (STATUS_MAP[status] || {}).label || '未知';
    },
    statusTagType(status) {
      return (STATUS_MAP[status] || {}).type || 'info';
    },
    formatAmount,
    formatTime(time) {
      if (!time) return '-';
      const d = new Date(String(time).replace(/-/g, '/'));
      if (isNaN(d.getTime())) return String(time);
      const pad = n => (n < 10 ? '0' + n : n);
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }
  }
};
</script>

<style scoped>
.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.detail-body {
  padding: 4px 0;
  animation: fadeInUp 0.35s ease both;
}
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.hero-amount {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-price);
  margin-bottom: 8px;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-mono);
}
.countdown {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--color-price);
  background: #fff7e6;
  padding: 3px 10px;
  border-radius: var(--radius-md);
  font-variant-numeric: tabular-nums;
}
.countdown.expired {
  color: #f56c6c;
  background: #fef0f0;
}
.desc-no {
  font-family: var(--font-mono);
  color: #3b4a6b;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.desc-amount {
  color: var(--color-price);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-mono);
  letter-spacing: 0.3px;
}
.pay-block {
  margin-top: 22px;
  padding: 18px 20px;
  background: linear-gradient(180deg, #fafbff 0%, #f3f5fb 100%);
  border: 1px solid #e8ecf5;
  border-radius: 12px;
}
.block-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2733;
  margin-bottom: 16px;
}
.pay-methods {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.pay-method {
  margin-right: 0 !important;
  padding: 10px 16px;
  background: #fff;
  border: 1px solid #e8ecf5;
  border-radius: var(--radius-md);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.pay-method i {
  margin-right: 6px;
  font-size: 16px;
  vertical-align: -1px;
}
.pay-method.is-checked {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.12);
}
.pay-actions {
  margin-top: 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.form-tip {
  font-size: 12px;
  color: #8a93a4;
}
.pay-result {
  margin-top: 22px;
  padding: 32px 20px;
  text-align: center;
  background: linear-gradient(180deg, #fafbff 0%, #f3f5fb 100%);
  border: 1px solid #e8ecf5;
  border-radius: 12px;
}
.result-icon {
  font-size: 48px;
}
.result-text {
  margin: 12px 0 20px;
  font-size: 15px;
  color: #4a5568;
}
@media (max-width: 768px) {
  .pay-methods {
    flex-direction: column;
  }
}
</style>
