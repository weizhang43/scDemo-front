import request from '../utils/request';
import { withMerchantScope } from '../utils/merchant-scope';

/** 秒杀活动分页列表，pId 非空时只看某个商品 */
export function seckillPageQuery(params) {
  return request({
    url: '/product/seckill/pageQuery',
    method: 'get',
    params: withMerchantScope(params)
  });
}

/** 顾客侧：进行中 + 即将开始的秒杀活动，带剩余名额 */
export function activeSeckillList() {
  return request({
    url: '/product/seckill/active',
    method: 'get'
  });
}

export function getSeckillDetail(id) {
  return request({
    url: `/product/seckill/detail/${id}`,
    method: 'get'
  });
}

/** 顾客侧：已结束的历史秒杀活动。后端未就绪时空态兜底，不影响其他页签 */
export function historySeckillList() {
  return request({
    url: '/product/seckill/history',
    method: 'get',
    skipGlobalError: true
  });
}

/** 发布秒杀活动：{ pId, seckillPrice, seckillStock, startTime, endTime } */
export function createSeckill(data) {
  return request({
    url: '/product/seckill',
    method: 'post',
    data
  });
}

/** 取消秒杀活动（置为已取消，不删行） */
export function cancelSeckill(id) {
  return request({
    url: `/product/seckill/${id}`,
    method: 'delete'
  });
}

/** 顾客侧：我的秒杀订单记录 */
export function getMySeckillRecords(params) {
  return request({
    url: '/order/seckill/my-records',
    method: 'get',
    params
  });
}
