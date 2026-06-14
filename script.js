/**
 * 一行ストーリー — script.js
 *
 * アーキテクチャ:
 *   【現在】LocalStorage でデータを管理（GitHub Pages で即動作）
 *   【将来】下部の DataAdapter を Supabase / Firebase 等に差し替えるだけで
 *           外部 DB と連携可能なプレースホルダー構造になっています。
 */

'use strict';

/* ====================================================
   CONFIG
==================================================== */
const CONFIG = {
  STORAGE_KEY: 'ichigyo_story_v1',
  MIN_CHARS:   50,
  MAX_CHARS:   100,
  STORY_TITLE: '名もなき旅人の物語',
  CHAPTER:     1,
};

/* ====================================================
   【将来の外部 API 連携用プレースホルダー】
   DataAdapter を差し替えるだけで Supabase / Firebase 等に切り替え可能。

   例: Supabase に切り替える場合
   ─────────────────────────────
   import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
   const supabase = createClient(YOUR_SUPABASE_URL, YOUR_SUPABASE_ANON_KEY);
   // ↑ anon key はフロントに出しても Row Level Security (RLS) で安全

   const DataAdapter = {
     async getLines() {
       const { data } = await supabase
         .from('story_lines')
         .select('*')
         .order('created_at', { ascending: true });
       return data || [];
     },
     async addLine(entry) {
       await supabase.from('story_lines').insert(entry);
     },
     async toggleLike(id, liked) {
       const { data } = await supabase.from('story_lines').select('likes').eq('id', id).single();
       await supabase.from('story_lines').update({ likes: (data?.likes || 0) + (liked ? 1 : -1) }).eq('id', id);
     },
   };
   ─────────────────────────────
==================================================== */

/**
 * LocalStorage DataAdapter（現在の実装）
 */
const DataAdapter = {
  /** 全行データを取得 */
  async getLines() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  /** データを保存 */
  async saveLines(lines) {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(lines));
  },

  /** 1行追加 */
  async addLine(entry) {
    const lines = await this.getLines() || [];
    lines.push(entry);
    await this.saveLines(lines);
  },

  /** いいね更新 */
  async updateLike(id, delta) {
    const lines = await this.getLines() || [];
    const target = lines.find(l => l.id === id);
    if (target) {
      target.likes = Math.max(0, (target.likes || 0) + delta);
      await this.saveLines(lines);
    }
    return target?.likes ?? 0;
  },
};

/* ====================================================
   初期デモデータ
==================================================== */
const DEMO_LINES = [
  {
    id: 'demo_1',
    text: '霧深い夜明け、旅人はひとり、見知らぬ村の石畳の上に立っていた。',
    author: '語り部 壱',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    likes: 12,
  },
  {
    id: 'demo_2',
    text: '村はどこか静かすぎた——煙突から煙は上がっているのに、犬の吠え声ひとつ聞こえない。',
    author: '語り部 弐',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    likes: 8,
  },
  {
    id: 'demo_3',
    text: '旅人が最初に気づいたのは、どの家の窓にも鏡が貼りつけられていることだった。',
    author: '語り部 参',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    likes: 15,
  },
  {
    id: 'demo_4',
    text: 'そして鏡の中には、旅人自身ではなく、老いた女が一人、ただこちらを見つめていた。',
    author: '語り部 四',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    likes: 21,
  },
  {
    id: 'demo_5',
    text: '旅人が手を振ると、老女はゆっくりと首を横に振り、唇だけで「逃げろ」と動かした。',
    author: '語り部 五',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    likes: 34,
  },
];

/* ====================================================
   STATE
==================================================== */
let state = {
  lines:       [],         // ストーリー行データ配列
  viewMode:    'novel',    // 'novel' | 'timeline'
  likedIds:    new Set(),  // いいね済みの行ID（LocalStorage管理）
  isPosting:   false,
};

/* ====================================================
   DOM refs
==================================================== */
const $ = id => document.getElementById(id);
const DOM = {
  viewNovel:       $('viewNovel'),
  viewTimeline:    $('viewTimeline'),
  novelBody:       $('novelBody'),
  timelineList:    $('timelineList'),
  toggleMode:      $('toggleMode'),
  modeIcon:        $('modeIcon'),
  modeLabel:       $('modeLabel'),
  chapterNum:      $('chapterNum'),
  storyTitle:      $('storyTitle'),
  lineCount:       $('lineCount'),
  authorCount:     $('authorCount'),
  lastLinePreview: $('lastLinePreview'),
  nicknameInput:   $('nicknameInput'),
  storyInput:      $('storyInput'),
  charCount:       $('charCount'),
  charHint:        $('charHint'),
  charCounter:     document.querySelector('.char-counter'),
  postBtn:         $('postBtn'),
  toast:           $('toast'),
  modalOverlay:    $('modalOverlay'),
  modalMsg:        $('modalMsg'),
  modalClose:      $('modalClose'),
};

/* ====================================================
   INIT
==================================================== */
async function init() {
  // liked IDs を復元
  try {
    const raw = localStorage.getItem('ichigyo_liked_v1');
    if (raw) state.likedIds = new Set(JSON.parse(raw));
  } catch { /* ignore */ }

  // データ読み込み
  let lines = await DataAdapter.getLines();

  // 初回はデモデータを投入
  if (!lines) {
    lines = DEMO_LINES;
    await DataAdapter.saveLines(lines);
  }

  state.lines = lines;

  // タイトル / メタ
  DOM.storyTitle.textContent = CONFIG.STORY_TITLE;
  DOM.chapterNum.textContent = CONFIG.CHAPTER;

  renderAll();
  bindEvents();
}

/* ====================================================
   RENDER
==================================================== */
function renderAll() {
  updateMeta();
  updateLastLinePreview();
  if (state.viewMode === 'novel') {
    renderNovel();
  } else {
    renderTimeline();
  }
}

/** ヘッダーのメタ情報更新 */
function updateMeta() {
  DOM.lineCount.textContent = state.lines.length;
  const authors = new Set(state.lines.map(l => l.author || '匿名'));
  DOM.authorCount.textContent = authors.size;
}

/** 直前の行プレビュー更新 */
function updateLastLinePreview() {
  const last = state.lines[state.lines.length - 1];
  DOM.lastLinePreview.textContent = last ? last.text : '（まだ物語は始まっていません）';
}

/** 小説モード描画 */
function renderNovel() {
  if (state.lines.length === 0) {
    DOM.novelBody.innerHTML = '<div class="empty-state"><span class="empty-icon">📜</span>物語はまだ始まっていません。最初の一行を書いてみましょう。</div>';
    return;
  }
  DOM.novelBody.innerHTML = state.lines
    .map(l => `<span class="novel-line">${escHtml(l.text)}</span>`)
    .join('');
}

/** タイムラインモード描画 */
function renderTimeline() {
  if (state.lines.length === 0) {
    DOM.timelineList.innerHTML = '<div class="empty-state"><span class="empty-icon">📜</span>物語はまだ始まっていません。最初の一行を書いてみましょう。</div>';
    return;
  }
  DOM.timelineList.innerHTML = state.lines
    .map((l, i) => buildTimelineItem(l, i))
    .join('');
}

/** タイムラインアイテム HTML 生成 */
function buildTimelineItem(line, index) {
  const liked   = state.likedIds.has(line.id);
  const author  = escHtml(line.author || '匿名の語り部');
  const date    = formatDate(line.createdAt);
  const likes   = line.likes || 0;
  return `
    <div class="timeline-item" data-id="${escHtml(line.id)}">
      <div class="tl-num">${index + 1}</div>
      <div class="tl-body">
        <p class="tl-text">${escHtml(line.text)}</p>
        <div class="tl-meta">
          <span class="tl-author">語り部：<span class="author-name">${author}</span></span>
          <span class="tl-time">${date}</span>
          <button
            class="btn-like ${liked ? 'liked' : ''}"
            data-id="${escHtml(line.id)}"
            aria-label="いいね"
            aria-pressed="${liked}"
          >
            <span class="like-icon">${liked ? '💜' : '🤍'}</span>
            <span class="like-count">${likes}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

/* ====================================================
   EVENTS
==================================================== */
function bindEvents() {
  // モード切替
  DOM.toggleMode.addEventListener('click', toggleViewMode);

  // 文字カウント & バリデーション
  DOM.storyInput.addEventListener('input', onTextInput);

  // 投稿
  DOM.postBtn.addEventListener('click', onPost);

  // いいね（タイムラインリスト内の委譲）
  DOM.timelineList.addEventListener('click', onLikeClick);

  // モーダル閉じる
  DOM.modalClose.addEventListener('click', () => DOM.modalOverlay.classList.add('hidden'));
  DOM.modalOverlay.addEventListener('click', e => {
    if (e.target === DOM.modalOverlay) DOM.modalOverlay.classList.add('hidden');
  });

  // キーボード: Ctrl+Enter / Cmd+Enter で投稿
  DOM.storyInput.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (!DOM.postBtn.disabled) onPost();
    }
  });
}

/** 表示モード切替 */
function toggleViewMode() {
  if (state.viewMode === 'novel') {
    state.viewMode = 'timeline';
    DOM.viewNovel.classList.add('hidden');
    DOM.viewTimeline.classList.remove('hidden');
    DOM.modeIcon.textContent  = '📜';
    DOM.modeLabel.textContent = '小説モード';
    renderTimeline();
  } else {
    state.viewMode = 'novel';
    DOM.viewTimeline.classList.add('hidden');
    DOM.viewNovel.classList.remove('hidden');
    DOM.modeIcon.textContent  = '📖';
    DOM.modeLabel.textContent = '小説モード';
    renderNovel();
  }
}

/** テキスト入力ハンドラ */
function onTextInput() {
  const len = DOM.storyInput.value.length;
  DOM.charCount.textContent = len;

  const counter = DOM.charCounter;
  counter.classList.remove('warn', 'ok');

  if (len > CONFIG.MAX_CHARS) {
    counter.classList.add('warn');
    DOM.charHint.textContent = '文字数が超過しています';
    DOM.postBtn.disabled = true;
  } else if (len >= CONFIG.MIN_CHARS) {
    counter.classList.add('ok');
    DOM.charHint.textContent = '✓ 投稿できます';
    DOM.postBtn.disabled = false;
  } else {
    DOM.charHint.textContent = `（あと ${CONFIG.MIN_CHARS - len} 文字）`;
    DOM.postBtn.disabled = true;
  }
}

/** 投稿ハンドラ */
async function onPost() {
  if (state.isPosting) return;
  const text   = DOM.storyInput.value.trim();
  const author = DOM.nicknameInput.value.trim() || '匿名の語り部';

  if (text.length < CONFIG.MIN_CHARS || text.length > CONFIG.MAX_CHARS) return;

  state.isPosting = true;
  DOM.postBtn.disabled = true;

  const entry = {
    id:        generateId(),
    text,
    author,
    createdAt: new Date().toISOString(),
    likes:     0,
  };

  try {
    await DataAdapter.addLine(entry);
    state.lines.push(entry);

    // フォームリセット
    DOM.storyInput.value = '';
    DOM.charCount.textContent = '0';
    DOM.charHint.textContent = `（50文字以上で投稿できます）`;
    DOM.charCounter.classList.remove('warn', 'ok');

    renderAll();
    showToast('✍️ あなたの一行が物語に紡がれました');

    // タイムラインモードなら最新行へスクロール
    if (state.viewMode === 'timeline') {
      setTimeout(() => {
        const items = DOM.timelineList.querySelectorAll('.timeline-item');
        items[items.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  } catch (err) {
    console.error(err);
    showToast('⚠️ 投稿に失敗しました。もう一度お試しください。');
  } finally {
    state.isPosting = false;
    // 文字数再バリデーション
    onTextInput();
  }
}

/** いいねクリック（委譲） */
async function onLikeClick(e) {
  const btn = e.target.closest('.btn-like');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!id) return;

  const alreadyLiked = state.likedIds.has(id);
  const delta        = alreadyLiked ? -1 : 1;

  // 楽観的 UI 更新
  const lineObj = state.lines.find(l => l.id === id);
  if (!lineObj) return;

  if (alreadyLiked) {
    state.likedIds.delete(id);
  } else {
    state.likedIds.add(id);
  }

  lineObj.likes = Math.max(0, (lineObj.likes || 0) + delta);

  // DOM 直接更新（タイムライン再描画なし → チラつき防止）
  const icon  = btn.querySelector('.like-icon');
  const count = btn.querySelector('.like-count');
  if (alreadyLiked) {
    btn.classList.remove('liked');
    btn.setAttribute('aria-pressed', 'false');
    if (icon)  icon.textContent  = '🤍';
  } else {
    btn.classList.add('liked');
    btn.setAttribute('aria-pressed', 'true');
    if (icon)  icon.textContent  = '💜';
  }
  if (count) count.textContent = lineObj.likes;

  // 永続化
  try {
    await DataAdapter.updateLike(id, delta);
    saveLikedIds();
  } catch (err) {
    console.error('Like update failed:', err);
  }
}

/* ====================================================
   HELPERS
==================================================== */
/** いいね済み ID を LocalStorage に保存 */
function saveLikedIds() {
  localStorage.setItem('ichigyo_liked_v1', JSON.stringify([...state.likedIds]));
}

/** ユニーク ID 生成 */
function generateId() {
  return 'line_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

/** HTML エスケープ */
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 日付フォーマット */
function formatDate(isoStr) {
  if (!isoStr) return '';
  try {
    const d    = new Date(isoStr);
    const now  = new Date();
    const diff = (now - d) / 1000; // 秒差

    if (diff < 60)     return 'たった今';
    if (diff < 3600)   return `${Math.floor(diff / 60)} 分前`;
    if (diff < 86400)  return `${Math.floor(diff / 3600)} 時間前`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} 日前`;

    return d.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' });
  } catch {
    return '';
  }
}

/** トースト表示 */
let toastTimer = null;
function showToast(msg, duration = 3000) {
  DOM.toast.textContent = msg;
  DOM.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => DOM.toast.classList.remove('show'), duration);
}

/* ====================================================
   START
==================================================== */
document.addEventListener('DOMContentLoaded', init);
