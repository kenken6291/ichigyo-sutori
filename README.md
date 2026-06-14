# 📜 一行ストーリー

> ひとつの行が、やがて壮大な物語になる — みんなで紡ぐリレー小説プラットフォーム

**ライブデモ:** https://kenken6291.github.io/ichigyo-sutori/

---

## 🚀 GitHub Pages 公開手順

### ステップ 1: リポジトリを作成する

1. [GitHub](https://github.com) にログイン
2. 右上の `+` → **「New repository」** をクリック
3. 以下を入力:
   - Repository name: `Ichigyo-sutori`
   - Public を選択
   - 「Create repository」をクリック

---

### ステップ 2: ファイルをアップロードする

#### 方法 A: ブラウザから（コマンドライン不要）

1. 作成したリポジトリのページを開く
2. 「uploading an existing file」リンクをクリック
3. `index.html`・`style.css`・`script.js` の3ファイルを**ドラッグ＆ドロップ**
4. 「Commit changes」をクリック

#### 方法 B: Git コマンドライン

```bash
# ① ローカルにフォルダを作成してファイルを配置
mkdir Ichigyo-sutori
cd Ichigyo-sutori
# index.html, style.css, script.js を配置する

# ② Git 初期化 & コミット
git init
git add .
git commit -m "🎉 first commit: 一行ストーリー"

# ③ GitHub リモートと接続してプッシュ
git remote add origin https://github.com/kenken6291/ichigyo-sutori.git
git branch -M main
git push -u origin main
```

---

### ステップ 3: GitHub Pages を有効化する

1. リポジトリの **「Settings」** タブを開く
2. 左サイドバーの **「Pages」** をクリック
3. **Source** を `Deploy from a branch` に設定
4. **Branch** を `main` / `(root)` に設定して **「Save」**
5. 数分後に `https://kenken6291.github.io/Ichigyo-sutori/` で公開されます ✅

---

## 📁 ファイル構成

```
Ichigyo-sutori/
├── index.html   # メイン HTML（構造）
├── style.css    # スタイルシート（デザイン・レスポンシブ）
├── script.js    # JavaScript（ロジック・LocalStorage）
└── README.md    # このファイル
```

---

## ✨ 機能一覧

| 機能 | 説明 |
|------|------|
| 📖 小説モード | ストーリーを一続きの文章として読める |
| 📋 タイムラインモード | 一行ずつ、投稿者・日時と共に表示 |
| ✍️ 投稿フォーム | 50〜100文字の制限付き一行投稿 |
| 💜 いいねボタン | 各行にリアクションできる |
| 💾 LocalStorage 保存 | リロードしても自ブラウザ内でデータが残る |
| 📱 レスポンシブ | スマホ・タブレット・PCに最適化 |

---

## 🔒 セキュリティについて

- **APIキー・秘密鍵は一切含まれていません**
- データはブラウザの LocalStorage に保存されます
- 他のデバイス・ユーザーとのリアルタイム共有は**現バージョンでは非対応**

---

## 🌐 外部 DB との連携（将来の拡張）

`script.js` の `DataAdapter` オブジェクトを Supabase や Firebase に差し替えるだけで、
リアルタイムのデータ共有が実現できます。詳細は `script.js` 内のコメントを参照。

```js
// script.js の DataAdapter を以下のように差し替えるだけ:
// - Supabase: Row Level Security + anon key（公開しても安全）
// - Firebase: Anonymous Auth + Firestore Rules
```

---

## 📝 ライセンス

MIT License — 自由に改変・再配布してください。
