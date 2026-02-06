# Lifelog Skill 実装計画

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Webカメラで5分間隔キャプチャし、ライフログを記録するClaude Codeスキルを実装する

**Architecture:** シェルスクリプトベースのデーモンがキャプチャを担当し、Claude Codeスキル（markdown）がコマンドインターフェースを提供。Free/Proティアを分離し、AI分析はClaude Code内で実行。

**Tech Stack:** Bash, ffmpeg/imagesnap, Claude Code Skills (markdown), JSONL

---

## Task 1: ディレクトリ構造とセットアップスクリプト

**Files:**
- Create: `~/.claude/skills/lifelog/scripts/setup.sh`

**Step 1: セットアップスクリプトを作成**

```bash
#!/bin/bash
# setup.sh - Lifelog初回セットアップ

LIFELOG_DIR="$HOME/.lifelog"

# ディレクトリ作成
mkdir -p "$LIFELOG_DIR/captures"
mkdir -p "$LIFELOG_DIR/logs"
mkdir -p "$LIFELOG_DIR/analysis"

# パーミッション設定（ユーザーのみアクセス可能）
chmod 700 "$LIFELOG_DIR"

# デフォルト設定ファイル作成
if [ ! -f "$LIFELOG_DIR/config.json" ]; then
    cat > "$LIFELOG_DIR/config.json" << 'EOF'
{
  "autoStart": true,
  "intervalMinutes": 5,
  "tier": "free"
}
EOF
fi

echo "Lifelog setup complete: $LIFELOG_DIR"
```

**Step 2: スクリプトを配置してテスト**

Run: `mkdir -p ~/.claude/skills/lifelog/scripts && chmod +x ~/.claude/skills/lifelog/scripts/setup.sh`

**Step 3: 実行して動作確認**

Run: `~/.claude/skills/lifelog/scripts/setup.sh`
Expected: `Lifelog setup complete: /Users/<user>/.lifelog`

**Step 4: ディレクトリ構造を確認**

Run: `ls -la ~/.lifelog/`
Expected: captures/, logs/, analysis/, config.json が存在

**Step 5: コミット**

```bash
git add ~/.claude/skills/lifelog/scripts/setup.sh
git commit -m "feat(lifelog): add setup script for initial directory structure"
```

---

## Task 2: キャプチャスクリプト（単発）

**Files:**
- Create: `~/.claude/skills/lifelog/scripts/capture.sh`

**Step 1: プラットフォーム検出とキャプチャスクリプトを作成**

```bash
#!/bin/bash
# capture.sh - 単発Webカメラキャプチャ

set -e

LIFELOG_DIR="$HOME/.lifelog"
DATE_DIR="$LIFELOG_DIR/captures/$(date +%Y/%m/%d)"
FILENAME="$(date +%H-%M-%S).jpg"
OUTPUT="$DATE_DIR/$FILENAME"
LOG_FILE="$LIFELOG_DIR/logs/$(date +%Y-%m-%d).jsonl"

# ディレクトリ作成
mkdir -p "$DATE_DIR"
mkdir -p "$(dirname "$LOG_FILE")"

# プラットフォーム検出
detect_platform() {
    case "$(uname -s)" in
        Darwin*) echo "macos" ;;
        Linux*)  echo "linux" ;;
        MINGW*|MSYS*|CYGWIN*) echo "windows" ;;
        *) echo "unknown" ;;
    esac
}

# キャプチャ実行
capture() {
    local platform=$(detect_platform)

    if command -v ffmpeg &> /dev/null; then
        case "$platform" in
            macos)
                ffmpeg -f avfoundation -i "0" -frames:v 1 -y "$OUTPUT" 2>/dev/null
                ;;
            linux)
                ffmpeg -f v4l2 -i /dev/video0 -frames:v 1 -y "$OUTPUT" 2>/dev/null
                ;;
            windows)
                ffmpeg -f dshow -i video="Integrated Camera" -frames:v 1 -y "$OUTPUT" 2>/dev/null
                ;;
            *)
                echo "Error: Unsupported platform" >&2
                return 1
                ;;
        esac
    elif [ "$platform" = "macos" ] && command -v imagesnap &> /dev/null; then
        imagesnap -q "$OUTPUT"
    else
        echo "Error: ffmpeg (or imagesnap on macOS) is required" >&2
        echo "Install with: brew install ffmpeg" >&2
        return 1
    fi
}

# メイン処理
if capture; then
    # ログ追記（相対パスで保存）
    REL_PATH="captures/$(date +%Y/%m/%d)/$FILENAME"
    echo "{\"ts\":\"$(date -Iseconds)\",\"image\":\"$REL_PATH\"}" >> "$LOG_FILE"
    echo "Captured: $OUTPUT"
else
    # エラーログ
    echo "{\"ts\":\"$(date -Iseconds)\",\"error\":\"capture_failed\"}" >> "$LOG_FILE"
    exit 1
fi
```

**Step 2: スクリプトに実行権限を付与**

Run: `chmod +x ~/.claude/skills/lifelog/scripts/capture.sh`

**Step 3: キャプチャテスト**

Run: `~/.claude/skills/lifelog/scripts/capture.sh`
Expected: `Captured: /Users/<user>/.lifelog/captures/2026/02/06/HH-MM-SS.jpg`

**Step 4: ログファイル確認**

Run: `cat ~/.lifelog/logs/$(date +%Y-%m-%d).jsonl`
Expected: JSONL形式のエントリが存在

**Step 5: コミット**

```bash
git add ~/.claude/skills/lifelog/scripts/capture.sh
git commit -m "feat(lifelog): add single capture script with cross-platform support"
```

---

## Task 3: デーモンスクリプト

**Files:**
- Create: `~/.claude/skills/lifelog/scripts/lifelog-daemon.sh`

**Step 1: デーモンスクリプトを作成**

```bash
#!/bin/bash
# lifelog-daemon.sh - バックグラウンドキャプチャデーモン

LIFELOG_DIR="$HOME/.lifelog"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$LIFELOG_DIR/daemon.pid"
CONFIG_FILE="$LIFELOG_DIR/config.json"

# 設定読み込み（jqがなければデフォルト値）
get_interval() {
    if command -v jq &> /dev/null && [ -f "$CONFIG_FILE" ]; then
        local minutes=$(jq -r '.intervalMinutes // 5' "$CONFIG_FILE")
        echo $((minutes * 60))
    else
        echo 300  # デフォルト5分
    fi
}

# メインループ
main() {
    local interval=$(get_interval)
    echo "Lifelog daemon started (interval: ${interval}s)"
    echo $$ > "$PID_FILE"

    trap "rm -f $PID_FILE; echo 'Daemon stopped'; exit 0" SIGTERM SIGINT

    while true; do
        "$SCRIPT_DIR/capture.sh" || echo "Capture failed at $(date)"
        sleep "$interval"
    done
}

main
```

**Step 2: 実行権限を付与**

Run: `chmod +x ~/.claude/skills/lifelog/scripts/lifelog-daemon.sh`

**Step 3: 短時間テスト（手動停止）**

Run: `~/.claude/skills/lifelog/scripts/lifelog-daemon.sh &`
Expected: `Lifelog daemon started (interval: 300s)` と PIDが表示

**Step 4: PIDファイル確認**

Run: `cat ~/.lifelog/daemon.pid`
Expected: プロセスIDが表示

**Step 5: デーモン停止**

Run: `kill $(cat ~/.lifelog/daemon.pid)`
Expected: `Daemon stopped`

**Step 6: コミット**

```bash
git add ~/.claude/skills/lifelog/scripts/lifelog-daemon.sh
git commit -m "feat(lifelog): add background daemon with configurable interval"
```

---

## Task 4: メインスキル定義

**Files:**
- Create: `~/.claude/skills/lifelog/lifelog.md`

**Step 1: メインスキルファイルを作成**

```markdown
---
name: lifelog
description: 作業中の自分を定期キャプチャしてライフログを記録
commands:
  - start
  - stop
  - status
  - analyze
  - export
---

# Lifelog

作業中のWebカメラキャプチャを5分間隔で記録するスキル。

## Tier
- **Free**: キャプチャ + タイムスタンプ記録
- **Pro**: Claude Codeによる在席判定・疲労度分析

## コマンド
- `/lifelog start` - 記録開始
- `/lifelog stop` - 記録停止
- `/lifelog status` - 状態確認
- `/lifelog analyze [date]` - AI分析（Pro）
- `/lifelog export [date]` - CSVエクスポート

## データ保存場所
`~/.lifelog/`

## 必要な外部ツール
- ffmpeg（推奨）または imagesnap（macOS）
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/lifelog.md
git commit -m "feat(lifelog): add main skill definition"
```

---

## Task 5: start コマンド

**Files:**
- Create: `~/.claude/skills/lifelog/start.md`

**Step 1: startスキルを作成**

```markdown
---
name: start
description: Lifelogの記録を開始
---

# /lifelog start

## 実行手順

1. セットアップ確認
```bash
~/.claude/skills/lifelog/scripts/setup.sh
```

2. 既存デーモンの確認
```bash
if [ -f ~/.lifelog/daemon.pid ] && kill -0 $(cat ~/.lifelog/daemon.pid) 2>/dev/null; then
    echo "Lifelog is already running (PID: $(cat ~/.lifelog/daemon.pid))"
    exit 0
fi
```

3. デーモン起動
```bash
nohup ~/.claude/skills/lifelog/scripts/lifelog-daemon.sh > ~/.lifelog/daemon.log 2>&1 &
echo "Lifelog started (PID: $!)"
```

## 成功時の応答
「Lifelogを開始しました。5分間隔でキャプチャします。」

## エラー時の応答
ffmpegが見つからない場合:
「ffmpegがインストールされていません。`brew install ffmpeg` でインストールしてください。」
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/start.md
git commit -m "feat(lifelog): add start command skill"
```

---

## Task 6: stop コマンド

**Files:**
- Create: `~/.claude/skills/lifelog/stop.md`

**Step 1: stopスキルを作成**

```markdown
---
name: stop
description: Lifelogの記録を停止
---

# /lifelog stop

## 実行手順

1. PIDファイル確認
```bash
PID_FILE=~/.lifelog/daemon.pid
if [ ! -f "$PID_FILE" ]; then
    echo "Lifelog is not running"
    exit 0
fi
```

2. デーモン停止
```bash
PID=$(cat "$PID_FILE")
if kill -0 "$PID" 2>/dev/null; then
    kill "$PID"
    rm -f "$PID_FILE"
    echo "Lifelog stopped (PID: $PID)"
else
    rm -f "$PID_FILE"
    echo "Lifelog was not running (stale PID file removed)"
fi
```

## 成功時の応答
「Lifelogを停止しました。」
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/stop.md
git commit -m "feat(lifelog): add stop command skill"
```

---

## Task 7: status コマンド

**Files:**
- Create: `~/.claude/skills/lifelog/status.md`

**Step 1: statusスキルを作成**

```markdown
---
name: status
description: Lifelogの状態を確認
---

# /lifelog status

## 実行手順

1. デーモン状態確認
```bash
PID_FILE=~/.lifelog/daemon.pid
if [ -f "$PID_FILE" ] && kill -0 $(cat "$PID_FILE") 2>/dev/null; then
    echo "Status: Running (PID: $(cat "$PID_FILE"))"
else
    echo "Status: Stopped"
fi
```

2. 今日の統計
```bash
TODAY=$(date +%Y-%m-%d)
LOG_FILE=~/.lifelog/logs/$TODAY.jsonl
if [ -f "$LOG_FILE" ]; then
    TOTAL=$(wc -l < "$LOG_FILE" | tr -d ' ')
    ERRORS=$(grep -c '"error"' "$LOG_FILE" 2>/dev/null || echo 0)
    echo "Today: $TOTAL captures ($ERRORS errors)"
else
    echo "Today: No captures yet"
fi
```

3. 設定表示
```bash
if [ -f ~/.lifelog/config.json ]; then
    echo "Config:"
    cat ~/.lifelog/config.json
fi
```

## 応答フォーマット
```
Lifelog Status
--------------
Status: Running/Stopped
Today: N captures (M errors)
Interval: 5 minutes
Tier: free/pro
```
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/status.md
git commit -m "feat(lifelog): add status command skill"
```

---

## Task 8: export コマンド

**Files:**
- Create: `~/.claude/skills/lifelog/export.md`

**Step 1: exportスキルを作成**

```markdown
---
name: export
description: ログをCSV形式でエクスポート
---

# /lifelog export [date]

## 引数
- `date`: エクスポートする日付（省略時は今日）。形式: YYYY-MM-DD

## 実行手順

1. 日付決定
```bash
DATE=${1:-$(date +%Y-%m-%d)}
LOG_FILE=~/.lifelog/logs/$DATE.jsonl
ANALYSIS_FILE=~/.lifelog/analysis/$DATE.jsonl
OUTPUT_FILE=~/.lifelog/export-$DATE.csv
```

2. ログ存在確認
```bash
if [ ! -f "$LOG_FILE" ]; then
    echo "No log file for $DATE"
    exit 1
fi
```

3. CSVヘッダー出力
```bash
echo "timestamp,image,presence,fatigue,notes" > "$OUTPUT_FILE"
```

4. データ変換（jqを使用）
```bash
if [ -f "$ANALYSIS_FILE" ]; then
    # 分析結果がある場合はマージ
    jq -rs '
      [., input] | transpose | .[] |
      [.[0].ts, .[0].image, (.[1].presence // ""), (.[1].fatigue // ""), (.[1].notes // "")] |
      @csv
    ' "$LOG_FILE" "$ANALYSIS_FILE" >> "$OUTPUT_FILE"
else
    # 分析結果がない場合
    jq -r '[.ts, .image, "", "", ""] | @csv' "$LOG_FILE" >> "$OUTPUT_FILE"
fi
```

5. 結果報告
```bash
echo "Exported to: $OUTPUT_FILE"
wc -l < "$OUTPUT_FILE" | xargs -I{} echo "Total rows: {}"
```

## 応答フォーマット
「$DATE のログを $OUTPUT_FILE にエクスポートしました（N件）」
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/export.md
git commit -m "feat(lifelog): add export command skill"
```

---

## Task 9: analyze コマンド（Pro Tier）

**Files:**
- Create: `~/.claude/skills/lifelog/analyze.md`

**Step 1: analyzeスキルを作成**

```markdown
---
name: analyze
description: AI分析を実行（Pro Tier）
---

# /lifelog analyze [date] [--force]

## 引数
- `date`: 分析する日付（省略時は今日）。形式: YYYY-MM-DD
- `--force`: 既存の分析結果を上書き

## 前提条件
- Pro Tier が有効であること（config.json の tier が "pro"）

## 実行手順

### 1. Tier確認
```bash
TIER=$(jq -r '.tier // "free"' ~/.lifelog/config.json)
if [ "$TIER" != "pro" ]; then
    echo "Error: analyze requires Pro tier"
    echo "Set tier to 'pro' in ~/.lifelog/config.json"
    exit 1
fi
```

### 2. ファイルパス決定
```bash
DATE=${1:-$(date +%Y-%m-%d)}
LOG_FILE=~/.lifelog/logs/$DATE.jsonl
ANALYSIS_FILE=~/.lifelog/analysis/$DATE.jsonl
mkdir -p ~/.lifelog/analysis
```

### 3. 未分析エントリを抽出
既に analysis に存在するタイムスタンプをスキップ（--forceでない場合）

### 4. 各画像をClaude Codeで分析

**分析プロンプト（固定）:**
```
以下の画像を分析し、JSON形式で回答してください。
主観的な解釈を避け、観察可能な事実のみを記録してください。

## 判定基準
- presence:
  - "seated": 人物が椅子に座っている
  - "partial": 人物が一部だけ見える（立ち上がりかけ等）
  - "away": 人物が映っていない

- fatigue (0.0-1.0):
  - 0.0-0.3: 目が開いている、姿勢が良い
  - 0.4-0.6: やや前傾、目が細い
  - 0.7-1.0: 明らかに疲労の兆候（頭を支える、目を閉じている等）

## 出力形式（厳守）
{"presence":"seated","fatigue":0.3,"notes":"正面を向いて作業中"}
```

### 5. 処理フロー
1. LOG_FILE から各エントリを読む
2. 画像パスを取得（~/.lifelog/ + image フィールド）
3. Read tool で画像を読み込み
4. 上記プロンプトで分析
5. 結果を ANALYSIS_FILE に追記

### 6. 結果報告
```
分析完了: N件
スキップ: M件（分析済み）
```

## 冪等性
- 同じタイムスタンプは再分析しない（--force指定時を除く）
- 結果は ANALYSIS_FILE に追記

## 中立性
- 固定プロンプトを使用
- 構造化JSON出力のみ
```

**Step 2: コミット**

```bash
git add ~/.claude/skills/lifelog/analyze.md
git commit -m "feat(lifelog): add analyze command skill for Pro tier"
```

---

## Task 10: 統合テスト

**Files:**
- None (manual testing)

**Step 1: セットアップ実行**

Run: `~/.claude/skills/lifelog/scripts/setup.sh`
Expected: ディレクトリ作成成功

**Step 2: start テスト**

Invoke: `/lifelog start`
Expected: デーモン起動、PIDファイル作成

**Step 3: status テスト**

Invoke: `/lifelog status`
Expected: Running状態が表示

**Step 4: 数分待機後、キャプチャ確認**

Run: `ls ~/.lifelog/captures/$(date +%Y/%m/%d)/`
Expected: jpg ファイルが存在

**Step 5: stop テスト**

Invoke: `/lifelog stop`
Expected: デーモン停止

**Step 6: export テスト**

Invoke: `/lifelog export`
Expected: CSVファイル生成

**Step 7: コミット（全体）**

```bash
git add -A
git commit -m "feat(lifelog): complete MVP implementation"
```

---

## 実装完了チェックリスト

- [ ] Task 1: setup.sh
- [ ] Task 2: capture.sh
- [ ] Task 3: lifelog-daemon.sh
- [ ] Task 4: lifelog.md（メインスキル）
- [ ] Task 5: start.md
- [ ] Task 6: stop.md
- [ ] Task 7: status.md
- [ ] Task 8: export.md
- [ ] Task 9: analyze.md
- [ ] Task 10: 統合テスト
