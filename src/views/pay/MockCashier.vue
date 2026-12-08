<template>
  <div class="mock-cashier">
    <div class="cashier-banner">
      <div class="banner-icon-wrap">
        <i class="el-icon-bank-card banner-icon"></i>
      </div>
      <div class="banner-text">
        <div class="banner-title">模拟支付收银台</div>
        <div class="banner-sub">MOCK PAY GATEWAY · 仅供演示，不产生真实扣款</div>
      </div>
      <div class="banner-badge">
        <i class="el-icon-lock"></i>
        <span>安全支付</span>
      </div>
    </div>

    <el-card v-loading="loading" class="cashier-card">
      <div v-if="txn">
        <div class="amount-block">
          <div class="amount-label">支付金额</div>
          <div class="amount-value">
            <span class="amount-symbol">¥</span>{{ formatAmount(txn.amount) }}
          </div>
          <el-tag :type="statusInfo.type" size="small" effect="light">{{ statusInfo.label }}</el-tag>
        </div>

        <el-descriptions :column="1" border class="txn-desc">
          <el-descriptions-item label="商品摘要">{{ txn.subject || '-' }}</el-descriptions-item>
          <el-descriptions-item label="商户单号">
            <span class="mono">{{ txn.payNo }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="网关交易号">
            <span class="mono">{{ txn.transactionId }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="isPending" class="cashier-actions">
          <el-button
            type="primary"
            class="btn-pay-success"
            icon="el-icon-circle-check"
            :loading="submitting"
            @click="handleSimulate('SUCCESS')"
          >模拟支付成功</el-button>
          <div class="actions-sub">
            <el-button
              type="danger"
              plain
              icon="el-icon-circle-close"
              :loading="submitting"
              @click="handleSimulate('FAIL')"
            >模拟支付失败</el-button>
            <el-button type="default" plain icon="el-icon-back" @click="goBack">返回订单</el-button>
          </div>
          <div class="actions-tip">
            <i class="el-icon-info"></i>
            选择支付结果后，网关将异步通知商户更新订单状态
          </div>
        </div>

        <div v-else class="cashier-done">
          <div class="done-icon-wrap" :style="{ color: statusInfo.color, background: statusInfo.bg }">
            <i :class="statusInfo.icon" class="done-icon"></i>
          </div>
          <div class="done-title">{{ statusInfo.label }}</div>
          <div class="done-text">{{ statusInfo.doneText }}</div>
          <el-button type="primary" icon="el-icon-back" @click="goBack">返回订单</el-button>
        </div>
      </div>

      <el-empty v-else-if="!loading" description="交易单不存在或已过期">
        <el-button type="primary" @click="goBack">返回订单</el-button>
      </el-empty>
    </el-card>

    <div class="cashier-footnote">
      <i class="el-icon-lock"></i>
      <span>模拟环境 · 数据仅用于演示，请勿输入真实支付信息</span>
    </div>
  </div>
</template>

<script>
import { getCashierTxn, simulatePay } from '../../api/pay';

const STATUS_INFO = {
  0: { label: '待支付', type: 'warning' },
  1: { label: '支付成功', type: 'success', icon: 'el-icon-success', color: '#67c23a', bg: 'rgba(103, 194, 58, 0.12)', doneText: '支付已完成，支付结果将异步通知商户' },
  2: { label: '支付失败', type: 'danger', icon: 'el-icon-error', color: '#f56c6c', bg: 'rgba(245, 108, 108, 0.1)', doneText: '支付失败，可回到订单重新发起支付' },
  3: { label: '已关闭', type: 'info', icon: 'el-icon-remove', color: '#909399', bg: 'rgba(144, 147, 153, 0.1)', doneText: '交易已关闭（订单可能已取消）' }
};

export default {
  name: 'MockCashier',
  data() {
    return {
      txn: null,
      loading: false,
      submitting: false
    };
  },
  computed: {
    isPending() {
      return !!this.txn && Number(this.txn.status) === 0;
    },
    statusInfo() {
      return STATUS_INFO[Number(this.txn && this.txn.status)] || STATUS_INFO[0];
    }
  },
  created() {
    this.fetchTxn();
  },
  methods: {
    fetchTxn() {
      this.loading = true;
      getCashierTxn(this.$route.params.transactionId)
        .then(res => {
          this.txn = res.daoResult || null;
        })
        .catch(() => {
          this.txn = null;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    handleSimulate(result) {
      if (this.submitting) return;
      const label = result === 'SUCCESS' ? '模拟支付成功' : '模拟支付失败';
      this.$confirm(
        `确认${label}？金额 ¥${this.formatAmount(this.txn && this.txn.amount)}，此操作将向商户发送支付通知。`,
        '支付复核',
        {
          confirmButtonText: '确认',
          cancelButtonText: '再想想',
          type: result === 'SUCCESS' ? 'success' : 'warning'
        }
      )
        .then(() => {
          this.submitting = true;
          return simulatePay(this.$route.params.transactionId, result);
        })
        .then(res => {
          this.txn = res.daoResult || this.txn;
          // 停留在收银台展示结果态，用户可自行返回订单；不直接跳走
          this.$message.success(result === 'SUCCESS' ? '支付成功，结果将异步通知商户' : '已模拟支付失败');
        })
        .catch(() => {
          this.fetchTxn();
        })
        .finally(() => {
          this.submitting = false;
        });
    },
    /** 回跳订单支付页并带上 payNo，由 OrderPay 轮询支付结果 */
    goBack() {
      const { oid, payNo } = this.$route.query;
      if (oid) {
        this.$router.replace({ path: `/pay/${oid}`, query: payNo ? { payNo } : {} });
      } else {
        this.$router.replace('/my-orders');
      }
    },
    formatAmount(amount) {
      const num = Number(amount);
      return isNaN(num) ? '0.00' : num.toFixed(2);
    }
  }
};
</script>

<style scoped>
.mock-cashier {
  max-width: 600px;
  margin: 0 auto;
  padding: 24px 16px 40px;
}
.cashier-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding: 24px 26px;
  border-radius: var(--radius-card);
  background: var(--gradient-brand);
  color: #fff;
  box-shadow: 0 8px 28px rgba(102, 126, 234, 0.35);
  overflow: hidden;
}
/* 装饰光斑，增强品牌 banner 层次 */
.cashier-banner::before {
  content: '';
  position: absolute;
  top: -50px;
  right: -30px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  pointer-events: none;
}
.cashier-banner::after {
  content: '';
  position: absolute;
  bottom: -60px;
  left: 40%;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  pointer-events: none;
}
.banner-icon-wrap {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}
.banner-icon {
  font-size: 30px;
}
.banner-text {
  flex: 1;
  min-width: 0;
  position: relative;
  z-index: 1;
}
.banner-title {
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.banner-sub {
  margin-top: 5px;
  font-size: 12px;
  opacity: 0.85;
  letter-spacing: 0.5px;
}
.banner-badge {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
  font-size: 12px;
  letter-spacing: 0.5px;
}
.cashier-card {
  border: none;
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  animation: fadeInUp 0.35s ease both;
}
.cashier-card >>> .el-card__body {
  padding: 28px 28px 24px;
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
.amount-block {
  text-align: center;
  padding: 4px 0 22px;
  margin-bottom: 20px;
  border-bottom: 1px dashed var(--border-color);
}
.amount-label {
  font-size: 13px;
  color: var(--text-secondary);
  letter-spacing: 1px;
}
.amount-value {
  margin: 8px 0 12px;
  font-size: 40px;
  line-height: 1.2;
  font-weight: 700;
  color: var(--color-price);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
}
.amount-symbol {
  margin-right: 6px;
  font-size: 24px;
  font-weight: 600;
  vertical-align: 4px;
}
.txn-desc >>> .el-descriptions__label {
  width: 100px;
  background: #fafbfd;
  color: var(--text-regular);
  font-size: 13px;
}
.txn-desc >>> .el-descriptions__content {
  font-size: 13px;
  word-break: break-all;
}
.mono {
  font-family: var(--font-mono);
  color: #3b4a6b;
  font-size: 12px;
  letter-spacing: 0.3px;
}
/* 操作区：与订单支付页一致的渐变底区块，主按钮突出、次按钮一行 */
.cashier-actions {
  margin-top: 22px;
  padding: 20px;
  background: linear-gradient(180deg, #fafbff 0%, #f3f5fb 100%);
  border: 1px solid #e8ecf5;
  border-radius: 12px;
  text-align: center;
}
.btn-pay-success {
  width: 100%;
  padding: 13px 24px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1px;
  border-radius: var(--radius-md);
  box-shadow: 0 4px 14px rgba(102, 126, 234, 0.35);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.btn-pay-success:hover {
  box-shadow: 0 6px 18px rgba(102, 126, 234, 0.45);
  transform: translateY(-1px);
}
.btn-pay-success:active {
  transform: translateY(0);
}
.actions-sub {
  margin-top: 14px;
  display: flex;
  justify-content: center;
  gap: 12px;
}
/* 抵消 Element 相邻按钮默认 margin-left，间距统一交给 gap */
.actions-sub .el-button + .el-button {
  margin-left: 0;
}
.actions-tip {
  margin-top: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-secondary);
}
/* 结果态：圆形图标底 + 弹入动画 */
.cashier-done {
  margin-top: 22px;
  text-align: center;
  padding: 24px 20px;
  background: linear-gradient(180deg, #fafbff 0%, #f3f5fb 100%);
  border: 1px solid #e8ecf5;
  border-radius: 12px;
}
.done-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  animation: popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes popIn {
  from {
    opacity: 0;
    transform: scale(0.5);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.done-icon {
  font-size: 52px;
}
.done-title {
  margin-top: 14px;
  font-size: 17px;
  font-weight: 700;
  color: var(--text-title);
}
.done-text {
  margin: 8px 0 20px;
  color: var(--text-regular);
  font-size: 13px;
  line-height: 1.6;
}
.cashier-footnote {
  margin-top: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-placeholder);
}
@media (max-width: 600px) {
  .mock-cashier {
    padding: 16px 10px 32px;
  }
  .cashier-banner {
    padding: 18px;
    gap: 12px;
  }
  .banner-icon-wrap {
    width: 46px;
    height: 46px;
    border-radius: 12px;
  }
  .banner-icon {
    font-size: 24px;
  }
  .banner-title {
    font-size: 16px;
  }
  .banner-badge {
    display: none;
  }
  .cashier-card >>> .el-card__body {
    padding: 20px 16px;
  }
  .amount-value {
    font-size: 32px;
  }
  .amount-symbol {
    font-size: 20px;
    vertical-align: 3px;
  }
  .cashier-actions {
    padding: 16px 14px;
  }
  .actions-sub {
    flex-direction: column;
    gap: 0;
  }
  .actions-sub .el-button {
    margin: 10px 0 0;
    width: 100%;
  }
}
</style>
