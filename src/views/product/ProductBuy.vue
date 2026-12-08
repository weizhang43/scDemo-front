<template>
  <div class="product-buy detail-page">
    <el-card v-loading="loading">
      <div slot="header" class="card-header">
        <div class="header-left">
          <span class="card-title">商品下单</span>
          <span v-if="product" class="header-meta mono">ID #{{ product.pId }}</span>
        </div>
        <div class="header-actions">
          <el-button type="default" plain icon="el-icon-service" @click="goService">智能客服</el-button>
          <el-button type="default" plain icon="el-icon-back" @click="goBack">返回列表</el-button>
        </div>
      </div>

      <div v-if="product" class="detail-body">
        <div class="detail-hero">
          <div class="hero-image-wrap">
            <el-image
              v-if="product.imageUrl"
              :src="product.imageUrl"
              :preview-src-list="[product.imageUrl]"
              fit="cover"
              class="hero-image"
            />
            <div v-else class="hero-icon">
              <i class="el-icon-goods"></i>
            </div>
          </div>
          <div class="hero-info">
            <div class="hero-name-row">
              <div class="hero-name">{{ product.pName }}</div>
              <button
                type="button"
                class="fav-btn"
                :class="{ 'is-faved': isFaved }"
                :aria-label="isFaved ? '取消收藏' : '收藏商品'"
                @click="toggleFavorite"
              >
                <i :class="isFaved ? 'el-icon-star-on' : 'el-icon-star-off'" />
                <span>{{ isFaved ? '已收藏' : '收藏' }}</span>
              </button>
            </div>
            <div class="hero-sub">
              <span class="hero-price">¥ {{ unitPrice }}</span>
              <template v-if="product.discount">
                <span class="hero-price-origin">¥ {{ product.price }}</span>
                <el-tag type="danger" size="mini" effect="dark">{{ discountText }}</el-tag>
              </template>
              <el-tag :type="product.isExpired === 1 ? 'danger' : 'success'" size="mini" effect="light">
                {{ product.isExpired === 1 ? '已过期' : '正常' }}
              </el-tag>
              <el-tag v-if="soldOut" type="info" size="mini" effect="light">已售罄</el-tag>
            </div>
          </div>
        </div>

        <div class="buy-block">
          <div class="buy-title">填写订单</div>
          <el-form label-width="90px" class="buy-form">
            <el-form-item label="购买数量">
              <el-input-number
                v-model="quantity"
                :min="1"
                :max="maxQuantity"
                :disabled="!canBuy"
                controls-position="right"
              />
              <span class="form-tip">最多可购买 {{ maxQuantity }} 件</span>
            </el-form-item>
            <el-form-item label="收货地址">
              <el-select
                v-model="addressId"
                placeholder="请选择收货地址"
                :disabled="!canBuy || !addressList.length"
                class="address-select"
              >
                <el-option
                  v-for="addr in addressList"
                  :key="addr.aId"
                  :label="formatAddressLabel(addr)"
                  :value="addr.aId"
                />
              </el-select>
              <el-button v-if="!addressList.length" type="warning" plain size="small" icon="el-icon-plus" class="action-add" @click="goAddress">
                暂无收货地址，去添加
              </el-button>
            </el-form-item>
            <el-form-item label="使用优惠券">
              <coupon-select :order-amount="Number(totalAmount)" :disabled="!canBuy" @change="onCouponChange" />
            </el-form-item>
            <el-form-item label="合计金额">
              <span class="total-text">¥ {{ payAmount }}</span>
              <span v-if="coupon" class="form-tip coupon-off">已优惠 ¥ {{ coupon.couponAmount.toFixed(2) }}</span>
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                icon="el-icon-wallet"
                :loading="submitting"
                :disabled="!canBuy"
                @click="handleSubmit"
              >下单支付</el-button>
              <el-button
                icon="el-icon-shopping-cart-1"
                :loading="addingCart"
                :disabled="!canBuy"
                @click="handleAddToCart"
              >加入购物车</el-button>
              <span v-if="!canBuy" class="form-tip">{{ disabledReason }}</span>
            </el-form-item>
          </el-form>
        </div>

        <div class="spec-title">商品信息</div>
        <el-descriptions :column="2" border class="detail-desc">
          <el-descriptions-item label="库存">
            <span :class="{ 'stock-low': product.stock != null && product.stock < 10 }">
              {{ product.stock == null ? '-' : product.stock }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="保质期">{{ product.shelfLife }} 天</el-descriptions-item>
          <el-descriptions-item label="生产日期">
            <i class="el-icon-date desc-icon"></i>{{ formatDate(product.productionDate) }}
          </el-descriptions-item>
          <el-descriptions-item label="产地">
            <i class="el-icon-location-outline desc-icon"></i>{{ product.origin || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="厂家名称" :span="2">{{ product.manufacturer || '-' }}</el-descriptions-item>
        </el-descriptions>

        <product-review-list :p-id="product.pId" />

        <div v-if="recommends.length" class="spec-title">猜你喜欢</div>
        <el-row v-if="recommends.length" :gutter="14" class="recommend-row">
          <el-col v-for="rec in recommends" :key="rec.pId" :xs="12" :sm="8" :md="4">
            <div class="recommend-card" @click="goRecommend(rec)">
              <el-image v-if="rec.imageUrl" :src="rec.imageUrl" fit="cover" class="recommend-image">
                <div slot="error" class="recommend-fallback"><i class="el-icon-picture-outline" /></div>
              </el-image>
              <div v-else class="recommend-fallback"><i class="el-icon-picture-outline" /></div>
              <div class="recommend-name" :title="rec.pName">{{ rec.pName }}</div>
              <div class="recommend-price">¥ {{ rec.effectivePrice != null ? rec.effectivePrice : rec.price }}</div>
            </div>
          </el-col>
        </el-row>
      </div>

      <el-empty v-else-if="!loading" description="未找到商品信息" />
    </el-card>
  </div>
</template>

<script>
import { getProductById, getFavoriteStatus, favoriteProduct, unfavoriteProduct, recordBrowse, getRecommendProducts } from '../../api/product';
import { getMyAddressList } from '../../api/address';
import { placeOrderV2 } from '../../api/order';
import { addToCart } from '../../api/cart';
import ProductReviewList from '../../components/ProductReviewList.vue';
import CouponSelect from '../../components/CouponSelect.vue';

export default {
  name: 'ProductBuy',
  components: { ProductReviewList, CouponSelect },
  data() {
    return {
      product: null,
      addressList: [],
      addressId: null,
      quantity: 1,
      coupon: null,
      loading: false,
    submitting: false,
    addingCart: false,
    favSubmitting: false,
    isFaved: false,
    recommends: []
    };
  },
  computed: {
    soldOut() {
      return !!this.product && this.product.stock === 0;
    },
    maxQuantity() {
      const stock = this.product && this.product.stock;
      return stock == null || stock < 0 ? 0 : Number(stock);
    },
    canBuy() {
      return !!this.product && !this.soldOut && this.product.isExpired !== 1 && this.product.status !== 0;
    },
    disabledReason() {
      if (!this.product) return '';
      if (this.product.status === 0) return '该商品已下架';
      if (this.soldOut) return '该商品已售罄';
      if (this.product.isExpired === 1) return '该商品已过期，无法下单';
      return '';
    },
    totalAmount() {
      return (this.unitPrice * (Number(this.quantity) || 0)).toFixed(2);
    },
    payAmount() {
      const total = Number(this.totalAmount);
      const off = this.coupon ? this.coupon.couponAmount : 0;
      return Math.max(total - off, 0).toFixed(2);
    },
    /** 服务端权威单价：有折扣即折后价。下单金额由服务端重算，这里只负责展示与比对 */
    unitPrice() {
      if (!this.product) return 0;
      const p = this.product.effectivePrice != null ? this.product.effectivePrice : this.product.price;
      return Number(p) || 0;
    },
    discountText() {
      const d = this.product && this.product.discount;
      if (!d) return '';
      return `${(d / 10).toFixed(1).replace(/\.0$/, '')} 折`;
    }
  },
  watch: {
    // 多标签页复用同一组件：从推荐位跳另一个商品时路由参数变化，需整体重载
    '$route.params.id'() {
      if (this.$route.name === 'ProductBuy') {
        this.quantity = 1;
        this.coupon = null;
        this.fetchProduct();
        this.loadAddresses();
        this.loadFavoriteStatus();
        this.recordFootprint();
        this.loadRecommends();
      }
    }
  },
  created() {
    this.fetchProduct();
    this.loadAddresses();
    this.loadFavoriteStatus();
    this.recordFootprint();
    this.loadRecommends();
  },
  methods: {
    loadFavoriteStatus() {
      const id = this.$route.params.id;
      if (!id) return;
      getFavoriteStatus(id)
        .then(res => { this.isFaved = !!res.daoResult; })
        .catch(() => { this.isFaved = false; });
    },
    toggleFavorite() {
      const id = this.$route.params.id;
      if (!id || this.favSubmitting) return;
      this.favSubmitting = true;
      const action = this.isFaved ? unfavoriteProduct(id) : favoriteProduct(id);
      action.then(() => {
        this.isFaved = !this.isFaved;
        this.$message.success(this.isFaved ? '已加入收藏' : '已取消收藏');
        this.loadRecommends();
      }).catch(() => {}).finally(() => { this.favSubmitting = false; });
    },
    recordFootprint() {
      const id = this.$route.params.id;
      if (!id) return;
      recordBrowse(id).catch(() => {});
    },
    loadRecommends() {
      getRecommendProducts(6)
        .then(res => {
          const list = (res && res.dataList) || [];
          const currentId = Number(this.$route.params.id);
          this.recommends = list.filter(item => item.pId !== currentId).slice(0, 6);
        })
        .catch(() => { this.recommends = []; });
    },
    goRecommend(rec) {
      this.$router.push('/product-buy/' + rec.pId).catch(() => {});
    },
    fetchProduct() {
      const id = this.$route.params.id;
      if (!id) return;
      this.loading = true;
      // GET /product/{id} 返回裸 Product，没有 ResponseDto 包装
      getProductById(id)
        .then(res => {
          this.product = res;
        })
        .catch(() => {
          this.product = null;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    loadAddresses() {
      const user = this.$store.state.userInfo || {};
      const uId = user.uId;
      if (!uId) {
        this.addressList = [];
        this.addressId = null;
        return;
      }
      getMyAddressList()
        .then(res => {
          const list = res.dataList || [];
          this.addressList = Array.isArray(list) ? list : [];
          const def = this.addressList.find(a => a.isDefault === 1);
          this.addressId = def ? def.aId : (this.addressList[0] && this.addressList[0].aId) || null;
        })
        .catch(() => {
          this.addressList = [];
          this.addressId = null;
        });
    },
    formatAddressLabel(addr) {
      if (!addr) return '';
      const region = [addr.province, addr.city, addr.district].filter(v => v).join('');
      return `${addr.consignee} ${addr.phone} ${region}${addr.detail || ''}${addr.isDefault === 1 ? '（默认）' : ''}`;
    },
    onCouponChange(c) {
      this.coupon = c;
    },
    handleSubmit() {
      if (!this.canBuy) {
        this.$message.warning(this.disabledReason || '该商品暂不可购买');
        return;
      }
      if (!this.addressId) {
        this.$message.warning('请选择收货地址');
        return;
      }
      if (!this.quantity || this.quantity < 1) {
        this.$message.warning('请填写下单数量');
        return;
      }
      if (this.quantity > this.maxQuantity) {
        this.$message.warning(`下单数量不能大于库存（${this.maxQuantity}）`);
        return;
      }
      if (this.submitting) return;
      this.$confirm(
        `确认下单「${this.product.pName}」× ${this.quantity}，应付 ¥${this.payAmount}？`,
        '下单确认',
        { confirmButtonText: '确认下单', cancelButtonText: '再想想', type: 'info' }
      )
        .then(() => {
          this.submitting = true;
          return placeOrderV2({
            addressId: this.addressId,
            orderStatus: 0,
            couponId: this.coupon ? this.coupon.couponId : null,
            expectedPayAmount: this.coupon ? Number(this.payAmount) : null,
            items: [{ pId: this.product.pId, quantity: this.quantity, expectedPrice: this.unitPrice }]
          });
        })
        // 订单落在待支付态，主键从 daoResult.oid 取（Jackson 把 getOId() 序列化成 oid）
        .then(res => {
          const oid = (res && res.daoResult && res.daoResult.oid) || null;
          if (oid) {
            this.$router.push('/pay/' + oid);
            return;
          }
          // 拿不到主键就退回原行为，绝不把已成立的订单报成失败
          this.$message.success('下单成功，请到我的订单完成支付');
          this.quantity = 1;
          this.fetchProduct();
        })
        .catch(err => {
          // 用户点"再想想"取消确认时 err 为 'cancel'，不应回源；业务/网络失败才回源刷新价格库存
          if (err !== 'cancel' && err !== 'close') this.fetchProduct();
        })
        .finally(() => {
          this.submitting = false;
        });
    },
    /** 加购不需要收货地址，服务端按 (uId, pId) 累加数量并按实时库存截断 */
    handleAddToCart() {
      if (!this.canBuy) return;
      if (this.quantity > this.maxQuantity) {
        this.$message.warning(`加购数量不能大于库存（${this.maxQuantity}）`);
        return;
      }
      this.addingCart = true;
      addToCart({ pId: this.product.pId, quantity: this.quantity })
        .then(res => {
          const r = res.daoResult || {};
          if (r.capped) {
            this.$message.warning(`已达该商品可购上限 ${r.quantity} 件`);
          } else {
            this.$message.success('已加入购物车');
          }
          // 直接用返回体里的条目数刷角标，不再多发一次 /count
          if (r.cartCount != null) {
            this.$store.commit('SET_CART_COUNT', r.cartCount);
          }
        })
        .catch(() => {})
        .finally(() => {
          this.addingCart = false;
        });
    },
    goBack() {
      this.$router.push('/gallery');
    },
    goAddress() {
      const user = this.$store.state.userInfo || {};
      this.$router.push(`/user/${user.uId}/address`);
    },
    goService() {
      this.$router.push('/customer-service');
    },
    formatDate(d) {
      if (!d) return '-';
      const s = String(d);
      return s.length >= 10 ? s.substring(0, 10) : s;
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
.hero-name-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.hero-name-row .hero-name {
  flex: 1;
  min-width: 0;
}
.fav-btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid #e6e9f5;
  background: #fff;
  color: #8a93a4;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.fav-btn:hover {
  color: #f7ba2a;
  border-color: #f7ba2a;
}
.fav-btn.is-faved {
  color: #f7ba2a;
  border-color: #f7ba2a;
  background: rgba(247, 186, 42, 0.08);
}
.recommend-row {
  margin-top: 12px;
}
.recommend-card {
  background: #fff;
  border: 1px solid #eef0f4;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 14px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.recommend-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(31, 41, 59, 0.1);
}
.recommend-image {
  width: 100%;
  height: 110px;
  display: block;
}
.recommend-image .el-image__inner {
  object-fit: cover;
}
.recommend-fallback {
  height: 110px;
  display: grid;
  place-items: center;
  color: #c3c9d4;
  font-size: 26px;
  background: #f7f8fb;
}
.recommend-name {
  font-size: 13px;
  color: #1f2733;
  padding: 8px 10px 2px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.recommend-price {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-price);
  padding: 2px 10px 10px;
  font-variant-numeric: tabular-nums;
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
.hero-image-wrap {
  flex-shrink: 0;
}
.hero-image {
  width: 120px;
  height: 120px;
  border-radius: 12px;
  border: 1px solid #e6e9f5;
  display: block;
}
.hero-price {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-price);
  font-variant-numeric: tabular-nums;
}
.hero-price-origin {
  font-size: 14px;
  color: #9aa3b2;
  text-decoration: line-through;
  font-variant-numeric: tabular-nums;
}
.stock-low {
  color: #e6a23c;
  font-weight: 600;
}
.spec-title { margin: 24px 0 12px; font-size: 15px; font-weight: 600; color: #1f2733; }
.buy-block {
  margin: 22px 0;
  padding: 18px 20px 4px;
  background: linear-gradient(180deg, #fafbff 0%, #f3f5fb 100%);
  border: 1px solid #e8ecf5;
  border-radius: 12px;
}
.buy-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2733;
  margin-bottom: 16px;
}
.address-select {
  width: 420px;
  max-width: 100%;
}
.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: #8a93a4;
}
.total-text {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-price);
  font-variant-numeric: tabular-nums;
}
.coupon-off {
  color: #67c23a;
}
@media (max-width: 768px) {
  .address-select {
    width: 100%;
  }
}
</style>
