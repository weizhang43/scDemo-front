import request from '../utils/request';

// 新增知识点
export function addKnowledge(data) {
  return request({
    url: '/user/knowledge',
    method: 'post',
    data
  });
}

// 下一题，currentId 为当前题 id，首次不传；tag 为标签筛选；type 为类型筛选
export function getNextKnowledge(currentId, tag, type) {
  return request({
    url: '/user/knowledge/next',
    method: 'get',
    params: { currentId, tag, type }
  });
}

// 按关键字搜索题干（自动补全），tag 为标签筛选；type 为类型筛选
export function searchKnowledge(keyword, tag, type) {
  return request({
    url: '/user/knowledge/search',
    method: 'get',
    params: { keyword, tag, type }
  });
}

// 按 id 取题，用于恢复上次浏览位置
export function getKnowledgeById(id, type) {
  return request({
    url: `/user/knowledge/${id}`,
    method: 'get',
    params: { type }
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

// 上一题，currentId 为当前题 id；tag 为标签筛选；type 为类型筛选
export function getPrevKnowledge(currentId, tag, type) {
  return request({
    url: '/user/knowledge/prev',
    method: 'get',
    params: { currentId, tag, type }
  });
}

// 随机一题，tag 为标签筛选；type 为类型筛选
export function getRandomKnowledge(tag, type) {
  return request({
    url: '/user/knowledge/random',
    method: 'get',
    params: { tag, type }
  });
}

// 按题号跳转（在当前筛选范围内的序号，从 1 开始）
export function getKnowledgeByIndex(index, tag, type) {
  return request({
    url: '/user/knowledge/byIndex',
    method: 'get',
    params: { index, tag, type }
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
    params: { duration }
  });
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

// 按标签统计总数与已学习数，用于标签下拉框进度展示
export function getKnowledgeTagStats() {
  return request({
    url: '/user/knowledge/tagStats',
    method: 'get'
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
