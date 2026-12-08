<template>
  <div class="my-order-list list-page">
    <el-card>
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">我的订单</span>
          <span class="header-meta">共 {{ pagination.total }} 条</span>
        </div>
        <div class="header-actions">
          <el-button type="primary" size="small" icon="el-icon-shopping-cart-2" @click="goGallery">去逛逛</el-button>
        </div>
      </div>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单编号">
          <el-input v-model="searchForm.orderNo" placeholder="请输入订单编号" prefix-icon="el-icon-document" clearable @keyup.enter.native="handleSearch" />
        </el-form-item>
        <el-form-item label="下单日期">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            value-format="yyyy-MM-dd"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            prefix-icon="el-icon-date"
            clearable
          />
        </el-form-item>
        <el-form-item class="search-actions">
          <el-button size="small" icon="el-icon-search" class="action-search" :loading="loading" @click="handleSearch">搜索</el-button>
          <el-button size="small" icon="el-icon-refresh-right" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-tabs v-model="activeStatus" class="status-tabs pill-tabs" @tab-click="handleTabChange">
        <el-tab-pane v-for="tab in statusTabs" :key="tab.name" :name="tab.name">
          <span slot="label" class="tab-label">
            {{ tab.label }}
            <el-badge :value="statusCounts[tab.name] || 0" :max="999" class="tab-badge" />
          </span>
        </el-tab-pane>
      </el-tabs>

      <el-table
        class="desktop-orders"
        v-loading="loading"
        :data="tableData"
        border
        stripe
        style="width: 100%;"
        :header-cell-style="{ background: '#f5f7fb', color: '#4a5568', fontWeight: 600, textAlign: 'center' }"
        :cell-style="{ textAlign: 'center' }"
        empty-text="暂无订单数据"
      >
        <el-table-column type="index" label="序号" width="70" align="center"
                         :index="indexMethod" />
        <el-table-column prop="orderNo" label="订单编号" min-width="180" align="center">
          <template slot-scope="scope">
            <span class="order-no">{{ scope.row.orderNo || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="商品" min-width="240" align="left">
          <template slot-scope="scope">
            <div v-if="(scope.row.orderItems || []).length" class="item-cards">
              <div v-for="it in scope.row.orderItems" :key="it.id" class="item-card" @click="goProduct(it.pId)">
                <el-image :src="it.imageUrl || ''" fit="cover" class="item-thumb">
                  <div slot="error" class="item-thumb-fallback"><i class="el-icon-picture-outline"></i></div>
                </el-image>
                <div class="item-info">
                  <div class="item-name" :title="it.pName">{{ it.pName || ('商品 #' + it.pId) }}</div>
                  <div class="item-meta">¥{{ formatAmount(it.price) }} × {{ it.quantity }}</div>
                </div>
              </div>
            </div>
            <span v-else class="cell-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="下单时间" min-width="200" align="center">
          <template slot-scope="scope">
            <i class="el-icon-time cell-icon"></i>
            <span class="cell-time">{{ formatTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="orderAddress" label="收货地址" min-width="220" align="center" show-overflow-tooltip>
          <template slot-scope="scope">
            <i class="el-icon-location-outline cell-icon"></i>
            <span class="cell-text">{{ scope.row.orderAddress || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="orderAmount" label="订单金额" width="140" align="center">
          <template slot-scope="scope">
            <span class="cell-amount">¥{{ formatAmount(scope.row.orderAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="orderStatus" label="订单状态" width="130" align="center">
          <template slot-scope="scope">
            <el-tag :type="statusTagType(scope.row.orderStatus)" size="small" effect="light">
              {{ statusText(scope.row.orderStatus) }}
            </el-tag>
            <div v-if="scope.row.orderStatus == 0 && expireMap[scope.row.oid]" class="pay-countdown">
              <countdown-text :expire-time="expireMap[scope.row.oid]" expired-text="即将取消" @expired="onOrderExpired" />
            </div>
            <div v-if="afterSaleTag(scope.row)" class="aftersale-flag">
              <el-tag :type="afterSaleTag(scope.row).type" size="mini" effect="plain">
                {{ afterSaleTag(scope.row).label }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" align="center" fixed="right">
          <template slot-scope="scope">
            <div class="table-actions">
              <el-tooltip v-for="act in actionScheme(scope.row)" :key="act.label" :content="act.label" placement="top">
                <el-button
                  :type="act.type"
                  plain
                  size="mini"
                  class="order-action-icon"
                  :icon="act.icon"
                  :loading="act.loading"
                  :disabled="statusLoadingId !== null && act.label !== '详情'"
                  :aria-label="act.label"
                  @click="act.handler()"
                />
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div v-loading="loading" class="mobile-orders">
        <div v-for="row in tableData" :key="row.oid" class="mobile-order-card">
          <div class="mobile-order-head">
            <span class="order-no">{{ row.orderNo || ('#' + row.oid) }}</span>
            <el-tag :type="statusTagType(row.orderStatus)" size="small">{{ statusText(row.orderStatus) }}</el-tag>
          </div>
          <div class="mobile-order-time">{{ formatTime(row.createTime) }}</div>
          <div v-for="it in row.orderItems || []" :key="it.id" class="item-card" @click="goProduct(it.pId)">
            <el-image :src="it.imageUrl || ''" fit="cover" class="item-thumb">
              <div slot="error" class="item-thumb-fallback"><i class="el-icon-picture-outline" /></div>
            </el-image>
            <div class="item-info">
              <div class="item-name">{{ it.pName || ('商品 #' + it.pId) }}</div>
              <div class="item-meta">¥{{ formatAmount(it.price) }} × {{ it.quantity }}</div>
            </div>
          </div>
          <div class="mobile-order-meta">
            <span>{{ row.orderAddress || '暂无收货地址' }}</span>
            <strong class="cell-amount">¥{{ formatAmount(row.orderAmount) }}</strong>
          </div>
          <div v-if="row.orderStatus == 0 && expireMap[row.oid]" class="pay-countdown">
            <countdown-text :expire-time="expireMap[row.oid]" expired-text="即将取消" @expired="onOrderExpired" />
          </div>
          <el-tag v-if="afterSaleTag(row)" :type="afterSaleTag(row).type" size="mini">{{ afterSaleTag(row).label }}</el-tag>
          <div class="mobile-order-actions">
            <el-button
              v-for="act in actionScheme(row)"
              :key="act.label"
              :type="act.type"
              plain
              size="mini"
              class="order-action-icon"
              :icon="act.icon"
              :loading="act.loading"
              :title="act.label"
              :aria-label="act.label"
              @click="act.handler()"
            />
          </div>
        </div>
        <el-empty v-if="!loading && !tableData.length" description="暂无订单数据" />
      </div>

      <div class="pagination-wrap">
        <el-pagination
          :current-page="pagination.pageNo"
          :page-size="pagination.pageSize"
          :page-sizes="[5, 10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>

    <order-review-dialog
      :visible.sync="reviewVisible"
      :o-id="reviewOId"
      :items="reviewItems"
      :reviewed-p-ids="reviewedPIds"
      @submitted="refresh"
    />

    <after-sale-apply-dialog
      :visible.sync="afterSaleVisible"
      :o-id="afterSaleOId"
      :order-no="afterSaleOrderNo"
      :refund-amount="afterSaleAmount"
      @submitted="refresh"
    />
  </div>
</template>

<script>
import { queryOrder, updateOrderStatus, deleteOrder, orderStatusCount, getOrderById } from '../../api/order';
import { getOrderReviewedPIds } from '../../api/review';
import { getMyTimeoutOrders } from '../../api/home';
import { addToCart } from '../../api/cart';
import OrderReviewDialog from '../../components/OrderReviewDialog.vue';
import AfterSaleApplyDialog from '../../components/AfterSaleApplyDialog.vue';
import CountdownText from '../../components/home/CountdownText.vue';
import { formatTime, formatAmount, ORDER_STATUS_MAP as STATUS_MAP } from '../../utils/format';

const STATUS_TABS = [
  { name: '0', label: '待支付' },
  { name: '1', label: '待发货' },
  { name: '3', label: '已发货' },
  { name: '2', label: '已完成' },
  { name: '-1', label: '已取消' }
];

const ACTION_TEXT = {
  '-1': '取消订单',
  '2': '确认收货'
};

const AFTER_SALE_TAG = {
  '0': { label: '售后审核中', type: 'warning' },
  '1': { label: '退款中', type: 'primary' },
  '2': { label: '已退款', type: 'danger' },
  '3': { label: '售后被拒', type: 'info' },
  '4': { label: '售后已取消', type: 'info' }
};

export default {
  name: 'MyOrderList',
  components: { OrderReviewDialog, AfterSaleApplyDialog, CountdownText },
  data() {
    return {
      searchForm: {
        orderNo: '',
        dateRange: []
      },
      activeStatus: '0',
      statusTabs: STATUS_TABS,
      statusCounts: {},
      tableData: [],
      loading: false,
      reviewVisible: false,
      reviewLoadingId: null,
      reviewOId: null,
      reviewItems: [],
      reviewedPIds: [],
      rebuyLoadingId: null,
      statusLoadingId: null,
      expireMap: {},
      afterSaleVisible: false,
      afterSaleOId: null,
      afterSaleOrderNo: '',
      afterSaleAmount: null,
      pagination: {
        pageNo: 1,
        pageSize: 10,
        total: 0
      }
    };
  },
  created() {
    this.fetchData();
    this.fetchStatusCount();
  },
  methods: {
    buildFilterParams() {
      return {
        orderNo: this.searchForm.orderNo || '',
        createTimeStart: (this.searchForm.dateRange && this.searchForm.dateRange[0]) || '',
        createTimeEnd: (this.searchForm.dateRange && this.searchForm.dateRange[1]) || ''
      };
    },
    fetchData() {
      this.loading = true;
      const params = {
        ...this.buildFilterParams(),
        orderStatus: Number(this.activeStatus),
        pageNo: this.pagination.pageNo,
        pageSize: this.pagination.pageSize
      };
      queryOrder(params)
        .then(res => {
          const page = res.daoResult || {};
          this.tableData = page.records || [];
          this.pagination.total = page.total || 0;
          if (Number(this.activeStatus) === 0 && this.tableData.length) {
            this.fetchExpireMap();
          }
        })
        .catch(() => {})
        .finally(() => {
          this.loading = false;
        });
    },
    /** 到期时间取服务端算好的 expireTime，倒计时是辅助信息，取不到不影响主流程 */
    fetchExpireMap() {
      getMyTimeoutOrders()
        .then(res => {
          const map = {};
          (res.dataList || []).forEach(r => {
            if (r.expireTime) map[r.oid] = r.expireTime;
          });
          this.expireMap = map;
        })
        .catch(() => {
          this.expireMap = {};
        });
    },
    fetchStatusCount() {
      orderStatusCount(this.buildFilterParams())
        .then(res => {
          this.statusCounts = res.daoResult || {};
        })
        .catch(() => {});
    },
    refresh() {
      this.fetchData();
      this.fetchStatusCount();
    },
    /** 支付倒计时到点后回源，让订单状态从"待支付"变为后端实际的"已取消" */
    onOrderExpired() {
      this.fetchData();
      this.fetchStatusCount();
    },
    handleTabChange() {
      this.pagination.pageNo = 1;
      this.fetchData();
    },
    handleSearch() {
      this.pagination.pageNo = 1;
      this.refresh();
    },
    handleReset() {
      this.searchForm.orderNo = '';
      this.searchForm.dateRange = [];
      this.pagination.pageNo = 1;
      this.refresh();
    },
    handlePageChange(pageNo) {
      this.pagination.pageNo = pageNo;
      this.fetchData();
    },
    handleSizeChange(size) {
      this.pagination.pageSize = size;
      this.pagination.pageNo = 1;
      this.fetchData();
    },
    indexMethod(index) {
      return (this.pagination.pageNo - 1) * this.pagination.pageSize + index + 1;
    },
    changeStatus(row, status) {
      if (this.statusLoadingId !== null) return;
      const action = ACTION_TEXT[String(status)];
      this.$confirm(`是否确认${action}？`, '操作确认', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => {
          this.statusLoadingId = row.oid;
          return updateOrderStatus(row.oid, status);
        })
        .then(() => {
          this.$message.success(`${action}成功`);
          this.refresh();
        })
        .catch(() => {})
        .finally(() => { this.statusLoadingId = null; });
    },
    handleDelete(row) {
      this.$confirm(`确认删除订单 ${row.orderNo || '#' + row.oid} 吗？此操作不可恢复。`, '删除确认', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
        .then(() => deleteOrder(row.oid))
        .then(() => {
          this.$message.success('删除成功');
          if (this.tableData.length === 1 && this.pagination.pageNo > 1) {
            this.pagination.pageNo -= 1;
          }
          this.refresh();
        })
        .catch(() => {});
    },
    goDetail(id) {
      this.$router.push(`/order/${id}`);
    },
    actionScheme(row) {
      const s = row.orderStatus;
      const actions = [
        { label: '详情', type: 'default', icon: 'el-icon-document', handler: () => this.goDetail(row.oid) }
      ];
      if (s == 0) actions.push({ label: '支付', type: 'primary', icon: 'el-icon-wallet', handler: () => this.goPay(row.oid) });
      if (s == 3 || s == 2) actions.push({ label: '查看物流', type: 'default', icon: 'el-icon-truck', handler: () => this.goDetail(row.oid) });
      if (s == 3) actions.push({ label: '确认收货', type: 'success', icon: 'el-icon-circle-check', handler: () => this.changeStatus(row, 2) });
      if (s == 2) actions.push({ label: '评价', type: 'default', icon: 'el-icon-star-off', loading: this.reviewLoadingId === row.oid, handler: () => this.openReview(row) });
      if (this.canApplyAfterSale(row)) actions.push({ label: '申请售后', icon: 'el-icon-refresh-left', handler: () => this.openAfterSale(row) });
      if (this.canRebuy(row)) actions.push({ label: '再次购买', icon: 'el-icon-shopping-cart-2', loading: this.rebuyLoadingId === row.oid, handler: () => this.handleRebuy(row) });
      if (s == 0 || s == 1) actions.push({ label: '取消订单', type: 'danger', icon: 'el-icon-close', handler: () => this.changeStatus(row, -1) });
      if (s == -1 || s == 2) actions.push({ label: '删除订单', type: 'danger', icon: 'el-icon-delete', handler: () => this.handleDelete(row) });
      return actions;
    },
    /** 整单评价：明细与已评列表都拿到手再开弹窗，避免弹窗先空后跳 */
    openReview(row) {
      if (this.reviewLoadingId) return;
      this.reviewLoadingId = row.oid;
      Promise.all([
        getOrderById(row.oid),
        getOrderReviewedPIds(row.oid).catch(() => ({ dataList: [] }))
      ])
        .then(([order, reviewed]) => {
          const items = (order && order.orderItems) || [];
          if (!items.length) {
            this.$message.warning('该订单没有可评价的商品');
            return;
          }
          this.reviewOId = row.oid;
          this.reviewItems = items.map(it => ({ pId: it.pId, pName: it.pName }));
          this.reviewedPIds = (reviewed.dataList || []).map(Number);
          this.reviewVisible = true;
        })
        .catch(() => {})
        .finally(() => {
          this.reviewLoadingId = null;
        });
    },
    goPay(id) {
      this.$router.push(`/pay/${id}`);
    },
    afterSaleTag(row) {
      const status = row.afterSaleStatus;
      if (status === null || status === undefined) return null;
      return AFTER_SALE_TAG[status] || null;
    },
    canApplyAfterSale(row) {
      if (row.orderStatus != 2 && row.orderStatus != 3) return false;
      const status = row.afterSaleStatus;
      // 与 OrderDetail 口径一致：无工单，或工单被拒(3)/已取消(4) 才可再申请
      return status === null || status === undefined || status === 3 || status === 4;
    },
    openAfterSale(row) {
      this.afterSaleOId = row.oid;
      this.afterSaleOrderNo = row.orderNo || '';
      this.afterSaleAmount = row.orderAmount;
      this.afterSaleVisible = true;
    },
    canRebuy(row) {
      return (row.orderStatus == 2 || row.orderStatus == -1) && (row.orderItems || []).length > 0;
    },
    /** 再次购买：整单商品逐项加入购物车（下架/超限的跳过），完成后跳购物车 */
    handleRebuy(row) {
      if (this.rebuyLoadingId) return;
      this.rebuyLoadingId = row.oid;
      const items = row.orderItems || [];
      let ok = 0;
      items
        .reduce(
          (chain, it) =>
            chain.then(() =>
              addToCart({ pId: it.pId, quantity: it.quantity || 1 })
                .then(() => {
                  ok += 1;
                })
                .catch(() => {})
            ),
          Promise.resolve()
        )
        .then(() => {
          this.rebuyLoadingId = null;
          if (ok > 0) {
            this.$message.success(`已将 ${ok} 件商品加入购物车`);
            this.$router.push('/cart');
          } else {
            this.$message.warning('商品已下架或不可购买，加入购物车失败');
          }
        });
    },
    goProduct(pId) {
      if (pId) this.$router.push(`/product-buy/${pId}`);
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
    formatTime
  }
};
</script>

<style scoped>
.search-form {
  margin-bottom: 18px;
  padding: 18px 20px 2px;
  background: #fafbfd;
  border: 1px solid #eef0f4;
  border-radius: var(--radius-md);
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  align-items: flex-start;
}
.search-form >>> .el-form-item {
  margin-bottom: 16px;
}
.search-actions {
  margin-left: auto !important;
}
.search-actions >>> .el-form-item__content {
  margin-left: 0 !important;
}
.status-tabs {
  margin-bottom: 18px;
}
.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
}
.tab-label >>> .el-badge__content {
  border: none;
  background: #e6e9f0;
  color: #6b7280;
  font-weight: 600;
  padding: 0 6px;
  height: 17px;
  line-height: 17px;
  border-radius: 9px;
  transition: background-color 0.2s ease, color 0.2s ease;
}
.search-form .el-button {
  border-radius: var(--radius-sm);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.search-form .el-button:not(:disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}
.order-no {
  font-family: var(--font-mono);
  color: #3b4a6b;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.cell-icon {
  color: #9aa3b2;
  margin-right: 6px;
}
.cell-time {
  color: #4a5568;
  font-variant-numeric: tabular-nums;
  font-size: 13px;
}
.cell-text {
  color: #4a5568;
  font-size: 13px;
}
.cell-amount {
  color: var(--color-price);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-mono);
}
.aftersale-flag {
  margin-top: 4px;
}
.pay-countdown {
  margin-top: 4px;
  font-size: 12px;
}
.order-action-icon { width: 30px; height: 30px; padding: 0; font-size: 15px; }
.desktop-orders .table-actions { flex-wrap: nowrap; gap: 6px; white-space: nowrap; }
.item-cards {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 0;
}
.item-card {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.item-thumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  border: 1px solid #eef0f4;
  flex-shrink: 0;
}
.item-thumb-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  background: #f5f7fa;
}
.item-info {
  min-width: 0;
  text-align: left;
}
.item-name {
  font-size: 13px;
  color: #1f2733;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}
.item-name:hover {
  color: var(--color-primary);
}
.item-meta {
  font-size: 12px;
  color: #9aa3b2;
  font-variant-numeric: tabular-nums;
}
.mobile-orders { display: none; }
@media (max-width: 768px) {
  .desktop-orders { display: none; }
  .mobile-orders { display: grid; gap: 12px; min-height: 80px; }
  .mobile-order-card { min-width: 0; border: 1px solid #e8ecf5; border-radius: 12px; padding: 14px; }
  .mobile-order-head, .mobile-order-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .mobile-order-head .order-no { min-width: 0; overflow-wrap: anywhere; }
  .mobile-order-time { color: #8a93a4; font-size: 12px; margin: 6px 0 12px; }
  .mobile-order-card .item-card { margin-bottom: 8px; }
  .mobile-order-meta { border-top: 1px solid #eef0f4; padding-top: 10px; margin-top: 10px; font-size: 12px; color: #6b7280; }
  .mobile-order-meta span { min-width: 0; overflow-wrap: anywhere; }
  .mobile-order-meta strong { flex-shrink: 0; }
  .mobile-order-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .mobile-order-actions .order-action-icon { width: 36px; height: 36px; }
  .mobile-order-actions .order-action-icon + .order-action-icon { margin-left: 0; }
  .search-form { padding: 12px; }
  .search-actions { margin-left: 0 !important; }
  .pagination-wrap { overflow-x: auto; }
}
</style>

<style>
.my-order-list .pill-tabs .el-tabs__item.is-active .el-badge__content {
  background: rgba(255, 255, 255, 0.28);
  color: #fff;
}
</style>
