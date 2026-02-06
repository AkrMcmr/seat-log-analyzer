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
