<template>
  <div class="knowledge-pane" :class="{ 'knowledge-pane-mobile': mobile }">
    <div class="toolbar">
      <div class="toolbar-left">
        <el-radio-group v-model="mode" size="small" @change="handleModeChange">
          <el-radio-button label="recite"><i class="el-icon-reading" /> 背题模式</el-radio-button>
          <el-radio-button label="quiz"><i class="el-icon-edit-outline" /> 答题模式</el-radio-button>
        </el-radio-group>
        <el-select
          v-model="masterFilter"
          size="small"
          class="master-filter"
          placeholder="是否掌握"
          @change="handleMasterFilterChange"
        >
          <el-option v-for="m in MASTER_OPTIONS" :key="m.value" :label="m.label" :value="m.value" />
        </el-select>
        <el-select
          v-model="practiceScope"
          size="small"
          class="scope-filter"
          placeholder="刷题范围"
          @change="handlePracticeScopeChange"
        >
          <el-option v-for="s in SCOPES" :key="s.value" :label="s.label" :value="s.value" />
        </el-select>
        <el-select
          v-model="filterTag"
          size="small"
          class="tag-filter"
          placeholder="全部标签"
          clearable
          @change="handleTagFilterChange"
        >
          <el-option v-for="t in TAGS" :key="t.value" :label="tagOptionLabel(t.value, t.label)" :value="t.value" />
        </el-select>
        <el-autocomplete
          v-model="searchKeyword"
          size="small"
          class="search-input"
          prefix-icon="el-icon-search"
          placeholder="输入关键字搜索题干"
          :fetch-suggestions="querySearch"
          value-key="label"
          :trigger-on-focus="false"
          clearable
          @select="handleSearchSelect"
        />
      </div>
      <el-button v-if="!mobile" size="small" icon="el-icon-plus" class="action-add" @click="openAdd">添加知识点</el-button>
    </div>

    <div v-if="current" ref="knowledgeCard" :class="['knowledge-card', { 'is-favorite': isFavorite }, pageTurnClass]" v-loading="loading"
      @touchstart.passive="handleSwipeStart"
      @touchmove.passive="handleSwipeMove"
      @touchend="handleSwipeEnd"
      @touchcancel="handleSwipeCancel">
      <div class="question" :class="{ 'has-tag': current.tag }">
        <span v-if="current.tag" class="tag-corner">
          <span class="tag-ribbon" :class="tagColorClass(current.tag)" :title="tagName(current.tag)">
            <i :class="tagIcon(current.tag)" />
            <span class="tag-ribbon-label">{{ tagName(current.tag) }}</span>
          </span>
        </span>
        <div class="section-label question-header">
          <div class="question-title">
            <i class="el-icon-reading" /> 题干
            <el-tag v-if="isFavorite" type="danger" size="small" effect="plain" class="favorite-tag">★ 已收藏</el-tag>
            <el-tag v-if="isMastered" type="success" size="small" effect="plain" class="mastered-tag">✓ 已掌握</el-tag>
          </div>
          <div class="question-meta">
            <span class="meta-item timer-meta"><i class="el-icon-timer" /> 本次用时 <strong>{{ formatElapsedTime(viewDisplaySeconds) }}</strong></span>
            <span class="meta-item"><i class="el-icon-view" /> 已查看 {{ current.viewCount || 0 }} 次</span>
            <span v-if="!mobile && current.lastViewTime" class="meta-item"><i class="el-icon-time" /> 最后查看 {{ current.lastViewTime }}</span>
            <span v-if="!mobile" class="meta-item"><i class="el-icon-plus" /> 添加于 {{ current.addTime }}</span>
          </div>
        </div>
        <div class="question-body">
          <span v-if="hasPosition" class="question-no-prefix">Q{{ current.index }}:</span>
          <div class="rich-text question-text" v-html="current.question" />
        </div>
      </div>

      <el-divider class="qa-divider" />

      <div class="answer">
        <div v-if="!mobile" class="section-label answer-header">
          <div class="answer-title"><i class="el-icon-document" /> 答案</div>
          <div class="answer-actions">
            <el-button type="primary" plain size="small" icon="el-icon-view" @click="handleShowAnswer">{{ answerVisible ? '隐藏答案' : '查看答案' }}</el-button>
            <el-button v-if="answerVisible" :disabled="editingAnswer" plain size="small" icon="el-icon-edit" @click="startEditAnswer">编辑答案</el-button>
          </div>
        </div>
        <transition v-if="!mobile" name="el-fade-in">
          <div v-if="answerVisible" class="answer-content">
            <div v-if="editingAnswer" class="note-editor-wrap answer-editor-wrap">
              <Toolbar :editor="answerEditor" :defaultConfig="noteToolbarConfig" mode="default" class="note-editor-toolbar" />
              <Editor v-model="editAnswerContent" :defaultConfig="answerEditorConfig" mode="default" class="note-editor answer-editor" @onCreated="onAnswerEditorCreated" />
              <div class="note-input-actions answer-edit-actions">
                <el-button size="small" @click="cancelEditAnswer">取消</el-button>
                <el-button type="primary" size="small" :loading="editAnswerSaving" @click="handleEditAnswer">保存</el-button>
              </div>
            </div>
            <div
              v-else
              class="rich-text answer-view"
              v-html="boldAnswer(current.answer)"
            />
          </div>
        </transition>
        <el-collapse v-else v-model="answerPanel" class="answer-collapse">
          <el-collapse-item :title="answerExpanded ? '隐藏答案' : '查看答案'" name="answer">
            <div class="rich-text answer-collapse-body" v-html="boldAnswer(current.answer)" />
          </el-collapse-item>
        </el-collapse>
      </div>

      <div v-if="mobile && hasPosition" class="answer-position">
        <template v-if="!positionEditing">
          <span class="answer-position-current" title="点击题号跳转" @click="startEditPosition">{{ current.index }}</span>
          <span class="answer-position-sep">/</span>
          <span class="answer-position-total">{{ current.total }}</span>
        </template>
        <template v-else>
          <input
            ref="positionInput"
            v-model.number="positionInputValue"
            class="position-input"
            type="number"
            inputmode="numeric"
            :min="1"
            :max="current.total"
            @keyup.enter="commitPosition"
            @keyup.esc="cancelPosition"
            @blur="commitPosition"
          />
          <span class="answer-position-sep">/</span>
          <span class="answer-position-total">{{ current.total }}</span>
        </template>
      </div>

      <div class="actions">
        <div class="action-group action-group-primary">
          <el-button
            size="small"
            class="action-btn action-btn--favorite"
            :class="{ 'is-active': isFavorite }"
            :icon="isFavorite ? 'el-icon-star-on' : 'el-icon-star-off'"
            :aria-pressed="isFavorite"
            @click="handleFavorite"
          >{{ isFavorite ? '取消收藏' : '收藏' }}</el-button>
          <el-button
            size="small"
            icon="el-icon-edit"
            class="action-btn action-btn--note"
            :class="{ 'is-active': noteInputVisible }"
            :aria-pressed="noteInputVisible"
            @click="noteInputVisible = !noteInputVisible"
          >添加笔记</el-button>
          <el-button
            v-if="!mobile"
            size="small"
            icon="el-icon-chat-dot-round"
            class="action-btn action-btn--ai"
            :class="{ 'is-active': aiPanelVisible }"
            :aria-pressed="aiPanelVisible"
            @click="aiPanelVisible = !aiPanelVisible"
          >向 AI 追问</el-button>
          <el-button
            size="small"
            class="action-btn action-btn--mastered"
            :class="{ 'is-active': isMastered }"
            :icon="isMastered ? 'el-icon-refresh-left' : 'el-icon-circle-check'"
            :aria-pressed="isMastered"
            @click="handleIgnore"
          >{{ isMastered ? '取消掌握' : '标记掌握' }}</el-button>
        </div>
        <!--        <div v-if="!mobile" class="action-group action-group-nav">
                  <el-button size="small" icon="el-icon-arrow-left" @click="handlePrev">上一题</el-button>
                  <el-button type="primary" size="small" @click="handleNext">下一题<i class="el-icon-arrow-right el-icon&#45;&#45;right" /></el-button>
                </div>-->
      </div>

      <div v-if="hasPosition && !mobile" class="position-bar">
        <span class="position-nav" role="group" aria-label="题号导航">
          <button class="position-nav-btn" type="button" title="上一题" @click="handlePrev">
            <i class="el-icon-arrow-left" />
          </button>
          <span class="position-core">
            <span v-if="!positionEditing" class="position-current" :title="'双击题号跳转'" @dblclick="startEditPosition">{{ current.index }}</span>
            <input
              v-else
              ref="positionInput"
              v-model.number="positionInputValue"
              class="position-input"
              type="number"
              :min="1"
              :max="current.total"
              @keyup.enter="commitPosition"
              @keyup.esc="cancelPosition"
              @blur="commitPosition"
            />
            <span class="position-sep">/</span>
            <span class="position-total">{{ current.total }}</span>
          </span>
          <button class="position-nav-btn" type="button" title="下一题" @click="handleNext">
            <i class="el-icon-arrow-right" />
          </button>
        </span>
      </div>

      <div v-if="aiPanelVisible" class="ai-panel">
        <div class="ai-panel-header">
          <div class="ai-title"><i class="el-icon-cpu" /> AI 追问</div>
          <el-button size="mini" type="text" @click="aiPanelVisible = false">收起</el-button>
        </div>
        <el-input
          v-model="aiQuestion"
          type="textarea"
          :rows="2"
          placeholder="针对这道题还有什么疑问？例如：请举一个实际使用场景"
          maxlength="500"
          show-word-limit
          :disabled="aiGenerating"
        />
        <div class="ai-actions">
          <el-radio-group v-model="aiModel" size="mini" :disabled="aiGenerating">
            <el-radio-button label="qianwen">通义千问</el-radio-button>
            <el-radio-button label="deepseek">DeepSeek</el-radio-button>
          </el-radio-group>
          <el-button type="primary" size="small" icon="el-icon-position" :loading="aiGenerating" @click="handleAskAi">发送</el-button>
        </div>
        <div v-if="aiAnswer || aiGenerating" class="ai-answer">
          <div class="ai-answer-label"><i class="el-icon-bangzhu" /> 回答</div>
          <div class="rich-text ai-answer-text">{{ aiAnswer }}<span v-if="aiGenerating" class="ai-cursor">▍</span></div>
        </div>
      </div>

      <div v-if="noteInputVisible" class="note-input">
        <div v-if="!mobile" class="note-editor-wrap">
          <Toolbar :editor="noteAddEditor" :defaultConfig="noteToolbarConfig" mode="default" class="note-editor-toolbar" />
          <Editor v-model="noteContent" :defaultConfig="noteAddEditorConfig" mode="default" class="note-editor" @onCreated="onNoteAddEditorCreated" />
        </div>
        <el-input
          v-else
          v-model="noteContent"
          type="textarea"
          class="note-plain-input"
          :autosize="{ minRows: 4, maxRows: 12 }"
          placeholder="请输入笔记内容"
        />
        <div class="note-input-actions">
          <el-button size="small" @click="closeNoteInput">取消</el-button>
          <el-button type="primary" size="small" :loading="noteSaving" @click="handleSaveNote">保存笔记</el-button>
        </div>
      </div>

      <div v-if="notes.length" class="note-list">
        <div class="note-list-header">
          <div class="note-title">
            <i class="el-icon-edit-outline" /> 我的笔记
            <span class="note-count">{{ notes.length }}</span>
          </div>
          <el-button type="default" plain size="mini" :icon="notesCollapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'" @click="notesCollapsed = !notesCollapsed">
            {{ notesCollapsed ? '展开' : '收起' }}
          </el-button>
        </div>
        <el-timeline v-show="!notesCollapsed" class="note-timeline">
          <el-timeline-item
            v-for="note in notes"
            :key="note.id"
            :timestamp="note.createTime"
            placement="top"
            color="var(--color-primary, #409eff)"
          >
            <div class="note-item" :class="{ 'is-important': note.important === 1 }">
              <div v-if="editingNoteId === note.id" class="note-editing">
                <div v-if="!mobile" class="note-editor-wrap">
                  <Toolbar :editor="noteEditEditor" :defaultConfig="noteToolbarConfig" mode="default" class="note-editor-toolbar" />
                  <Editor v-model="editingNoteContent" :defaultConfig="noteEditEditorConfig" mode="default" class="note-editor" @onCreated="onNoteEditEditorCreated" />
                </div>
                <el-input
                  v-else
                  v-model="editingNoteContent"
                  type="textarea"
                  class="note-plain-input"
                  :autosize="{ minRows: 4, maxRows: 12 }"
                  placeholder="请输入笔记内容"
                />
                <div class="note-edit-actions">
                  <el-button size="mini" @click="cancelEditNote">取消</el-button>
                  <el-button type="primary" size="mini" :loading="noteSaving" @click="saveEditNote(note)">保存</el-button>
                </div>
              </div>
              <template v-else>
                <div class="note-content" v-html="note.content"></div>
                <div class="note-actions table-actions">
                  <el-button size="mini" type="warning" plain :icon="note.important === 1 ? 'el-icon-star-on' : 'el-icon-star-off'" @click="toggleNoteImportant(note)">{{ note.important === 1 ? '取消重点' : '标为重点' }}</el-button>
                  <el-button size="mini" type="default" plain icon="el-icon-edit" class="action-edit" @click="startEditNote(note)">编辑</el-button>
                  <el-button size="mini" type="danger" plain icon="el-icon-delete" class="action-delete" @click="deleteNote(note)">删除</el-button>
                </div>
              </template>
            </div>
          </el-timeline-item>
        </el-timeline>
      </div>
    </div>

    <div v-else v-loading="loading" class="empty-tip">
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">
          <svg viewBox="0 0 112 112" role="presentation">
            <ellipse cx="55" cy="94" rx="27" ry="4" fill="#667eea" opacity=".08" />
            <rect x="31" y="21" width="45" height="58" rx="10" fill="#fff" stroke="#c9d3f4" stroke-width="2" />
            <path d="M42 37h23M42 48h21M42 59h14" fill="none" stroke="#94a2e4" stroke-width="3" stroke-linecap="round" />
            <circle cx="71" cy="68" r="14" fill="#fff" stroke="#7184dc" stroke-width="2.5" />
            <path d="M82 79l9 9" fill="none" stroke="#7184dc" stroke-width="3" stroke-linecap="round" />
            <path d="M22 39v10M17 44h10" fill="none" stroke="#b7c3ef" stroke-width="2.5" stroke-linecap="round" />
            <path d="M91 29l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#c5cef2" />
          </svg>
        </div>
        <p class="empty-state-message">没有符合条件的知识点</p>
      </div>
    </div>

    <el-dialog title="添加知识点" :visible.sync="addVisible" width="720px" top="6vh" :close-on-click-modal="false" :custom-class="mobile ? 'knowledge-mobile-dialog' : ''">
      <el-form ref="addForm" :model="addForm" :rules="addRules" label-width="70px">
        <el-form-item label="标签" prop="tag">
          <el-select v-model="addForm.tag" placeholder="请选择标签" style="width: 100%;">
            <el-option v-for="t in TAGS" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="题干" prop="question">
          <el-input v-model="addForm.question" type="textarea" :rows="3" placeholder="请输入题干" maxlength="2000" show-word-limit />
        </el-form-item>
        <el-form-item label="答案" prop="answer">
          <el-input v-model="addForm.answer" type="textarea" :rows="6" placeholder="请输入答案，支持换行" maxlength="5000" show-word-limit />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="addSaving" @click="handleAdd">保存</el-button>
      </div>
    </el-dialog>

  </div>
</template>

<script>
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import request from '../../utils/request';
import { addKnowledge, updateKnowledgeAnswer, getNextKnowledge, getPrevKnowledge, getRandomKnowledge, getKnowledgeById, getKnowledgeByIndex, viewKnowledge, reportViewDurationReliable, flushPendingViewDurationReports, sendViewDurationOnUnload, favoriteKnowledge, ignoreKnowledge, unignoreKnowledge, addKnowledgeNote, getKnowledgeNotes, updateKnowledgeNote, deleteKnowledgeNote, searchKnowledge, getKnowledgeTagStats } from '../../api/knowledge';

function plainText(html) {
  if (!html) return '';
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.textContent || '').trim();
}

function toHtml(text) {
  if (!text) return '';
  return `<p>${String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '</p><p>')}</p>`;
}

function htmlToText(html) {
  if (!html) return '';
  const div = document.createElement('div');
  div.innerHTML = String(html)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\s*\/\s*(p|div|li|ul|ol|h[1-6]|blockquote|pre|tr)\s*>/gi, '\n');
  return (div.textContent || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const NOTE_TOOLBAR_CONFIG = { excludeKeys: ['group-video', 'fullScreen'] };

const SCOPES = [
  { value: 'all', label: '顺序刷题' },
  { value: 'random', label: '随机刷题' },
  { value: 'favorite', label: '收藏题' },
  { value: 'note', label: '笔记题' },
  { value: 'important-note', label: '重点笔记题' },
  { value: 'today', label: '今日刷题' }
];

const MASTER_OPTIONS = [
  { value: 'unmastered', label: '未掌握' },
  { value: 'mastered', label: '已掌握' },
  { value: 'all', label: '全部' }
];

function noteEditorConfig(vm) {
  return {
    placeholder: '请输入笔记内容，可插入图片、设置颜色…',
    MENU_CONF: {
      uploadImage: {
        maxFileSize: 10 * 1024 * 1024,
        async customUpload(file, insertFn) {
          const form = new FormData();
          form.append('file', file);
          try {
            const res = await request({
              url: '/user/image/upload',
              method: 'post',
              data: form,
              headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res && res.daoResult) {
              insertFn(res.daoResult, file.name, res.daoResult);
            }
          } catch (e) {
            vm.$message.error('图片上传失败');
          }
        }
      }
    }
  };
}

export default {
  name: 'KnowledgeQuick',
  components: { Editor, Toolbar },
  props: {
    mobile: {
      type: Boolean,
      default: false
    }
  },
  data() {
    const savedScope = localStorage.getItem('knowledge-practice-scope');
    const savedMaster = localStorage.getItem('knowledge-master-filter');
    return {
      SCOPES,
      MASTER_OPTIONS,
      TYPES: [
        { value: 'favorite', label: '已收藏' },
        { value: 'note', label: '已添加笔记' },
        { value: 'ignored', label: '已掌握' }
      ],
      TAGS: [
        { value: 1, label: 'Java基础与核心特性', type: '', icon: 'el-icon-coffee' },
        { value: 2, label: 'Java集合与数据结构', type: 'success', icon: 'el-icon-files' },
        { value: 3, label: 'Java多线程与JUC', type: 'warning', icon: 'el-icon-connection' },
        { value: 4, label: 'JVM与性能调优', type: 'danger', icon: 'el-icon-data-line' },
        { value: 5, label: 'Spring全家桶框架', type: 'spring', icon: 'el-icon-sunny' },
        { value: 6, label: 'MyBatis与MyBatis-Plus', type: 'success', icon: 'el-icon-tickets' },
        { value: 7, label: '数据库与缓存', type: 'success', icon: 'el-icon-coin' },
        { value: 8, label: '微服务架构', type: 'warning', icon: 'el-icon-share' },
        { value: 9, label: '消息队列', type: 'warning', icon: 'el-icon-message' },
        { value: 10, label: 'ES搜索引擎', type: 'danger', icon: 'el-icon-search' },
        { value: 11, label: '前端Vue知识', type: '', icon: 'el-icon-monitor' },
        { value: 14, label: 'AI使用', type: 'success', icon: 'el-icon-cpu' },
        { value: 15, label: 'JDK17', type: 'warning', icon: 'el-icon-s-platform' },
        { value: 12, label: '项目实战', type: 'info', icon: 'el-icon-trophy' },
        { value: 13, label: '针对练习', type: 'danger', icon: 'el-icon-aim' },
        { value: 16, label: '国产化数据库', type: 'info', icon: 'el-icon-s-data' },
        { value: 17, label: 'Docker容器', type: '', icon: 'el-icon-box' }
      ],
      loading: false,
      current: null,
      // 随机刷题使用本次浏览历史回退，避免落到顺序上一题
      randomHistory: [],
      answerPanel: [],
      swipeStartX: 0,
      swipeStartY: 0,
      swipeStartTime: 0,
      swipeTracking: false,
      pageTurnClass: '',
      pageTurnTimer: null,
      mode: localStorage.getItem('knowledge-mode') || 'quiz',
      practiceScope: SCOPES.some(s => s.value === savedScope) ? savedScope : 'all',
      masterFilter: MASTER_OPTIONS.some(m => m.value === savedMaster) ? savedMaster : 'unmastered',
      filterType: '',
      filterTag: null,
      searchKeyword: '',
      answerVisible: false,
      notes: [],
      notesCollapsed: true,
      noteInputVisible: false,
      noteContent: '',
      noteToolbarConfig: NOTE_TOOLBAR_CONFIG,
      noteAddEditorConfig: noteEditorConfig(this),
      noteEditEditorConfig: noteEditorConfig(this),
      noteAddEditor: null,
      noteEditEditor: null,
      editingNoteId: null,
      editingNoteContent: '',
      noteSaving: false,
      tagStats: {},
      addVisible: false,
      addSaving: false,
      addForm: { question: '', answer: '', tag: null },
      addRules: {
        tag: [{ required: true, message: '请选择标签', trigger: 'change' }],
        question: [{ required: true, message: '请输入题干', trigger: 'blur' }],
        answer: [{ required: true, message: '请输入答案', trigger: 'blur' }]
      },
      editingAnswer: false,
      editAnswerSaving: false,
      editAnswerContent: '',
      answerEditor: null,
      answerEditorConfig: noteEditorConfig(this),
      aiPanelVisible: false,
      aiQuestion: '',
      aiAnswer: '',
      aiModel: 'qianwen',
      aiGenerating: false,
      aiEventSource: null,
      positionEditing: false,
      positionInputValue: '',
      viewResumeTime: 0,
      viewAccumSeconds: 0,
      viewTotalSeconds: 0,
      viewDisplaySeconds: 0,
      viewHeartbeatTimer: null,
      viewDisplayTimer: null
    };
  },
  computed: {
    isFavorite() {
      return !!this.current && this.current.status === 2;
    },
    isMastered() {
      return !!this.current && this.current.delFlag === 1;
    },
    answerExpanded() {
      return Array.isArray(this.answerPanel)
        ? this.answerPanel.indexOf('answer') !== -1
        : this.answerPanel === 'answer';
    },
    hasPosition() {
      return !!this.current
        && Number.isInteger(this.current.index)
        && Number.isInteger(this.current.total)
        && this.current.total > 0;
    }
  },
  created() {
    this.restore();
    this.fetchTagStats();
    this.retryPendingViewDurations();
    window.addEventListener('keydown', this.handleShortcut);
    window.addEventListener('online', this.retryPendingViewDurations);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('pagehide', this.handleBeforeUnload);
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.handleShortcut);
    window.removeEventListener('online', this.retryPendingViewDurations);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('pagehide', this.handleBeforeUnload);
    if (this.pageTurnTimer) {
      clearTimeout(this.pageTurnTimer);
    }
    if (this.viewHeartbeatTimer) {
      clearInterval(this.viewHeartbeatTimer);
      this.viewHeartbeatTimer = null;
    }
    if (this.viewDisplayTimer) {
      clearInterval(this.viewDisplayTimer);
      this.viewDisplayTimer = null;
    }
    this.closeAiStream();
    this.destroyNoteEditors();
    this.destroyAnswerEditor();
    this.flushViewDuration();
  },
  methods: {
    restore() {
      const savedId = localStorage.getItem('knowledge-current-id');
      if (!savedId) {
        this.fetchNext();
        return;
      }
      // 恢复的题可能已不在当前筛选范围（如未掌握筛选下该题已被标记掌握），
      // 静默回退：从该题之后继续，不弹"知识点不存在"
      getKnowledgeById(savedId, this.activeFilterType(), this.masterFilter, { skipGlobalError: true })
        .then(res => {
          if (res.daoResult) {
            this.applyCurrent(res.daoResult);
          } else {
            this.fetchNext(Number(savedId));
          }
        })
        .catch(() => {
          this.fetchNext(Number(savedId));
        });
    },
    fetchTagStats() {
      getKnowledgeTagStats({ mastered: this.masterFilter, type: this.activeFilterType() || undefined })
        .then(res => {
          const map = {};
          (res.dataList || []).forEach(s => { map[s.tag] = s; });
          this.tagStats = map;
        })
        .catch(() => {});
    },
    tagOptionLabel(tag, label) {
      const s = this.tagStats[tag];
      if (!s || !s.total) return label;
      return `${label}（${s.learned}/${s.total}）`;
    },
    boldAnswer(html) {
      if (!html) return '';
      const normalizedHtml = String(html)
        .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
        .replace(/\r\n?|\n/g, '<br>');
      const div = document.createElement('div');
      div.innerHTML = normalizedHtml;
      div.querySelectorAll('p').forEach(p => {
        const m = p.textContent.match(/^([^：:]{1,40})([：:])/);
        if (!m) return;
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let textNode;
        let prefixLength = m[1].length;
        while ((textNode = walker.nextNode())) {
          if (prefixLength <= textNode.nodeValue.length) {
            const range = document.createRange();
            range.setStart(p, 0);
            range.setEnd(textNode, prefixLength);
            const strong = document.createElement('strong');
            strong.appendChild(range.extractContents());
            range.insertNode(strong);
            break;
          }
          prefixLength -= textNode.nodeValue.length;
        }
      });
      return div.innerHTML;
    },
    handleModeChange(mode) {
      localStorage.setItem('knowledge-mode', mode);
      this.answerVisible = mode === 'recite';
      this.answerPanel = mode === 'recite' ? ['answer'] : [];
      this.notesCollapsed = mode === 'quiz';
    },
    shouldSkipShortcut(event) {
      const tagName = event.target && event.target.tagName;
      return this.addVisible || this.editingAnswer || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) || event.target.isContentEditable;
    },
    handleShortcut(event) {
      if (this.shouldSkipShortcut(event) || !this.current) return;
      if (event.code === 'Space') {
        event.preventDefault();
        this.handleShowAnswer();
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.handlePrev();
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.handleNext();
      }
      if (event.key.toLowerCase() === 'f') {
        this.handleFavorite();
      }
      if (event.key.toLowerCase() === 'n') {
        this.noteInputVisible = true;
      }
    },
    querySearch(keyword, cb) {
      if (!keyword || !keyword.trim()) {
        cb([]);
        return;
      }
      searchKnowledge(keyword.trim(), this.filterTag, this.activeFilterType(), this.masterFilter)
        .then(res => {
          const list = (res.dataList || []).map(k => ({ id: k.id, label: plainText(k.question) }));
          cb(list);
        })
        .catch(() => cb([]));
    },
    handleSearchSelect(item) {
      if (!item.id) return;
      getKnowledgeById(item.id, this.activeFilterType(), this.masterFilter).then(res => {
        if (res.daoResult) {
          this.loading = true;
          this.resetRandomHistory();
          this.applyCurrent(res.daoResult);
          this.loading = false;
        }
      });
    },
    fetchNext(currentId, recordRandomHistory = false) {
      if (this.practiceScope === 'random') {
        return this.fetchRandom(recordRandomHistory);
      }
      return this.fetch(getNextKnowledge, currentId, this.filterTag, this.activeFilterType(), 'next');
    },
    fetchRandom(recordHistory = false) {
      this.loading = true;
      return getRandomKnowledge(this.filterTag, this.activeFilterType(), this.masterFilter, { skipGlobalError: true })
        .then(res => {
          const next = res.daoResult;
          // 请求成功且确实切到其他题后才记录，失败或重复抽题不会污染历史
          if (recordHistory && this.current && next && String(next.id) !== String(this.current.id)) {
            this.randomHistory.push(this.current);
            if (this.randomHistory.length > 100) this.randomHistory.shift();
          }
          this.applyCurrent(next);
        })
        .catch(error => this.handleFetchError(error))
        .finally(() => { this.loading = false; });
    },
    fetchPrev() {
      if (this.practiceScope === 'random') {
        return this.fetchRandomPrev();
      }
      return this.fetch(getPrevKnowledge, this.current ? this.current.id : undefined, this.filterTag, this.activeFilterType(), 'prev');
    },
    fetchRandomPrev() {
      if (!this.randomHistory.length) {
        this.$message.info('没有可返回的上一题');
        return Promise.resolve(false);
      }
      const previous = this.randomHistory.pop();
      this.applyCurrent(previous);
      return Promise.resolve(true);
    },
    resetRandomHistory() {
      this.randomHistory = [];
    },
    activeFilterType() {
      if (['favorite', 'note', 'important-note', 'today'].includes(this.practiceScope)) {
        return this.practiceScope;
      }
      return this.filterType;
    },
    fetch(api, currentId, tag, type, direction) {
      this.loading = true;
      return api(currentId, tag, type, this.masterFilter, { skipGlobalError: true })
        .then(res => {
          const next = res.daoResult;
          if (currentId) this.notifyLoop(currentId, next, direction);
          this.applyCurrent(next);
        })
        .catch(error => this.handleFetchError(error))
        .finally(() => { this.loading = false; });
    },
    handleFetchError(error) {
      // 后端将无数据作为业务错误返回，此处转成正常空白状态，避免全局错误弹窗
      if (error && error.message === '暂无知识点，请先添加') {
        this.applyCurrent(null);
        return;
      }
      this.$message.error((error && error.message) || '知识点加载失败');
    },
    notifyLoop(prevId, next, direction) {
      if (!prevId || !next || !direction) return;
      if (direction === 'next' && next.id <= prevId) {
        this.$message({ message: '已是最后一题，回到第一题', type: 'info', duration: 1500 });
      } else if (direction === 'prev' && next.id >= prevId) {
        this.$message({ message: '已是第一题，回到最后一题', type: 'info', duration: 1500 });
      }
    },
    tagName(tag) {
      const t = this.TAGS.find(x => x.value === tag);
      return t ? t.label : '';
    },
    tagColorClass(tag) {
      const idx = this.TAGS.findIndex(x => x.value === tag);
      return idx < 0 ? '' : `tag-color-${idx % 4}`;
    },
    tagIcon(tag) {
      const t = this.TAGS.find(x => x.value === tag);
      return t && t.icon ? t.icon : 'el-icon-collection-tag';
    },
    handleTypeFilterChange() {
      this.resetRandomHistory();
      this.fetchTagStats();
      this.fetchNext();
    },
    handlePracticeScopeChange(scope) {
      localStorage.setItem('knowledge-practice-scope', scope);
      if (scope === 'favorite' || scope === 'note' || scope === 'important-note') {
        this.filterType = '';
      }
      this.resetRandomHistory();
      this.fetchTagStats();
      this.fetchNext();
    },
    handleMasterFilterChange(value) {
      localStorage.setItem('knowledge-master-filter', value);
      this.resetRandomHistory();
      this.fetchTagStats();
      this.fetchNext();
    },
    handleTagFilterChange() {
      this.resetRandomHistory();
      this.fetchNext();
    },
    applyCurrent(knowledge) {
      this.flushViewDuration();
      this.current = knowledge || null;
      this.positionEditing = false;
      this.positionInputValue = '';
      this.answerVisible = this.mode === 'recite';
      this.answerPanel = this.mode === 'recite' ? ['answer'] : [];
      this.notes = [];
      this.notesCollapsed = this.mode === 'quiz';
      this.noteInputVisible = false;
      this.noteContent = '';
      this.editingNoteId = null;
      this.editingNoteContent = '';
      this.destroyNoteEditors();
      this.destroyAnswerEditor();
      this.editingAnswer = false;
      this.editAnswerSaving = false;
      this.editAnswerContent = '';
      this.closeAiStream();
      this.aiAnswer = '';
      this.aiQuestion = '';
      if (this.current) {
        localStorage.setItem('knowledge-current-id', this.current.id);
        this.fetchNotes();
        // 已掌握（逻辑删除）的题后端 view 接口会拒绝，跳过查看计数
        if (this.current.delFlag !== 1) {
          this.recordView();
        }
        this.startViewTimer();
      } else {
        this.stopViewTimer();
      }
    },
    startViewTimer() {
      this.viewAccumSeconds = 0;
      this.viewTotalSeconds = 0;
      this.viewDisplaySeconds = 0;
      this.viewResumeTime = document.hidden ? 0 : Date.now();
      if (this.viewHeartbeatTimer) clearInterval(this.viewHeartbeatTimer);
      // 每次只上报新增秒数；失败记录进入本地队列，后续心跳会继续补报
      this.viewHeartbeatTimer = setInterval(() => this.flushViewDuration(false), 60 * 1000);
      this.startViewDisplayTimer();
    },
    startViewDisplayTimer() {
      if (this.viewDisplayTimer) clearInterval(this.viewDisplayTimer);
      this.refreshViewDisplay();
      this.viewDisplayTimer = setInterval(() => this.refreshViewDisplay(), 1000);
    },
    refreshViewDisplay() {
      const running = this.viewResumeTime
        ? Math.max(0, Date.now() - this.viewResumeTime) / 1000
        : 0;
      this.viewDisplaySeconds = Math.floor(this.viewTotalSeconds + running);
    },
    stopViewTimer() {
      this.viewResumeTime = 0;
      if (this.viewHeartbeatTimer) {
        clearInterval(this.viewHeartbeatTimer);
        this.viewHeartbeatTimer = null;
      }
      if (this.viewDisplayTimer) {
        clearInterval(this.viewDisplayTimer);
        this.viewDisplayTimer = null;
      }
    },
    retryPendingViewDurations() {
      flushPendingViewDurationReports();
    },
    /** 把当前可见时段的时长累加到 viewAccumSeconds，并暂停计时 */
    accumulateViewTime() {
      if (!this.viewResumeTime) return;
      const elapsed = Math.max(0, Date.now() - this.viewResumeTime) / 1000;
      this.viewAccumSeconds += elapsed;
      this.viewTotalSeconds += elapsed;
      this.viewResumeTime = 0;
      this.refreshViewDisplay();
    },
    formatElapsedTime(seconds) {
      const total = Math.max(0, Math.floor(Number(seconds) || 0));
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const secs = total % 60;
      const mm = String(minutes).padStart(2, '0');
      const ss = String(secs).padStart(2, '0');
      return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
    },
    /**
     * 上报学习时长。
     * @param {boolean} reset true=切题/销毁时结算并清零；false=心跳，保留不足 1 秒的零头并继续累计
     * @param {boolean} beacon 页面卸载时使用 keepalive/sendBeacon
     */
    flushViewDuration(reset = true, beacon = false) {
      if (!this.current) return Promise.resolve(false);
      this.accumulateViewTime();
      const seconds = Math.floor(this.viewAccumSeconds);
      const id = this.current.id;
      if (reset) this.viewAccumSeconds = 0;
      else if (seconds >= 2) this.viewAccumSeconds = Math.max(0, this.viewAccumSeconds - seconds);
      if (!reset && !document.hidden) this.viewResumeTime = Date.now();
      if (seconds < 2) return Promise.resolve(false);
      if (beacon) return Promise.resolve(sendViewDurationOnUnload(id, seconds));
      return reportViewDurationReliable(id, seconds);
    },
    handleVisibilityChange() {
      if (!this.current) return;
      if (document.hidden) {
        // 切到后台/锁屏：结算并暂停，避免把离开的时间算进去
        this.flushViewDuration(true);
      } else if (!this.viewResumeTime) {
        this.viewResumeTime = Date.now();
      }
    },
    handleBeforeUnload() {
      if (this.current) this.flushViewDuration(true, true);
    },
    recordView() {
      if (!this.current) return;
      viewKnowledge(this.current.id).then(res => {
        const next = res.daoResult;
        if (!next) return;
        this.$set(this.current, 'viewCount', next.viewCount);
        this.$set(this.current, 'lastViewTime', next.lastViewTime);
      });
    },
    handleShowAnswer() {
      this.answerVisible = !this.answerVisible;
    },
    handleSwipeStart(event) {
      if (!this.mobile || !this.current || !event.touches || event.touches.length !== 1) return;
      const touch = event.touches[0];
      this.swipeStartX = touch.clientX;
      this.swipeStartY = touch.clientY;
      this.swipeStartTime = Date.now();
      this.swipeTracking = true;
    },
    handleSwipeMove(event) {
      if (!this.swipeTracking) return;
      if (!event.touches || event.touches.length !== 1) {
        this.swipeTracking = false;
        return;
      }
      const dx = event.touches[0].clientX - this.swipeStartX;
      const dy = event.touches[0].clientY - this.swipeStartY;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        event.preventDefault();
      }
    },
    handleSwipeEnd(event) {
      if (!this.swipeTracking) return;
      this.swipeTracking = false;
      if (!event.changedTouches || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - this.swipeStartX;
      const dy = event.changedTouches[0].clientY - this.swipeStartY;
      const elapsed = Date.now() - this.swipeStartTime;
      const THRESHOLD = 60;
      if (Math.abs(dx) < THRESHOLD) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      if (elapsed > 800) return;
      if (dx < 0) {
        this.startPageTurn('next');
      } else {
        this.startPageTurn('prev');
      }
    },
    handleSwipeCancel() {
      this.swipeTracking = false;
    },
    handleFavorite() {
      const wasFavorite = this.isFavorite;
      favoriteKnowledge(this.current.id).then(res => {
        const next = res.daoResult;
        if (next) {
          this.$set(this.current, 'status', next.status);
        }
        const nowFavorite = this.isFavorite;
        this.$message.success(nowFavorite ? '已收藏' : '已取消收藏');
        // 收藏题范围内取消收藏后，该题已不属于当前范围，自动切到下一题
        if (wasFavorite && !nowFavorite && this.practiceScope === 'favorite') {
          this.fetchNext(this.current.id, true);
        }
      });
    },
    handleIgnore() {
      if (this.isMastered) {
        this.handleUnignore();
        return;
      }
      this.$confirm('确认标记为已掌握？', '提示', {
        type: 'success',
        customClass: 'knowledge-confirm knowledge-confirm--success'
      })
        .then(() => ignoreKnowledge(this.current.id))
        .then(() => {
          this.$message.success('已标记为已掌握');
          this.fetchTagStats();
          // 未掌握筛选下该题已不在范围内，切到下一题；其余筛选原地更新状态
          if (this.masterFilter === 'unmastered') {
            this.fetchNext(this.current.id, true);
          } else {
            this.$set(this.current, 'delFlag', 1);
          }
        })
        .catch(() => {});
    },
    handleUnignore() {
      const id = this.current.id;
      this.$confirm('确认取消掌握？取消后该题重新进入刷题范围。', '提示', {
        type: 'warning',
        customClass: 'knowledge-confirm'
      })
        .then(() => unignoreKnowledge(id))
        .then(() => {
          this.$message.success('已取消掌握');
          this.fetchTagStats();
          // 已掌握筛选下该题已不在范围内，切到下一题；其余筛选原地更新状态
          if (this.masterFilter === 'mastered') {
            this.fetchNext(id, true);
          } else if (this.current && this.current.id === id) {
            this.$set(this.current, 'delFlag', 0);
            this.recordView();
          }
        })
        .catch(() => {});
    },
    handleNext() {
      this.fetchNext(this.current ? this.current.id : undefined, true);
    },
    handlePrev() {
      this.fetchPrev();
    },
    startPageTurn(direction) {
      if (!this.mobile || !this.current || this.loading || this.pageTurnClass) return;

      const currentId = this.current.id;
      const isNext = direction === 'next';
      this.pageTurnClass = isNext ? 'page-turn-next-out' : 'page-turn-prev-out';
      this.pageTurnTimer = setTimeout(() => {
        this.pageTurnTimer = null;
        const request = isNext
          ? this.fetchNext(currentId, true)
          : this.fetchPrev();

        Promise.resolve(request)
          .then(() => {
            this.pageTurnClass = isNext ? 'page-turn-next-in' : 'page-turn-prev-in';
            this.pageTurnTimer = setTimeout(() => {
              this.pageTurnClass = '';
              this.pageTurnTimer = null;
            }, 300);
          })
          .catch(() => {
            this.pageTurnClass = '';
          });
      }, 280);
    },
    onNoteAddEditorCreated(editor) {
      this.noteAddEditor = Object.seal(editor);
    },
    onNoteEditEditorCreated(editor) {
      this.noteEditEditor = Object.seal(editor);
    },
    destroyNoteEditors() {
      if (this.noteAddEditor) { this.noteAddEditor.destroy(); this.noteAddEditor = null; }
      if (this.noteEditEditor) { this.noteEditEditor.destroy(); this.noteEditEditor = null; }
    },
    closeNoteInput() {
      this.noteInputVisible = false;
      this.noteContent = '';
      this.$nextTick(() => {
        if (this.noteAddEditor) { this.noteAddEditor.destroy(); this.noteAddEditor = null; }
      });
    },
    handleSaveNote() {
      const raw = (this.noteContent || '').trim();
      if (!plainText(raw)) {
        this.$message.warning('请输入笔记内容');
        return;
      }
      // 手机端纯文本输入，保存前转成 HTML，与桌面富文本笔记格式一致
      const content = this.mobile ? toHtml(raw) : raw;
      this.noteSaving = true;
      addKnowledgeNote(this.current.id, content)
        .then(() => {
          this.$message.success('笔记已保存');
          this.closeNoteInput();
          this.fetchNotes();
        })
        .finally(() => { this.noteSaving = false; });
    },
    handleAskAi() {
      if (!this.current) return;
      const question = (this.aiQuestion || '').trim();
      if (!question) {
        this.$message.warning('请输入追问内容');
        return;
      }
      if (this.aiGenerating) return;
      this.closeAiStream();
      this.aiAnswer = '';
      this.aiGenerating = true;
      const prompt = this.buildAiPrompt(question);
      const url = this.aiModel === 'deepseek'
        ? `/streamDeepseek?message=${encodeURIComponent(prompt)}`
        : `/streamQianwen?message=${encodeURIComponent(prompt)}`;
      const source = new EventSource(url);
      this.aiEventSource = source;
      source.onmessage = event => {
        if (event.data === '[DONE]') {
          this.aiGenerating = false;
          this.closeAiStream();
          return;
        }
        this.aiAnswer += event.data;
      };
      source.onerror = () => {
        this.aiGenerating = false;
        this.closeAiStream();
        if (!this.aiAnswer) {
          this.$message.warning('AI 回答失败，请稍后再试');
        }
      };
    },
    buildAiPrompt(question) {
      const plainQuestion = plainText(this.current.question);
      const plainAnswer = plainText(this.current.answer);
      return `以下是一道技术面试题及其参考答案，请基于此回答我的追问。\n\n【题干】\n${plainQuestion}\n\n【参考答案】\n${plainAnswer}\n\n【我的追问】\n${question}`;
    },
    closeAiStream() {
      if (this.aiEventSource) {
        this.aiEventSource.close();
        this.aiEventSource = null;
      }
    },
    startEditPosition() {
      this.positionInputValue = this.current ? this.current.index : 1;
      this.positionEditing = true;
      this.$nextTick(() => {
        const input = this.$refs.positionInput;
        if (input) {
          input.focus();
          input.select();
        }
      });
    },
    cancelPosition() {
      this.positionEditing = false;
      this.positionInputValue = '';
    },
    commitPosition() {
      if (!this.positionEditing) return;
      const target = Number(this.positionInputValue);
      this.positionEditing = false;
      this.positionInputValue = '';
      if (!Number.isInteger(target) || target < 1) {
        this.$message.warning('请输入有效题号');
        return;
      }
      if (this.current && target === this.current.index) return;
      if (this.current && target > this.current.total) {
        this.$message.warning(`题号不能超过 ${this.current.total}`);
        return;
      }
      if (this.loading) return;
      this.loading = true;
      getKnowledgeByIndex(target, this.filterTag, this.activeFilterType(), this.masterFilter)
        .then(res => {
          if (res.daoResult) {
            this.resetRandomHistory();
            this.applyCurrent(res.daoResult);
          }
        })
        .finally(() => { this.loading = false; });
    },
    startEditNote(note) {
      this.cancelEditNote();
      this.editingNoteId = note.id;
      // 手机端用纯文本回填；桌面端把旧的纯文本笔记转成 HTML 以便编辑器回填
      this.editingNoteContent = this.mobile
        ? htmlToText(note.content)
        : (/<[a-z][\s\S]*>/i.test(note.content || '') ? note.content : toHtml(note.content));
    },
    cancelEditNote() {
      this.editingNoteId = null;
      this.editingNoteContent = '';
      this.$nextTick(() => {
        if (this.noteEditEditor) { this.noteEditEditor.destroy(); this.noteEditEditor = null; }
      });
    },
    saveEditNote(note) {
      const raw = (this.editingNoteContent || '').trim();
      if (!plainText(raw)) {
        this.$message.warning('请输入笔记内容');
        return;
      }
      const content = this.mobile ? toHtml(raw) : raw;
      this.noteSaving = true;
      updateKnowledgeNote(note.id, { content })
        .then(() => {
          this.$message.success('笔记已更新');
          this.cancelEditNote();
          this.fetchNotes();
        })
        .finally(() => { this.noteSaving = false; });
    },
    toggleNoteImportant(note) {
      updateKnowledgeNote(note.id, { important: note.important === 1 ? 0 : 1 })
        .then(() => {
          this.$message.success(note.important === 1 ? '已取消重点' : '已标为重点');
          this.fetchNotes();
        });
    },
    deleteNote(note) {
      this.$confirm('确认删除这条笔记？', '删除笔记', {
        type: 'warning',
        customClass: 'knowledge-confirm knowledge-confirm--danger'
      })
        .then(() => deleteKnowledgeNote(note.id))
        .then(() => {
          this.$message.success('笔记已删除');
          this.fetchNotes();
        })
        .catch(() => {});
    },
    fetchNotes() {
      if (!this.current) return;
      getKnowledgeNotes(this.current.id).then(res => {
        this.notes = res.dataList || [];
      });
    },
    openAdd() {
      this.addForm = { question: '', answer: '', tag: null };
      this.addVisible = true;
      this.$nextTick(() => this.$refs.addForm && this.$refs.addForm.clearValidate());
    },
    handleAdd() {
      this.$refs.addForm.validate(valid => {
        if (!valid) return;
        this.addSaving = true;
        addKnowledge({
          question: toHtml(this.addForm.question),
          answer: toHtml(this.addForm.answer),
          tag: this.addForm.tag
        })
          .then(() => {
            this.$message.success('添加成功');
            this.addVisible = false;
            this.fetchTagStats();
            if (!this.current) this.fetchNext();
          })
          .finally(() => { this.addSaving = false; });
      });
    },
    startEditAnswer() {
      // 仅网页端支持修改答案
      if (this.mobile || !this.current || this.editingAnswer || this.editAnswerSaving) return;
      this.answerVisible = true;
      this.editAnswerContent = this.current.answer || '';
      this.editingAnswer = true;
    },
    onAnswerEditorCreated(editor) {
      this.answerEditor = Object.seal(editor);
    },
    destroyAnswerEditor() {
      if (this.answerEditor) {
        this.answerEditor.destroy();
        this.answerEditor = null;
      }
    },
    cancelEditAnswer() {
      this.editingAnswer = false;
      this.editAnswerContent = '';
      this.$nextTick(() => this.destroyAnswerEditor());
    },
    handleEditAnswer() {
      if (this.mobile || !this.current || !this.editingAnswer) return;
      const answerHtml = (this.editAnswerContent || '').trim();
      if (!answerHtml || (!plainText(answerHtml) && !/<img\b/i.test(answerHtml))) {
        this.$message.warning('答案不能为空');
        return;
      }
      if (answerHtml.length > 20000) {
        this.$message.warning('答案内容过长');
        return;
      }
      const id = this.current.id;
      this.editAnswerSaving = true;
      updateKnowledgeAnswer(id, answerHtml)
        .then(res => {
          const updated = res && res.daoResult;
          if (this.current && String(this.current.id) === String(id)) {
            this.$set(this.current, 'answer', updated && updated.answer ? updated.answer : answerHtml);
          }
          this.$message.success('答案已更新');
          this.editingAnswer = false;
          this.editAnswerContent = '';
          this.destroyAnswerEditor();
        })
        .finally(() => { this.editAnswerSaving = false; });
    }
  }
};
</script>

<style scoped>
.knowledge-pane .toolbar { margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; }
.toolbar-left { display: flex; align-items: center; gap: 12px; }
.tag-filter { width: 230px; }
.scope-filter { width: 120px; }
.master-filter { width: 100px; }
.type-filter { width: 130px; }
.toolbar .el-button.action-add {
  --action-color: #438f50;
  --action-bg: #f5fbf5;
  --action-border: #c9e3cc;
  --action-hover-bg: #ecf8ee;
  --action-shadow: rgba(77, 164, 91, 0.2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  box-sizing: border-box;
  flex-shrink: 0;
  min-width: 104px;
  height: 30px;
  margin-left: 0;
  padding: 0 11px;
  border: 1px solid var(--action-border);
  border-radius: 7px;
  background: var(--action-bg);
  box-shadow: 0 1px 2px rgba(31, 45, 77, 0.03);
  color: var(--action-color);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0;
  white-space: nowrap;
  transition: color .2s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease, transform .2s ease;
}
.toolbar .el-button.action-add i {
  color: inherit;
  font-size: 13px;
  line-height: 1;
}
.toolbar .el-button.action-add > span { margin-left: 0; }
.toolbar .el-button.action-add:hover,
.toolbar .el-button.action-add:focus {
  border-color: var(--action-color);
  background: var(--action-hover-bg);
  box-shadow: 0 4px 12px var(--action-shadow);
  color: var(--action-color);
  transform: translateY(-1px);
}
.toolbar .el-button.action-add:active {
  box-shadow: 0 1px 4px var(--action-shadow);
  transform: translateY(0);
}
.toolbar .el-button.action-add:focus-visible {
  outline: 2px solid var(--action-color);
  outline-offset: 2px;
}
.tag-corner {
  position: absolute;
  top: -25px;
  right: -29px;
  z-index: 3;
  width: 160px;
  height: 160px;
  overflow: hidden;
  border-top-right-radius: 10px;
  pointer-events: none;
}
.tag-ribbon {
  position: absolute;
  top: 32px;
  right: -64px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-sizing: border-box;
  width: 220px;
  height: 26px;
  padding: 0 10px;
  color: #fff;
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1;
  transform: rotate(45deg);
  box-shadow: 0 3px 8px rgba(31, 45, 77, 0.22);
  pointer-events: auto;
}
.tag-ribbon i { flex-shrink: 0; line-height: 1; color: #fff; font-size: 10px; }
.tag-ribbon-label { flex-shrink: 0; white-space: nowrap; }
.tag-ribbon.tag-color-0 { background: linear-gradient(135deg, #53a4ff 0%, #3180e0 100%); }
.tag-ribbon.tag-color-1 { background: linear-gradient(135deg, #7bcc55 0%, #5aa72f 100%); }
.tag-ribbon.tag-color-2 { background: linear-gradient(135deg, #efb355 0%, #d18b27 100%); }
.tag-ribbon.tag-color-3 { background: linear-gradient(135deg, #f77c7c 0%, #d85555 100%); }
.favorite-tag {
  margin-left: 6px;
  border-color: rgba(245, 108, 108, 0.28);
  background: linear-gradient(135deg, #fff7f3 0%, #fff0f0 100%);
  color: #e05252;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.mastered-tag {
  margin-left: 6px;
  border-color: rgba(103, 194, 58, 0.32);
  background: linear-gradient(135deg, #f4fbef 0%, #edf9e8 100%);
  color: #4a9e2a;
  font-weight: 700;
  letter-spacing: 0.5px;
}
.search-input { width: 420px; }
.knowledge-card {
  position: relative;
  border: 1px solid #e4e7ed; border-radius: 10px; padding: 24px 28px;
  background: linear-gradient(180deg, #fdfefe 0%, #f8fafc 100%);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); transition: border-color .2s;
}
.knowledge-card:hover { border-color: #c0c4cc; }
.knowledge-card.is-favorite { border-color: #e4e7ed; }
.knowledge-card.is-favorite:hover { border-color: #c0c4cc; }
.section-label { font-size: 13px; color: #909399; margin-bottom: 10px; letter-spacing: 1px; }
.section-label i { margin-right: 4px; }
.question-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.question-title { display: flex; align-items: center; flex-shrink: 0; font-size: 13px; font-weight: 400; color: #a8b0c0; letter-spacing: 0.5px; }
.question-title > i { font-size: 20px; color: #667eea; margin-right: 6px; }
.question-body { display: flex; align-items: flex-start; gap: 10px; }
.question-no {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-top: 3px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  box-shadow: 0 2px 6px rgba(102, 126, 234, 0.26);
}
.question-meta { display: flex; align-items: center; justify-content: flex-end; gap: 14px; color: #a8b0c0; font-size: 12px; font-weight: 400; letter-spacing: 0; }
.question-meta .meta-item i { margin-right: 3px; }
.question-meta .timer-meta { white-space: nowrap; }
.question-meta .timer-meta strong { margin-left: 2px; font-variant-numeric: tabular-nums; font-weight: inherit; }
.position-bar {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 20px;
}
.position-nav {
  display: inline-flex;
  align-items: stretch;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.12) 0%, rgba(118, 75, 162, 0.16) 100%);
  border: 1px solid rgba(102, 126, 234, 0.26);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.12);
  overflow: hidden;
}
.position-nav-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--color-primary, #409eff);
  padding: 0 14px;
  font-size: 16px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  transition: background 0.2s, color 0.2s;
}
.position-nav-btn:hover {
  background: rgba(102, 126, 234, 0.16);
  color: #667eea;
}
.position-nav-btn:active {
  background: rgba(102, 126, 234, 0.24);
}
.position-nav-btn:focus-visible {
  outline: 2px solid var(--color-primary, #409eff);
  outline-offset: -2px;
}
.position-core {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  padding: 6px 16px;
  border-left: 1px solid rgba(102, 126, 234, 0.22);
  border-right: 1px solid rgba(102, 126, 234, 0.22);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}
.position-current {
  color: var(--color-primary, #409eff);
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  user-select: none;
  letter-spacing: 0.5px;
}
.position-current:hover { text-decoration: underline; }
.position-input {
  width: 56px;
  padding: 0 6px;
  border: 1px solid var(--color-primary, #409eff);
  border-radius: 6px;
  color: var(--color-primary, #409eff);
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
  line-height: 1.5;
  outline: none;
  background: #fff;
  -moz-appearance: textfield;
}
.position-input::-webkit-outer-spin-button,
.position-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.position-sep {
  color: rgba(102, 126, 234, 0.55);
  font-weight: 500;
}
.position-total {
  color: #909399;
  font-weight: 600;
}
.question { margin-bottom: 0; position: relative; }
.question.has-tag .question-header { padding-top: 6px; }
.question.has-tag .question-meta { padding-right: 48px; }
.question-text { font-size: 17px; font-weight: 600; color: #303133; line-height: 1.7; }
.question-no-prefix { font-size: 17px; font-weight: 700; color: #303133; flex-shrink: 0; line-height: 1.7; }
.qa-divider { margin: 16px 0; }
.qa-divider >>> .el-divider__text { background-color: transparent; }
.answer { min-height: 60px; }
.answer-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
.answer-title { padding-top: 6px; font-size: 13px; font-weight: 400; color: #a8b0c0; letter-spacing: 0.5px; display: flex; align-items: center; }
.answer-title > i { font-size: 20px; color: #409eff; margin-right: 6px; }
.answer-actions { display: flex; flex-direction: row; align-items: center; gap: 8px; min-height: 42px; justify-content: flex-end; }
.answer-hint { color: #b6bcc9; font-size: 11px; line-height: 1.4; text-align: right; opacity: 0.85; }
.answer .rich-text { color: #4a5568; line-height: 1.8; }
.answer-position {
  display: none;
}
.is-favorite .question .rich-text,
.is-favorite .answer .rich-text { color: inherit; }
.rich-text >>> p { margin: 0 0 8px; }
.rich-text >>> p:last-child { margin-bottom: 0; }
.actions {
  display: flex; flex-direction: column; align-items: stretch; gap: 10px; margin-top: 22px;
  padding: 12px 14px; border: 1px solid #e9edf3; border-radius: 10px;
  background: linear-gradient(180deg, #fff 0%, #fafbfc 100%);
}
.action-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.action-group-primary { flex: none; width: 100%; }
.action-group-nav { justify-content: flex-end; margin-left: 0; padding-top: 12px; border-top: 1px solid #f0f2f5; }
.actions .el-button { min-width: 90px; }
.actions .el-button.action-btn {
  --action-color: #606266;
  --action-bg: #fff;
  --action-border: #dfe4eb;
  --action-hover-bg: #f5f7fa;
  --action-active-bg: #606266;
  --action-shadow: rgba(96, 98, 102, 0.16);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  box-sizing: border-box;
  min-width: 88px;
  height: 30px;
  margin-left: 0;
  padding: 0 11px;
  border: 1px solid var(--action-border);
  border-radius: 7px;
  background: var(--action-bg);
  box-shadow: 0 1px 2px rgba(31, 45, 77, 0.03);
  color: var(--action-color);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0;
  white-space: nowrap;
  transition: color .2s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease, transform .2s ease;
}
.actions .el-button.action-btn i {
  color: inherit;
  font-size: 13px;
  line-height: 1;
}
.actions .el-button.action-btn:hover,
.actions .el-button.action-btn:focus {
  border-color: var(--action-color);
  background: var(--action-hover-bg);
  box-shadow: 0 4px 12px var(--action-shadow);
  color: var(--action-color);
  transform: translateY(-1px);
}
.actions .el-button.action-btn:active {
  box-shadow: 0 1px 4px var(--action-shadow);
  transform: translateY(0);
}
.actions .el-button.action-btn:focus-visible {
  outline: 2px solid var(--action-color);
  outline-offset: 2px;
}
.actions .el-button.action-btn--favorite {
  --action-color: #d95868;
  --action-bg: #fff8f9;
  --action-border: #f2cbd1;
  --action-hover-bg: #ffeff2;
  --action-active-bg: linear-gradient(135deg, #f1727f 0%, #e65468 100%);
  --action-shadow: rgba(229, 84, 104, 0.2);
}
.actions .el-button.action-btn--note {
  --action-color: #ad761d;
  --action-bg: #fffaf1;
  --action-border: #eed8ae;
  --action-hover-bg: #fff4df;
  --action-active-bg: linear-gradient(135deg, #e6a23c 0%, #cf8924 100%);
  --action-shadow: rgba(207, 137, 36, 0.2);
}
.actions .el-button.action-btn--ai {
  --action-color: #6474d7;
  --action-bg: #f7f8ff;
  --action-border: #d3d8f5;
  --action-hover-bg: #eef0ff;
  --action-active-bg: linear-gradient(135deg, #7588ee 0%, #667eea 100%);
  --action-shadow: rgba(102, 126, 234, 0.22);
}
.actions .el-button.action-btn--mastered {
  --action-color: #438f50;
  --action-bg: #f5fbf5;
  --action-border: #c9e3cc;
  --action-hover-bg: #ecf8ee;
  --action-active-bg: linear-gradient(135deg, #6abb70 0%, #4da45b 100%);
  --action-shadow: rgba(77, 164, 91, 0.2);
}
.actions .el-button.action-btn.is-active,
.actions .el-button.action-btn.is-active:hover,
.actions .el-button.action-btn.is-active:focus {
  border-color: transparent;
  background: var(--action-active-bg);
  box-shadow: 0 4px 12px var(--action-shadow);
  color: #fff;
}
.actions .el-button.action-btn.is-active:active {
  box-shadow: 0 2px 6px var(--action-shadow);
  transform: translateY(0);
}
.note-input { margin-top: 16px; display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
.ai-panel {
  margin-top: 16px;
  padding: 14px 16px;
  border: 1px solid rgba(102, 126, 234, 0.25);
  border-radius: 10px;
  background: linear-gradient(180deg, rgba(102, 126, 234, 0.04) 0%, rgba(255, 255, 255, 0) 100%);
}
.ai-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.ai-title {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-primary, #409eff);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
}
.ai-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
}
.ai-answer {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #ebeef5;
}
.ai-answer-label {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #909399;
  font-size: 12px;
  margin-bottom: 6px;
}
.ai-answer-text {
  color: #303133;
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}
.ai-cursor {
  display: inline-block;
  margin-left: 1px;
  color: var(--color-primary, #409eff);
  animation: ai-blink 1s steps(2, start) infinite;
}
@keyframes ai-blink {
  to { visibility: hidden; }
}
.note-list { margin-top: 22px; }
.note-list-header {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  font-size: 13px; color: #909399; letter-spacing: 1px; margin-bottom: 12px;
  padding-bottom: 8px; border-bottom: 1px dashed #e4e7ed;
}
.note-title { display: flex; align-items: center; gap: 6px; }
.note-list-header i { font-size: 15px; }
.note-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px;
  background: var(--color-primary, #409eff); color: #fff; font-size: 12px;
}
.note-timeline { padding-left: 4px; }
.note-timeline >>> .el-timeline-item__timestamp { font-size: 12px; color: #c0c4cc; }
.note-item {
  background: #fff; border: 1px solid #ebeef5; border-radius: 8px;
  padding: 12px 14px; color: #4a5568; font-size: 14px; line-height: 1.7;
  white-space: pre-wrap; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  transition: box-shadow .2s, border-color .2s;
}
.note-item:hover { border-color: var(--color-primary, #409eff); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08); }
.note-item.is-important { border-color: #e6a23c; background: #fffaf0; }
.note-content { margin-bottom: 8px; white-space: pre-wrap; word-break: break-word; line-height: 1.6; }
.note-content >>> img { max-width: 100%; }
.note-content >>> p { margin: 0 0 6px; }
.note-content >>> p:last-child { margin-bottom: 0; }
.note-content >>> pre { padding: 10px 12px; border-radius: 6px; background: #f5f7fa; overflow-x: auto; }
.note-content >>> code { padding: 2px 5px; border-radius: 3px; background: #f0f2f5; color: #c0392b; font-size: 13px; }
.note-content >>> pre code { padding: 0; background: transparent; color: inherit; }
.note-content >>> blockquote { margin: 6px 0; padding: 6px 12px; border-left: 3px solid #667eea; background: #f7f8fc; color: #606266; }
.note-content >>> ul, .note-content >>> ol { padding-left: 22px; margin: 4px 0; }
.note-editor-wrap { position: relative; z-index: 6; width: 100%; border: 1px solid #dcdfe6; border-radius: 8px; background: #fff; white-space: normal; text-align: left; }
.note-editor-toolbar { border-bottom: 1px solid #e4e7ed; border-radius: 8px 8px 0 0; }
.note-editor-toolbar >>> .w-e-bar { flex-wrap: wrap; }
.note-editor-toolbar >>> .w-e-bar-item { position: relative; z-index: 7; }
.note-editor-toolbar >>> .w-e-drop-panel { z-index: 2200 !important; }
.note-editor-toolbar >>> .w-e-select-list { z-index: 2200 !important; }
.note-editor-toolbar >>> .w-e-modal { z-index: 2300 !important; }
.note-editor { height: 220px; overflow-y: hidden; }
.note-input-actions { display: flex; justify-content: flex-end; gap: 8px; }
.answer-view {
  border: 1px solid transparent;
  border-radius: 6px;
}
.answer-editor { height: 280px; }
.answer-edit-actions {
  margin-top: 10px;
  padding: 0 12px 12px;
}
.note-actions { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
.note-editing { display: flex; flex-direction: column; gap: 8px; }
.note-edit-actions { display: flex; justify-content: flex-end; gap: 8px; }
.empty-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 56vh;
  padding: 48px 24px;
  border-radius: 14px;
  background: #fff;
}
.empty-state { width: 100%; text-align: center; }
.empty-state-icon {
  position: relative;
  width: 136px;
  height: 136px;
  margin: 0 auto 24px;
}
.empty-state-icon::before,
.empty-state-icon::after {
  position: absolute;
  border-radius: 50%;
  content: '';
  pointer-events: none;
}
.empty-state-icon::before {
  inset: 0;
  border: 1px solid #edf1fb;
  background: radial-gradient(circle at 50% 45%, #f2f5ff 0%, #fafbff 72%);
}
.empty-state-icon::after {
  inset: -14px;
  border: 1px dashed #e8edf9;
}
.empty-state-icon svg {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 8px 12px rgba(102, 126, 234, 0.1));
}
.empty-state-message {
  position: relative;
  display: inline-block;
  margin: 0;
  padding-bottom: 12px;
  color: #c0c4cc;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.6px;
}
.empty-state-message::after {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 34px;
  height: 3px;
  border-radius: 2px;
  background: linear-gradient(90deg, #8b9af0 0%, #667eea 100%);
  content: '';
  transform: translateX(-50%);
}

@media (max-width: 768px) {
  .knowledge-pane-mobile {
    width: 100%;
  }
  .knowledge-pane-mobile .toolbar {
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 10px;
  }
  .knowledge-pane-mobile .toolbar-left {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .knowledge-pane-mobile .toolbar-left >>> .el-radio-group {
    display: flex;
    width: 100%;
    grid-column: 1 / -1;
  }
  .knowledge-pane-mobile .toolbar-left >>> .el-radio-button {
    flex: 1;
    min-width: 0;
  }
  .knowledge-pane-mobile .toolbar-left >>> .el-radio-button__inner {
    width: 100%;
    box-sizing: border-box;
    padding-right: 8px;
    padding-left: 8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .knowledge-pane-mobile .scope-filter,
  .knowledge-pane-mobile .master-filter {
    width: 100%;
    min-width: 0;
  }
  .knowledge-pane-mobile .tag-filter {
    width: 100%;
    min-width: 0;
    grid-column: 1 / -1;
  }
  .knowledge-pane-mobile .search-input {
    width: 100%;
    min-width: 0;
    grid-column: 1 / -1;
  }
  .knowledge-pane-mobile .knowledge-card {
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    padding: 16px 14px 14px;
    border-color: #e8ecf3;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 4px 16px rgba(31, 45, 77, 0.06);
    touch-action: pan-y;
    user-select: text;
    -webkit-user-select: text;
  }
  .knowledge-pane-mobile .empty-tip {
    min-height: 360px;
    min-height: calc(100dvh - 220px);
    padding: 36px 18px;
    border-radius: 14px;
  }
  .knowledge-pane-mobile .empty-state-icon {
    width: 120px;
    height: 120px;
    margin-bottom: 22px;
  }
  .knowledge-pane-mobile .empty-state-icon::after { inset: -10px; }
  .knowledge-pane-mobile .empty-state-message { font-size: 14px; }
  .knowledge-pane-mobile .knowledge-card.page-turn-next-out,
  .knowledge-pane-mobile .knowledge-card.page-turn-prev-out,
  .knowledge-pane-mobile .knowledge-card.page-turn-next-in,
  .knowledge-pane-mobile .knowledge-card.page-turn-prev-in {
    transform-style: preserve-3d;
    backface-visibility: hidden;
    will-change: transform, opacity;
  }
  .knowledge-pane-mobile .knowledge-card.page-turn-next-out {
    transform-origin: left center;
    animation: knowledge-page-turn-next-out 280ms cubic-bezier(.4, 0, .2, 1) both;
  }
  .knowledge-pane-mobile .knowledge-card.page-turn-prev-out {
    transform-origin: right center;
    animation: knowledge-page-turn-prev-out 280ms cubic-bezier(.4, 0, .2, 1) both;
  }
  .knowledge-pane-mobile .knowledge-card.page-turn-next-in {
    transform-origin: right center;
    animation: knowledge-page-turn-next-in 300ms cubic-bezier(.2, .8, .2, 1) both;
  }
  .knowledge-pane-mobile .knowledge-card.page-turn-prev-in {
    transform-origin: left center;
    animation: knowledge-page-turn-prev-in 300ms cubic-bezier(.2, .8, .2, 1) both;
  }
  .knowledge-pane-mobile .question-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
  .knowledge-pane-mobile .question-title {
    width: 100%;
    flex-wrap: wrap;
    min-width: 0;
    gap: 4px 6px;
    line-height: 1.8;
  }
  .knowledge-pane-mobile .question-title > i {
    flex-shrink: 0;
  }
  .knowledge-pane-mobile .question-no {
    width: 22px;
    height: 22px;
    margin-top: 3px;
    font-size: 11px;
    box-shadow: 0 1px 4px rgba(102, 126, 234, 0.22);
  }
  .knowledge-pane-mobile .question-body {
    gap: 8px;
  }
  .knowledge-pane-mobile .question-title >>> .el-tag {
    max-width: calc(100% - 42px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .knowledge-pane-mobile .question.has-tag .question-header {
    padding-top: 10px;
  }
  .knowledge-pane-mobile .question.has-tag .question-title {
    padding-right: 62px;
  }
  .knowledge-pane-mobile .question.has-tag .question-meta {
    padding-right: 0;
  }
  .knowledge-pane-mobile .tag-corner {
    top: -17px;
    right: -15px;
    width: 120px;
    height: 120px;
    border-top-right-radius: 12px;
  }
  .knowledge-pane-mobile .tag-ribbon {
    top: 26px;
    right: -56px;
    width: 180px;
    height: 24px;
    padding: 0 8px;
    gap: 3px;
    font-size: 8.5px;
  }
  .knowledge-pane-mobile .tag-ribbon i {
    font-size: 9px;
  }
  .knowledge-pane-mobile .position-bar {
    margin-top: 14px;
  }
  .knowledge-pane-mobile .position-nav-btn {
    padding: 0 10px;
    font-size: 14px;
  }
  .knowledge-pane-mobile .position-core {
    padding: 5px 12px;
    gap: 6px;
  }
  .knowledge-pane-mobile .position-current {
    font-size: 14px;
  }
  .knowledge-pane-mobile .question-meta {
    width: 100%;
    align-items: flex-start;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 4px 12px;
    line-height: 1.5;
  }
  .knowledge-pane-mobile .question-text,
  .knowledge-pane-mobile .rich-text {
    min-width: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .knowledge-pane-mobile .question-text {
    font-size: 16px;
    line-height: 1.75;
  }
  .knowledge-pane-mobile .rich-text >>> img {
    max-width: 100%;
    height: auto;
  }
  .knowledge-pane-mobile .rich-text >>> table {
    display: block;
    max-width: 100%;
    overflow-x: auto;
  }
  .knowledge-pane-mobile .rich-text >>> pre {
    max-width: 100%;
    overflow-x: auto;
    white-space: pre;
  }
  .knowledge-pane-mobile .answer-header {
    display: none;
  }
  .knowledge-pane-mobile .answer {
    background: transparent;
    border: none;
    padding: 0;
    margin-top: 0;
    box-shadow: none;
  }
  .knowledge-pane-mobile .answer-collapse {
    border: 1px solid #ebeef5;
    border-radius: 10px;
    background: #fff;
    box-shadow: none;
    overflow: hidden;
  }
  .knowledge-pane-mobile .answer-position {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8px;
    margin-top: 14px;
    padding: 6px 0;
    border-top: 1px dashed rgba(102, 126, 234, 0.22);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    line-height: 1.5;
  }
  .knowledge-pane-mobile .answer-position-current {
    color: var(--color-primary, #409eff);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.5px;
    padding: 2px 8px;
    border-radius: 6px;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .knowledge-pane-mobile .answer-position-current:active {
    background: rgba(102, 126, 234, 0.14);
  }
  .knowledge-pane-mobile .answer-position .position-input {
    width: 64px;
    padding: 1px 4px;
    font-size: 15px;
  }
  .knowledge-pane-mobile .answer-position-sep {
    color: rgba(102, 126, 234, 0.55);
  }
  .knowledge-pane-mobile .answer-position-total {
    color: #909399;
    font-weight: 600;
  }
  .knowledge-pane-mobile .answer-collapse >>> .el-collapse-item__header {
    height: 46px;
    padding: 0 16px;
    background: transparent;
    border-bottom: 1px solid transparent;
    font-size: 13px;
    font-weight: 500;
    color: var(--text-primary, #303133);
    letter-spacing: 0.5px;
    transition: background-color .2s ease;
  }
  .knowledge-pane-mobile .answer-collapse >>> .el-collapse-item__header:hover {
    background-color: rgba(102, 126, 234, 0.04);
  }
  .knowledge-pane-mobile .answer-collapse >>> .el-collapse-item__header.is-active {
    color: var(--color-primary, #409eff);
    border-bottom-color: #f0f2f5;
  }
  .knowledge-pane-mobile .answer-collapse >>> .el-collapse-item__wrap {
    border-top: none;
    background: linear-gradient(180deg, rgba(102, 126, 234, 0.02) 0%, rgba(255, 255, 255, 0) 100%);
  }
  .knowledge-pane-mobile .answer-collapse >>> .el-collapse-item__content {
    padding: 0;
  }
  .knowledge-pane-mobile .answer-collapse-body {
    padding: 14px 16px 18px;
    color: #4a5568;
    line-height: 1.85;
    font-size: 15px;
  }
  .knowledge-pane-mobile .answer-collapse-body >>> p {
    margin: 0 0 10px;
  }
  .knowledge-pane-mobile .answer-collapse-body >>> p:last-child {
    margin-bottom: 0;
  }
  .knowledge-pane-mobile .answer-collapse-body >>> strong {
    color: var(--text-primary, #303133);
  }
  .knowledge-pane-mobile .qa-divider {
    display: none;
  }
  .knowledge-pane-mobile .actions .el-button {
    min-width: 0;
    min-height: 30px;
    margin-left: 0;
    padding-right: 6px;
    padding-left: 6px;
  }
  .knowledge-pane-mobile .actions {
    margin-top: 16px;
    padding: 9px;
    gap: 8px;
    border-color: #e8ecf3;
    border-radius: 10px;
    background: #f8fafc;
    box-shadow: none;
  }
  .knowledge-pane-mobile .action-group-primary {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: stretch;
    gap: 6px;
  }
  .knowledge-pane-mobile .action-group-primary .el-button {
    width: 100%;
    margin-left: 0;
    padding-left: 6px;
    padding-right: 6px;
  }
  .knowledge-pane-mobile .action-group-nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    justify-content: stretch;
    gap: 10px;
  }
  .knowledge-pane-mobile .action-group-nav .el-button {
    width: 100%;
  }
  .knowledge-pane-mobile .note-input {
    align-items: stretch;
    margin-top: 12px;
  }
  .knowledge-pane-mobile .note-input .el-button {
    width: 100%;
  }
  .knowledge-pane-mobile .ai-panel {
    margin-top: 12px;
    padding: 12px;
  }
  .knowledge-pane-mobile .ai-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .knowledge-pane-mobile .ai-actions .el-button {
    width: 100%;
  }
  .knowledge-pane-mobile .note-list {
    margin-top: 18px;
  }
  .knowledge-pane-mobile .note-timeline {
    padding-left: 0;
  }
  .knowledge-pane-mobile .note-timeline >>> .el-timeline-item {
    padding-bottom: 14px;
  }
  .knowledge-pane-mobile .note-timeline >>> .el-timeline-item__wrapper {
    padding-left: 20px;
  }
  .knowledge-pane-mobile .note-timeline >>> .el-timeline-item__timestamp {
    margin-bottom: 6px;
  }
  .knowledge-pane-mobile .note-item {
    padding: 11px 12px;
    border-radius: 8px;
  }
  .knowledge-pane-mobile .note-item,
  .knowledge-pane-mobile .note-content {
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .knowledge-pane-mobile .note-actions,
  .knowledge-pane-mobile .note-edit-actions {
    flex-wrap: wrap;
    justify-content: flex-start;
  }
  .knowledge-pane-mobile .note-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }
  .knowledge-pane-mobile .note-actions .el-button {
    min-height: 28px;
    padding: 3px 2px;
    line-height: 1.25;
    white-space: normal;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog {
    width: calc(100% - 24px) !important;
    max-width: 520px;
    margin-top: 5vh !important;
    border-radius: 12px;
    overflow: hidden;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-dialog__header {
    padding: 16px 16px 12px;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-dialog__title {
    font-size: 16px;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-dialog__body {
    max-height: calc(100vh - 220px);
    padding: 0 16px 4px;
    overflow-y: auto;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-form-item {
    margin-bottom: 16px;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-form-item__label {
    display: block;
    float: none;
    width: auto !important;
    padding: 0 0 6px;
    line-height: 20px;
    text-align: left;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-form-item__content {
    margin-left: 0 !important;
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-dialog__footer {
    padding: 10px 16px calc(16px + env(safe-area-inset-bottom));
  }
  .knowledge-pane-mobile >>> .knowledge-mobile-dialog .el-dialog__footer .el-button {
    min-width: 88px;
    min-height: 36px;
  }
}

@media (max-width: 360px) {
  .knowledge-pane-mobile .toolbar-left >>> .el-radio-button__inner {
    padding-right: 5px;
    padding-left: 5px;
    font-size: 12px;
  }
  .knowledge-pane-mobile .question-meta {
    font-size: 11px;
  }
  .knowledge-pane-mobile .actions {
    padding: 8px;
  }
  .knowledge-pane-mobile .actions .el-button {
    padding-right: 5px;
    padding-left: 5px;
    font-size: 12px;
  }
}

@keyframes knowledge-page-turn-next-out {
  0% {
    opacity: 1;
    transform: perspective(1200px) rotateY(0deg) translateX(0);
  }
  100% {
    opacity: .15;
    transform: perspective(1200px) rotateY(-78deg) translateX(-18%);
  }
}

@keyframes knowledge-page-turn-prev-out {
  0% {
    opacity: 1;
    transform: perspective(1200px) rotateY(0deg) translateX(0);
  }
  100% {
    opacity: .15;
    transform: perspective(1200px) rotateY(78deg) translateX(18%);
  }
}

@keyframes knowledge-page-turn-next-in {
  0% {
    opacity: .15;
    transform: perspective(1200px) rotateY(78deg) translateX(18%);
  }
  100% {
    opacity: 1;
    transform: perspective(1200px) rotateY(0deg) translateX(0);
  }
}

@keyframes knowledge-page-turn-prev-in {
  0% {
    opacity: .15;
    transform: perspective(1200px) rotateY(-78deg) translateX(-18%);
  }
  100% {
    opacity: 1;
    transform: perspective(1200px) rotateY(0deg) translateX(0);
  }
}
</style>

<style>
.knowledge-confirm {
  width: 420px;
  max-width: calc(100vw - 32px);
  padding-bottom: 16px;
  border-radius: 12px;
  overflow: hidden;
}
.knowledge-confirm .el-message-box__header {
  padding: 18px 20px 8px;
}
.knowledge-confirm .el-message-box__title {
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}
.knowledge-confirm .el-message-box__content {
  padding: 12px 20px 8px;
}
.knowledge-confirm .el-message-box__status {
  top: 14px;
  color: #e6a23c;
}
.knowledge-confirm .el-message-box__message {
  color: #606266;
  font-size: 14px;
  line-height: 1.7;
}
.knowledge-confirm .el-message-box__btns {
  display: flex;
  gap: 10px;
  padding: 12px 20px 0;
}
.knowledge-confirm .el-message-box__btns .el-button {
  flex: 1;
  min-width: 0;
  margin-left: 0;
  min-height: 36px;
  border-radius: 6px;
}
.knowledge-confirm--danger .el-button--primary {
  order: 2;
  background-color: #f56c6c;
  border-color: #f56c6c;
}
.knowledge-confirm--danger .el-button--primary:hover,
.knowledge-confirm--danger .el-button--primary:focus {
  background-color: #f78989;
  border-color: #f78989;
}
.knowledge-confirm--success .el-message-box__status {
  color: #67c23a;
}
.knowledge-confirm--success .el-button--primary {
  order: 2;
  background-color: #67c23a;
  border-color: #67c23a;
}
.knowledge-confirm--success .el-button--primary:hover,
.knowledge-confirm--success .el-button--primary:focus {
  background-color: #85ce61;
  border-color: #85ce61;
}

@media (max-width: 768px) {
  .knowledge-confirm {
    width: calc(100vw - 32px);
    max-width: 360px;
    margin-top: 0 !important;
    padding-bottom: calc(12px + env(safe-area-inset-bottom));
    border-radius: 14px;
  }
  .knowledge-confirm .el-message-box__header {
    padding: 18px 18px 6px;
    text-align: center;
  }
  .knowledge-confirm .el-message-box__title {
    font-size: 16px;
  }
  .knowledge-confirm .el-message-box__content {
    padding: 10px 20px 8px;
    text-align: center;
  }
  .knowledge-confirm .el-message-box__status {
    position: static;
    display: block;
    margin: 0 auto 8px;
    transform: none;
    font-size: 28px;
  }
  .knowledge-confirm .el-message-box__message {
    font-size: 14px;
  }
  .knowledge-confirm .el-message-box__btns {
    padding: 12px 18px 0;
  }
  .knowledge-confirm .el-message-box__btns .el-button {
    min-height: 40px;
    font-size: 14px;
  }
}
</style>
