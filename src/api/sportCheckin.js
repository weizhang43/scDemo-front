import request from '../utils/request';

export function addCheckin(data) {
  return request({ url: '/user/sportCheckin/add', method: 'post', data });
}

export function updateCheckin(data) {
  return request({ url: '/user/sportCheckin/update', method: 'put', data });
}

export function deleteCheckin(id) {
  return request({ url: `/user/sportCheckin/${id}`, method: 'delete' });
}

export function listCheckin(params) {
  return request({ url: '/user/sportCheckin/list', method: 'get', params });
}

export function getCalendar(params) {
  return request({ url: '/user/sportCheckin/calendar', method: 'get', params });
}

export function getStats(params) {
  return request({ url: '/user/sportCheckin/stats', method: 'get', params });
}

export function getSportTypes() {
  return request({ url: '/user/sportCheckin/typeList', method: 'get' });
}

export function getSetting() {
  return request({ url: '/user/sportCheckin/setting', method: 'get' });
}

export function saveSetting(data) {
  return request({ url: '/user/sportCheckin/setting', method: 'put', data });
}
