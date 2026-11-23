import request from '../utils/request';
import { withMerchantScope } from '../utils/merchant-scope';

export function queryOrder(params) {
  return request({
    url: '/order/queryOrder',
    method: 'get',
    params: withMerchantScope(params)
  });
}

export function orderStatusCount(params) {
  return request({
    url: '/order/statusCount',
    method: 'get',
    params: withMerchantScope(params)
  });
}

export function placeOrderV2(payload) {
  return request({
    url: '/order/placeOrderV2',
    method: 'post',
    data: payload
  });
}

/** 秒杀下单：立即返回 PENDING，需轮询 seckillResult 拿终态 */
export function seckill(payload) {
  return request({
    url: '/order/seckill',
    method: 'post',
    data: payload
  });
}

/** 轮询秒杀结果：PENDING / SUCCESS / FAILED / NONE */
export function seckillResult(activityId) {
  return request({
    url: '/order/seckill/result',
    method: 'get',
    params: { activityId }
  });
}

export function getOrderById(id) {
  return request({
    url: `/order/${id}`,
    method: 'get'
  });
}

export function updateOrderStatus(id, orderStatus) {
  return request({
    url: '/order/updateStatus',
    method: 'post',
    params: { id, orderStatus }
  });
}

/** 商家发货：填写快递公司与单号，订单 1(已支付)→3(已发货) */
export function shipOrder(id, shippingCompany, trackingNo) {
  return request({
    url: '/order/ship',
    method: 'post',
    params: { id, shippingCompany, trackingNo }
  });
}

/** 商家催付：给下单人发一条站内支付提醒消息 */
export function remindPay(id) {
  return request({
    url: '/order/remindPay',
    method: 'post',
    params: { id }
  });
}

/** 物流轨迹（模拟时间线），订单发货后可用 */
export function getLogistics(id) {
  return request({
    url: `/order/logistics/${id}`,
    method: 'get',
    skipGlobalError: true
  });
}

export function deleteOrder(id) {
  return request({
    url: `/order/${id}`,
    method: 'delete'
  });
}

export function exportOrder(params) {
  return request({
    url: '/order/export',
    method: 'get',
    params: withMerchantScope(params),
    responseType: 'blob'
  });
}
