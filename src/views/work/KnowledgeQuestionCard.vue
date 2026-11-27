<template>
  <div class="kq-card">
    <el-tabs v-model="tab" class="kq-tabs">
      <el-tab-pane label="题干" name="question">
        <div class="kq-content kq-question" v-html="item.question || '暂无题干'" />
      </el-tab-pane>
      <el-tab-pane label="答案" name="answer">
        <div v-if="item.answer" class="kq-content kq-answer" v-html="item.answer" />
        <div v-else class="kq-empty">暂无答案</div>
      </el-tab-pane>
      <el-tab-pane label="笔记" name="notes">
        <div v-if="item.notes && item.notes.length" class="kq-notes">
          <div v-for="n in item.notes" :key="n.id" class="kq-note-item">
            <div class="kq-note-content">{{ n.content }}</div>
            <div class="kq-note-time">{{ n.createTime }}</div>
          </div>
        </div>
        <div v-else class="kq-empty">暂无笔记</div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
export default {
  name: 'KnowledgeQuestionCard',
  props: {
    item: { type: Object, required: true }
  },
  data() {
    return { tab: 'question' };
  },
  watch: {
    'item.id'() {
      this.tab = 'question';
    }
  }
};
</script>

<style scoped>
.kq-card {
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  background: #fff;
}
.kq-tabs >>> .el-tabs__header {
  margin: 0;
  padding: 0 20px;
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
}
.kq-tabs >>> .el-tabs__nav-wrap::after {
  height: 1px;
  background: #f0f0f0;
}
.kq-tabs >>> .el-tabs__item {
  height: 44px;
  padding: 0 16px;
  color: rgba(0, 0, 0, 0.65);
  font-size: 14px;
  line-height: 44px;
}
.kq-tabs >>> .el-tabs__item.is-active {
  color: #1677ff;
  font-weight: 500;
}
.kq-tabs >>> .el-tabs__item:hover {
  color: #1677ff;
}
.kq-tabs >>> .el-tabs__active-bar {
  height: 2px;
  background: #1677ff;
}
.kq-tabs >>> .el-tabs__content {
  padding: 20px;
}
.kq-content {
  color: rgba(0, 0, 0, 0.88);
  font-size: 14px;
  line-height: 1.75;
  word-break: break-word;
  max-height: 360px;
  padding-right: 4px;
  overflow-y: auto;
}
.kq-content::-webkit-scrollbar,
.kq-notes::-webkit-scrollbar {
  width: 6px;
}
.kq-content::-webkit-scrollbar-thumb,
.kq-notes::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.15);
}
.kq-content::-webkit-scrollbar-track,
.kq-notes::-webkit-scrollbar-track {
  background: transparent;
}
.kq-question >>> img,
.kq-answer >>> img {
  max-width: 100%;
  border-radius: 4px;
}
.kq-question >>> p,
.kq-answer >>> p {
  margin: 0 0 12px;
}
.kq-question >>> p:last-child,
.kq-answer >>> p:last-child {
  margin-bottom: 0;
}
.kq-empty {
  padding: 40px 0;
  color: rgba(0, 0, 0, 0.45);
  font-size: 14px;
  text-align: center;
}
.kq-notes {
  max-height: 360px;
  padding-right: 4px;
  overflow-y: auto;
}
.kq-note-item {
  padding: 12px 16px;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  background: #fafafa;
  margin-bottom: 12px;
}
.kq-note-item:last-child {
  margin-bottom: 0;
}
.kq-note-content {
  color: rgba(0, 0, 0, 0.88);
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.kq-note-time {
  margin-top: 8px;
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .kq-tabs >>> .el-tabs__header {
    padding: 0 12px;
  }
  .kq-tabs >>> .el-tabs__item {
    height: 40px;
    padding: 0 12px;
    font-size: 13px;
    line-height: 40px;
  }
  .kq-tabs >>> .el-tabs__content {
    padding: 16px;
  }
  .kq-content,
  .kq-notes {
    max-height: 300px;
  }
  .kq-note-item {
    padding: 12px;
  }
}
</style>
