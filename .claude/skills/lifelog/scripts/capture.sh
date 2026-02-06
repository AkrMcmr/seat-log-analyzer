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
