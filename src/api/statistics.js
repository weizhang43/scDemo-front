import request from '../utils/request';
import { withMerchantScope } from '../utils/merchant-scope';

export function getProductTypeCount(params) {
  return request({
    url: '/product/statistics/typeCount',
    method: 'get',
    params: withMerchantScope(params)
  });
}

export function getTypeSales(params) {
  return request({
    url: '/order/statistics/typeSales',
    method: 'get',
    params: withMerchantScope(params)
  });
}

export function getMonthlySales(params) {
  return request({
    url: '/order/statistics/monthlySales',
    method: 'get',
    params: withMerchantScope(params)
  });
}

export function getUserDistribution() {
  return request({
    url: '/user/statistics/userDistribution',
    method: 'get'
  });
}

/** AI 评论情感分析 */
export function getReviewSentiment() {
  return request({ url: '/order/ai/review-sentiment', method: 'get' });
}
