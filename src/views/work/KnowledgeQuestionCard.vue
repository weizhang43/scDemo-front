<template>
  <div class="kq-card">
    <div class="kq-header">
      <span class="kq-index">{{ index }}</span>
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
              <div class="kq-note-content" v-html="n.content"></div>
              <div class="kq-note-time">{{ n.createTime }}</div>
            </div>
          </div>
          <div v-else class="kq-empty">暂无笔记</div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
export default {
  name: 'KnowledgeQuestionCard',
  props: {
    item: { type: Object, required: true },
    index: { type: [Number, String], default: null },
    defaultTab: { type: String, default: 'question' }
  },
  data() {
    return { tab: this.defaultTab };
  },
  watch: {
    'item.id'() {
      this.tab = this.defaultTab;
    }
  }
};
</script>

<style scoped>
.kq-card {
  overflow: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(31, 45, 77, 0.04);
}
.kq-header {
  display: flex;
  align-items: center;
}
.kq-index {
  flex-shrink: 0;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  margin: 10px 0 0 20px;
  padding: 0 6px;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.kq-tabs {
  flex: 1;
  min-width: 0;
}
.kq-tabs >>> .el-tabs__header {
  margin: 0;
  padding: 0 20px;
  background: transparent;
  border-bottom: 1px solid #f0f0f0;
}
.kq-tabs >>> .el-tabs__nav-wrap::after {
  display: none;
}
.kq-tabs >>> .el-tabs__item {
  height: 44px;
  padding: 0 16px;
  color: rgba(0, 0, 0, 0.65);
  font-size: 14px;
  line-height: 44px;
}
.kq-tabs >>> .el-tabs__item.is-active {
  color: #667eea;
  font-weight: 500;
}
.kq-tabs >>> .el-tabs__item:hover {
  color: #667eea;
}
.kq-tabs >>> .el-tabs__active-bar {
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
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
  position: relative;
  padding: 12px 16px 12px 20px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  background: #fafafa;
  margin-bottom: 12px;
}
.kq-note-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 3px;
  border-radius: 2px;
  background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
  opacity: 0.7;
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
.kq-note-content >>> img { max-width: 100%; }
.kq-note-content >>> p { margin: 0 0 6px; }
.kq-note-content >>> p:last-child { margin-bottom: 0; }
.kq-note-content >>> pre { padding: 10px 12px; border-radius: 6px; background: #f0f2f5; overflow-x: auto; white-space: pre; }
.kq-note-content >>> code { padding: 2px 5px; border-radius: 3px; background: #f0f2f5; color: #c0392b; font-size: 13px; }
.kq-note-content >>> pre code { padding: 0; background: transparent; color: inherit; }
.kq-note-content >>> blockquote { margin: 6px 0; padding: 6px 12px; border-left: 3px solid #667eea; background: #f7f8fc; color: #606266; }
.kq-note-content >>> ul, .kq-note-content >>> ol { padding-left: 22px; margin: 4px 0; }
.kq-note-time {
  margin-top: 8px;
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .kq-card {
    border-radius: 8px;
  }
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
    padding: 12px 12px 12px 16px;
  }
}
</style>
