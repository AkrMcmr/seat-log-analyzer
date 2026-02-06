# Lifelog Skill 設計書

作成日: 2026-02-06

## 概要

作業中の自分をWebカメラで5分間隔でキャプチャし、ライフログとして記録するClaude Codeスキル。

### 目的
- 在席状況の記録
- 疲労度の追跡（Pro Tier）
- 後から振り返り可能なライフログの構築

## ティア構成

### Free Tier（無料）
- 5分間隔のWebカメラキャプチャ
- 画像 + タイムスタンプの保存
- 基本統計（CSVエクスポート）
- ローカルのみ、API通信なし

### Pro Tier（有料 / AI分析）
- 全てのFree機能
- AI在席判定（seated/away/partial）
- AI疲労度分析（0.0-1.0スケール）
- Claude Codeセッション内で分析実行（追加APIキー不要）

## アーキテクチャ

```
┌─────────────────────────────────────────────────────┐
│  Claude Code Session                                │
│  ┌───────────────────────────────────────────────┐  │
│  │  lifelog skill                                │  │
│  │  - /lifelog start  → バックグラウンド開始    │  │
│  │  - /lifelog stop   → 停止                    │  │
│  │  - /lifelog status → 状態確認                │  │
│  │  - /lifelog analyze → AI分析（Pro）          │  │
│  │  - /lifelog export → CSVエクスポート         │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│  バックグラウンドプロセス (lifelog-daemon.sh)       │
│  - nohup + & でバックグラウンド実行                 │
│  - 5分sleepのループでキャプチャ継続                 │
│  - PIDを ~/.lifelog/daemon.pid に記録               │
└─────────────────────────────────────────────────────┘
```

## データ構造

### 保存場所
`~/.lifelog/`

### ディレクトリ構成
```
~/.lifelog/
├── config.json              # 設定ファイル
├── daemon.pid               # デーモンのPID
├── captures/
│   └── 2026/
│       └── 02/
│           └── 06/
│               ├── 09-00-00.jpg
│               ├── 09-05-00.jpg
│               └── ...
├── logs/
│   └── 2026-02-06.jsonl     # 1日1ファイル（JSONL形式）
└── analysis/                 # Pro Tier のみ
    └── 2026-02-06.jsonl
```

### ログ形式

**Free Tier** - `logs/2026-02-06.jsonl`:
```json
{"ts": "2026-02-06T09:00:00", "image": "captures/2026/02/06/09-00-00.jpg"}
{"ts": "2026-02-06T09:05:00", "image": "captures/2026/02/06/09-05-00.jpg"}
```

**Pro Tier** - `analysis/2026-02-06.jsonl`:
```json
{"ts": "2026-02-06T09:00:00", "presence": "seated", "fatigue": 0.2, "notes": "集中している様子"}
{"ts": "2026-02-06T09:05:00", "presence": "away", "fatigue": null, "notes": "離席中"}
```

### 設定ファイル（config.json）
```json
{
  "autoStart": true,
  "intervalMinutes": 5,
  "tier": "free"
}
```

## コマンド体系

| コマンド | 説明 | Tier |
|----------|------|------|
| `/lifelog start` | 記録開始（バックグラウンド） | Free |
| `/lifelog stop` | 記録停止 | Free |
| `/lifelog status` | 現在の状態確認 | Free |
| `/lifelog analyze` | 今日のログをAI分析 | Pro |
| `/lifelog analyze 2026-02-05` | 特定日を分析 | Pro |
| `/lifelog analyze --force` | 再分析（既存結果を上書き） | Pro |
| `/lifelog export` | CSVエクスポート | Free |

## キャプチャ処理

### ツール優先順位
1. **ffmpeg**（クロスプラットフォーム）
2. **imagesnap**（macOSフォールバック）

### プラットフォーム別コマンド
```bash
# macOS
ffmpeg -f avfoundation -i "0" -frames:v 1 -y output.jpg

# Linux
ffmpeg -f v4l2 -i /dev/video0 -frames:v 1 -y output.jpg

# Windows
ffmpeg -f dshow -i video="Camera" -frames:v 1 -y output.jpg

# macOS fallback
imagesnap -q output.jpg
```

### デーモンスクリプト（lifelog-daemon.sh）
```bash
#!/bin/bash
LIFELOG_DIR="$HOME/.lifelog"
INTERVAL=300  # 5分 = 300秒

capture() {
    DATE_DIR="$LIFELOG_DIR/captures/$(date +%Y/%m/%d)"
    mkdir -p "$DATE_DIR"
    FILENAME="$(date +%H-%M-%S).jpg"

    if command -v ffmpeg &> /dev/null; then
        ffmpeg -f avfoundation -i "0" -frames:v 1 -y "$DATE_DIR/$FILENAME" 2>/dev/null
    elif command -v imagesnap &> /dev/null; then
        imagesnap -q "$DATE_DIR/$FILENAME"
    else
        echo "Error: ffmpeg or imagesnap required" >&2
        exit 1
    fi

    echo "{\"ts\":\"$(date -Iseconds)\",\"image\":\"$DATE_DIR/$FILENAME\"}" \
        >> "$LIFELOG_DIR/logs/$(date +%Y-%m-%d).jsonl"
}

while true; do
    capture
    sleep $INTERVAL
done
```

## AI分析（Pro Tier）

### 中立性・冪等性の担保
- **中立性**: 固定プロンプトテンプレート使用、構造化JSON出力
- **冪等性**: 分析済みエントリはスキップ、`--force`で明示的に再分析

### 分析プロンプト（固定）
```markdown
## 指示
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

### 実行フロー
1. 未分析の画像を検出（logs/ にあって analysis/ にない）
2. 各画像をClaude Code（Read tool）で読み込み
3. 固定プロンプトで分析、JSON出力を analysis/ に保存
4. 結果サマリーを報告

## スキルファイル構成

```
~/.claude/skills/lifelog/
├── lifelog.md              # メインスキル定義
├── start.md                # /lifelog start
├── stop.md                 # /lifelog stop
├── status.md               # /lifelog status
├── analyze.md              # /lifelog analyze
├── export.md               # /lifelog export
└── scripts/
    ├── lifelog-daemon.sh   # バックグラウンドデーモン
    ├── setup.sh            # 初回セットアップ
    └── capture.sh          # 単発キャプチャ用
```

## 自動開始設定（hooks連携）

```json
// ~/.claude/settings.json
{
  "hooks": {
    "sessionStart": ["lifelog start"]
  }
}
```

## 実装スコープ

### MVP
| 機能 | Free | Pro |
|------|------|-----|
| 5分間隔キャプチャ | ✅ | ✅ |
| 画像 + タイムスタンプ保存 | ✅ | ✅ |
| start/stop/status | ✅ | ✅ |
| CSVエクスポート | ✅ | ✅ |
| AI在席判定 | - | ✅ |
| AI疲労度分析 | - | ✅ |
| タイムラプスビュー | - | - |

### MVP外（将来拡張）
- HTMLタイムラプスビュー
- 週次レポート自動生成
- Slack/Discord通知連携
- ローカルLLM対応

## 技術的制約

- カメラアクセス権限が必要（初回はOS許可ダイアログ）
- ffmpegまたはimagesnap必須
- macOS/Linuxを主対象（Windowsは要追加検証）

## セキュリティ考慮

- 画像はローカル保存のみ、外部送信なし
- `~/.lifelog` はユーザーのみアクセス可能（chmod 700）
- 分析はClaude Codeセッション内で完結
