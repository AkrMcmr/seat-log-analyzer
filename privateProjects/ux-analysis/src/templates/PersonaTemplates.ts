import { PersonaConfig } from '../types';

export class PersonaTemplates {
  static getDefaultTemplates(): PersonaConfig[] {
    return [
      {
        id: 'tech-savvy-user',
        name: 'テック・サビー太郎',
        description: '技術に詳しく、新しいツールやサービスを積極的に試すユーザー。効率性を重視し、ショートカットや高度な機能を好む。',
        cognitiveTraits: {
          attentionSpan: 'long',
          processingSpeed: 'fast',
          riskTolerance: 'high',
          techSavviness: 'high',
          patternRecognition: 'excellent'
        },
        behaviorPatterns: {
          clickPattern: 'methodical',
          scrollBehavior: 'scan',
          errorResponse: 'retry',
          navigationStyle: 'exploratory'
        },
        flavorInfo: {
          avatar: '🤓',
          catchPhrase: 'これ面白そう！',
          quirks: [
            'ショートカットキーを多用する',
            '新機能を見つけるとすぐ試す',
            'ソースコードを見たがる',
            'Beta版を好む'
          ],
          preferences: [
            '効率的なUI',
            '高度な機能',
            'カスタマイズ性',
            'API連携'
          ]
        }
      },

      {
        id: 'cautious-beginner',
        name: 'はじめて花子',
        description: 'インターネットを使い始めて間もない慎重なユーザー。エラーを恐れ、一つずつ確認しながら進む。シンプルで分かりやすいUIを求める。',
        cognitiveTraits: {
          attentionSpan: 'short',
          processingSpeed: 'slow',
          riskTolerance: 'low',
          techSavviness: 'low',
          patternRecognition: 'poor'
        },
        behaviorPatterns: {
          clickPattern: 'careful',
          scrollBehavior: 'thorough',
          errorResponse: 'abandon',
          navigationStyle: 'linear'
        },
        flavorInfo: {
          avatar: '😰',
          catchPhrase: 'これで大丈夫かな...',
          quirks: [
            'エラーメッセージを恐れる',
            '元の画面に戻りたがる',
            '説明をじっくり読む',
            '同じ操作を何度も確認する'
          ],
          preferences: [
            'シンプルなUI',
            '明確な指示',
            'ヘルプ機能',
            '元に戻すボタン'
          ]
        }
      },

      {
        id: 'busy-professional',
        name: 'いそがし次郎',
        description: '時間に追われるビジネスパーソン。効率性を最重視し、素早く目的を達成したい。無駄な手順や装飾を嫌う。',
        cognitiveTraits: {
          attentionSpan: 'short',
          processingSpeed: 'fast',
          riskTolerance: 'medium',
          techSavviness: 'medium',
          patternRecognition: 'average'
        },
        behaviorPatterns: {
          clickPattern: 'impulsive',
          scrollBehavior: 'scan',
          errorResponse: 'retry',
          navigationStyle: 'goal_oriented'
        },
        flavorInfo: {
          avatar: '⏰',
          catchPhrase: '早く済ませたい！',
          quirks: [
            'ローディング時間にイライラする',
            '余計な情報を飛ばす',
            'ワンクリックでできることを求める',
            'モバイルで操作することが多い'
          ],
          preferences: [
            '最短手順',
            '自動入力',
            'ワンクリック機能',
            'スピード重視'
          ]
        }
      },

      {
        id: 'senior-traditional',
        name: 'でんとう三郎',
        description: '伝統的な方法を好むシニアユーザー。変化を嫌い、慣れ親しんだインターフェースを求める。丁寧な説明を重視。',
        cognitiveTraits: {
          attentionSpan: 'medium',
          processingSpeed: 'slow',
          riskTolerance: 'low',
          techSavviness: 'low',
          patternRecognition: 'poor'
        },
        behaviorPatterns: {
          clickPattern: 'careful',
          scrollBehavior: 'thorough',
          errorResponse: 'seek_help',
          navigationStyle: 'linear'
        },
        flavorInfo: {
          avatar: '👴',
          catchPhrase: '昔のやり方が一番じゃ',
          quirks: [
            '新しい機能に戸惑う',
            'マニュアルを求める',
            '電話サポートを好む',
            'プリントアウトしたがる'
          ],
          preferences: [
            '従来型のUI',
            '詳細な説明',
            '電話サポート',
            '大きな文字'
          ]
        }
      },

      {
        id: 'mobile-native',
        name: 'もばいる美咲',
        description: 'スマートフォンネイティブな若いユーザー。タッチ操作が得意で、直感的なUIを期待。SNS的な操作感を好む。',
        cognitiveTraits: {
          attentionSpan: 'short',
          processingSpeed: 'fast',
          riskTolerance: 'high',
          techSavviness: 'high',
          patternRecognition: 'excellent'
        },
        behaviorPatterns: {
          clickPattern: 'impulsive',
          scrollBehavior: 'scan',
          errorResponse: 'retry',
          navigationStyle: 'exploratory'
        },
        flavorInfo: {
          avatar: '📱',
          catchPhrase: 'スワイプスワイプ♪',
          quirks: [
            'スワイプジェスチャーを試す',
            'アイコンから機能を推測する',
            '長押しを多用する',
            '通知を期待する'
          ],
          preferences: [
            'タッチ操作',
            '直感的UI',
            'アニメーション',
            'プッシュ通知'
          ]
        }
      },

      {
        id: 'accessibility-user',
        name: 'あくせす一郎',
        description: 'アクセシビリティ機能を必要とするユーザー。スクリーンリーダーやキーボード操作を使用。明確な構造と代替テキストを重視。',
        cognitiveTraits: {
          attentionSpan: 'long',
          processingSpeed: 'moderate',
          riskTolerance: 'medium',
          techSavviness: 'medium',
          patternRecognition: 'excellent'
        },
        behaviorPatterns: {
          clickPattern: 'methodical',
          scrollBehavior: 'thorough',
          errorResponse: 'seek_help',
          navigationStyle: 'linear'
        },
        flavorInfo: {
          avatar: '♿',
          catchPhrase: 'みんなが使えるWeb',
          quirks: [
            'キーボードナビゲーションを使用',
            'alt属性を重視する',
            '見出し構造に依存する',
            'フォーカス順序を確認する'
          ],
          preferences: [
            'キーボード操作',
            '明確な見出し',
            '代替テキスト',
            'スクリーンリーダー対応'
          ]
        }
      },

      {
        id: 'creative-explorer',
        name: 'くりえいと恵子',
        description: 'クリエイティブな発想を持つ探索型ユーザー。美しいデザインを好み、新しい体験を求める。直感的な操作を重視。',
        cognitiveTraits: {
          attentionSpan: 'medium',
          processingSpeed: 'moderate',
          riskTolerance: 'high',
          techSavviness: 'medium',
          patternRecognition: 'excellent'
        },
        behaviorPatterns: {
          clickPattern: 'impulsive',
          scrollBehavior: 'scan',
          errorResponse: 'retry',
          navigationStyle: 'exploratory'
        },
        flavorInfo: {
          avatar: '🎨',
          catchPhrase: 'わくわくする！',
          quirks: [
            'ビジュアルを重視する',
            '隠れた機能を探す',
            'アニメーションを楽しむ',
            'ユニークな操作を試す'
          ],
          preferences: [
            '美しいデザイン',
            'インタラクティブ要素',
            'アニメーション',
            'サプライズ要素'
          ]
        }
      }
    ];
  }

  static getTemplate(templateId: string): PersonaConfig | null {
    const templates = this.getDefaultTemplates();
    return templates.find(template => template.id === templateId) || null;
  }

  static getTemplatesByCategory(category: 'techSavviness' | 'riskTolerance' | 'processingSpeed', value: string): PersonaConfig[] {
    const templates = this.getDefaultTemplates();
    return templates.filter(template => template.cognitiveTraits[category] === value);
  }

  static createCustomTemplate(baseTemplateId: string, customizations: Partial<PersonaConfig>): PersonaConfig | null {
    const baseTemplate = this.getTemplate(baseTemplateId);
    if (!baseTemplate) return null;

    return {
      ...baseTemplate,
      ...customizations,
      id: customizations.id || `custom-${Date.now()}`,
      name: customizations.name || `${baseTemplate.name} (カスタム)`,
      description: customizations.description || `${baseTemplate.description} (カスタマイズ版)`
    };
  }
}