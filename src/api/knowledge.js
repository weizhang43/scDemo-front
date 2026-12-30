import request from '../utils/request';
import { getToken, getUser } from '../utils/auth';

const VIEW_DURATION_QUEUE_PREFIX = 'knowledge-view-duration-queue:';
let viewDurationFlushPromise = null;
let viewDurationFlushKey = '';

function viewDurationQueueKey() {
  const user = getUser() || {};
  return `${VIEW_DURATION_QUEUE_PREFIX}${user.uId || 'anonymous'}`;
}

function readViewDurationQueue(key) {
  try {
    const queue = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(queue) ? queue.filter(item => item && item.id && Number(item.duration) > 0) : [];
  } catch (e) {
    return [];
  }
}

function writeViewDurationQueue(key, queue) {
  try {
    if (queue.length) localStorage.setItem(key, JSON.stringify(queue));
    else localStorage.removeItem(key);
  } catch (e) { /* 本地存储不可用时仍保留本次在线上报 */ }
}

function enqueueViewDuration(id, duration) {
  const seconds = Math.floor(Number(duration));
  if (!id || !Number.isFinite(seconds) || seconds <= 0) return;
  const key = viewDurationQueueKey();
  const queue = readViewDurationQueue(key);
  const existing = queue.find(item => String(item.id) === String(id));
  if (existing) existing.duration = Number(existing.duration) + seconds;
  else queue.push({ id, duration: seconds });
  writeViewDurationQueue(key, queue);
}

function removeReportedDuration(key, id, duration) {
  const queue = readViewDurationQueue(key);
  const existing = queue.find(item => String(item.id) === String(id));
  if (existing) existing.duration = Number(existing.duration) - duration;
  writeViewDurationQueue(key, queue.filter(item => Number(item.duration) > 0));
}

// 新增知识点
export function addKnowledge(data) {
  return request({
    url: '/user/knowledge',
    method: 'post',
    data
  });
}

// 更新知识点答案
export function updateKnowledgeAnswer(id, answer) {
  return request({
    url: `/user/knowledge/${id}/answer`,
    method: 'put',
    data: { answer }
  });
}

// 下一题，currentId 为当前题 id，首次不传；tag 为标签筛选；type 为范围筛选；mastered 为掌握状态筛选
export function getNextKnowledge(currentId, tag, type, mastered, config) {
  return request({
    url: '/user/knowledge/next',
    method: 'get',
    params: { currentId, tag, type, mastered },
    ...config
  });
}

// 按关键字搜索题干（自动补全）；tag/type/mastered 语义同 getNextKnowledge
export function searchKnowledge(keyword, tag, type, mastered) {
  return request({
    url: '/user/knowledge/search',
    method: 'get',
    params: { keyword, tag, type, mastered }
  });
}

// 按 id 取题，用于恢复上次浏览位置；mastered 语义同 getNextKnowledge；config 可传 skipGlobalError
export function getKnowledgeById(id, type, mastered, config) {
  return request({
    url: `/user/knowledge/${id}`,
    method: 'get',
    params: { type, mastered },
    ...config
  });
}

// 按标签取题目列表（含笔记），metric 为 count/favorite/note/mastered/duration
export function getKnowledgeByTag(tag, metric) {
  return request({
    url: '/user/knowledge/byTag',
    method: 'get',
    params: { tag, metric }
  });
}

// 上一题，currentId 为当前题 id；tag/type/mastered 语义同 getNextKnowledge
export function getPrevKnowledge(currentId, tag, type, mastered, config) {
  return request({
    url: '/user/knowledge/prev',
    method: 'get',
    params: { currentId, tag, type, mastered },
    ...config
  });
}

// 随机一题，tag/type/mastered 语义同 getNextKnowledge
export function getRandomKnowledge(tag, type, mastered, config) {
  return request({
    url: '/user/knowledge/random',
    method: 'get',
    params: { tag, type, mastered },
    ...config
  });
}

// 按题号跳转（在当前筛选范围内的序号，从 1 开始）；tag/type/mastered 语义同 getNextKnowledge
export function getKnowledgeByIndex(index, tag, type, mastered) {
  return request({
    url: '/user/knowledge/byIndex',
    method: 'get',
    params: { index, tag, type, mastered }
  });
}

// 查看答案，同时记录查看进度
export function viewKnowledge(id) {
  return request({
    url: `/user/knowledge/view/${id}`,
    method: 'post'
  });
}

// 上报一次刷题耗时（秒）
export function reportViewDuration(id, duration) {
  return request({
    url: `/user/knowledge/viewDuration/${id}`,
    method: 'post',
    params: { duration },
    skipGlobalError: true
  });
}

// 串行补报，避免心跳、切题和统计刷新并发时重复上报同一条本地记录
export function flushPendingViewDurationReports() {
  const key = viewDurationQueueKey();
  if (viewDurationFlushPromise) {
    if (viewDurationFlushKey === key) return viewDurationFlushPromise;
    return viewDurationFlushPromise.then(() => flushPendingViewDurationReports());
  }
  viewDurationFlushKey = key;
  viewDurationFlushPromise = (async () => {
    let next = readViewDurationQueue(key)[0];
    while (next) {
      const seconds = Math.floor(Number(next.duration));
      try {
        await reportViewDuration(next.id, seconds);
      } catch (e) {
        return false;
      }
      removeReportedDuration(key, next.id, seconds);
      next = readViewDurationQueue(key)[0];
    }
    return true;
  })().finally(() => {
    viewDurationFlushPromise = null;
    viewDurationFlushKey = '';
  });
  return viewDurationFlushPromise;
}

// 先持久化再上报；失败记录会保留，在心跳、网络恢复或下次进入页面时重试
export function reportViewDurationReliable(id, duration) {
  const seconds = Math.floor(Number(duration));
  if (!id || !Number.isFinite(seconds) || seconds < 2) return Promise.resolve(false);
  enqueueViewDuration(id, seconds);
  return flushPendingViewDurationReports();
}

// 页面卸载时与普通接口保持一致，duration 统一放在 query 中
export function sendViewDurationOnUnload(id, duration) {
  const seconds = Math.floor(Number(duration));
  if (!id || !Number.isFinite(seconds) || seconds < 2) return false;
  const url = `/user/knowledge/viewDuration/${id}?duration=${encodeURIComponent(seconds)}`;
  const token = getToken();
  if (token && typeof window.fetch === 'function') {
    try {
      window.fetch(url, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token },
        credentials: 'include',
        keepalive: true
      }).then(response => {
        if (!response.ok) enqueueViewDuration(id, seconds);
      }).catch(() => enqueueViewDuration(id, seconds));
      return true;
    } catch (e) { /* 继续尝试 sendBeacon */ }
  }
  if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
    try {
      if (navigator.sendBeacon(url)) return true;
    } catch (e) { /* 继续尝试 fetch */ }
  }
  if (typeof window.fetch === 'function') {
    try {
      window.fetch(url, { method: 'POST', credentials: 'include', keepalive: true })
        .then(response => {
          if (!response.ok) enqueueViewDuration(id, seconds);
        })
        .catch(() => enqueueViewDuration(id, seconds));
      return true;
    } catch (e) { /* 存入本地队列 */ }
  }
  enqueueViewDuration(id, seconds);
  return false;
}

// 切换收藏
export function favoriteKnowledge(id) {
  return request({
    url: `/user/knowledge/favorite/${id}`,
    method: 'post'
  });
}

// 忽略（逻辑删除）
export function ignoreKnowledge(id) {
  return request({
    url: `/user/knowledge/ignore/${id}`,
    method: 'post'
  });
}

// 取消掌握（恢复已忽略的题）
export function unignoreKnowledge(id) {
  return request({
    url: `/user/knowledge/unignore/${id}`,
    method: 'post'
  });
}

// 添加笔记
export function addKnowledgeNote(id, content) {
  return request({
    url: `/user/knowledge/${id}/note`,
    method: 'post',
    data: { content }
  });
}

// 查询笔记列表
export function getKnowledgeNotes(id) {
  return request({
    url: `/user/knowledge/${id}/notes`,
    method: 'get'
  });
}

// 编辑笔记
export function updateKnowledgeNote(noteId, data) {
  return request({
    url: `/user/knowledge/note/${noteId}`,
    method: 'put',
    data
  });
}

// 删除笔记
export function deleteKnowledgeNote(noteId) {
  return request({
    url: `/user/knowledge/note/${noteId}`,
    method: 'delete'
  });
}

// 按标签统计总数与已学习数（mastered/type 过滤口径与刷题查询一致），用于标签下拉框进度展示
export function getKnowledgeTagStats(params) {
  return request({
    url: '/user/knowledge/tagStats',
    method: 'get',
    params
  });
}

// 时间维度：近七天每日刷题统计（刷题数/收藏数/笔记数/掌握数/刷题时长）
export function getKnowledgeDailyStats() {
  return request({
    url: '/user/knowledge/stats/daily',
    method: 'get'
  });
}

// 单日统计：按日期（yyyy-MM-dd）查询刷题/收藏/笔记/掌握/耗时
export function getKnowledgeDailyStatByDate(date) {
  return request({
    url: `/user/knowledge/stats/daily/${date}`,
    method: 'get'
  });
}

// 学习统计页首屏聚合：近七天 + 标签 + TOP10 + 指定日 + 前一日
export function getKnowledgeStatsOverview(date) {
  return request({
    url: '/user/knowledge/stats/overview',
    method: 'get',
    params: { date }
  });
}

// 某日某类型（view/favorite/mastered）对应的题目列表（含答案与笔记）
export function getKnowledgeDailyQuestions(date, type) {
  return request({
    url: `/user/knowledge/stats/daily/${date}/questions`,
    method: 'get',
    params: { type }
  });
}

// 某日刷题耗时按题目聚合（秒），用于玫瑰图
export function getKnowledgeDailyDurationByQuestion(date) {
  return request({
    url: `/user/knowledge/stats/daily/${date}/durationByQuestion`,
    method: 'get'
  });
}

// 某日已刷题中随机取 5 道（含答案与笔记）
export function getKnowledgeDailyRandomPractice(date) {
  return request({
    url: `/user/knowledge/stats/daily/${date}/randomPractice`,
    method: 'get'
  });
}

// 标签维度：各标签数量/耗时/收藏/笔记/掌握统计
export function getKnowledgeTagDetailStats() {
  return request({
    url: '/user/knowledge/stats/tag',
    method: 'get'
  });
}

// 试题维度：添加笔记次数前十 / 耗时前十 / 查看次数前十
export function getKnowledgeQuestionTopStats() {
  return request({
    url: '/user/knowledge/stats/questionTop',
    method: 'get'
  });
}
