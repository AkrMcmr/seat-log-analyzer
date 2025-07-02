import { PersonaConfig } from '../types';

export class PersonaThinking {
  private persona: PersonaConfig;
  private thoughtPatterns: Map<string, string[]>;

  constructor(persona: PersonaConfig) {
    this.persona = persona;
    this.thoughtPatterns = this.initializeThoughtPatterns();
  }

  async generateThought(action: string, context: any): Promise<string> {
    const baseThoughts = this.thoughtPatterns.get(action) || ['実行中...'];
    const selectedThought = this.selectThoughtByPersonality(baseThoughts);
    
    return this.personalizeThought(selectedThought, context);
  }

  private initializeThoughtPatterns(): Map<string, string[]> {
    return new Map([
      ['navigate', [
        'このサイトに移動してみよう',
        'ページを開いてみます',
        'どんなサイトか確認してみよう',
        'リンクをクリックして進もう'
      ]],
      ['click', [
        'このボタンをクリックしてみよう',
        'ここを押してみます',
        'この要素が気になる',
        'ここをクリックすると何が起こるかな'
      ]],
      ['type', [
        'テキストを入力してみよう',
        '情報を入力します',
        'フォームに記入してみよう',
        'ここに文字を入れてみます'
      ]],
      ['scroll', [
        'ページをスクロールしてみよう',
        '下の方も見てみます',
        'もっと内容を確認したい',
        'ページの続きを見てみよう'
      ]],
      ['wait', [
        'ちょっと待ってみよう',
        '少し考える時間が必要',
        'ページの読み込みを待とう',
        '一息ついてから続けよう'
      ]],
      ['screenshot', [
        'このページを記録しておこう',
        'スクリーンショットを撮っておきます',
        '現在の状態を保存しよう',
        '画面をキャプチャしてみます'
      ]]
    ]);
  }

  private selectThoughtByPersonality(thoughts: string[]): string {
    const riskTolerance = this.persona.cognitiveTraits.riskTolerance;
    const processingSpeed = this.persona.cognitiveTraits.processingSpeed;
    
    if (riskTolerance === 'low' && processingSpeed === 'slow') {
      // 慎重な思考パターン
      return thoughts[Math.floor(Math.random() * Math.min(2, thoughts.length))];
    } else if (riskTolerance === 'high' && processingSpeed === 'fast') {
      // 積極的な思考パターン
      return thoughts[Math.floor(Math.random() * thoughts.length)];
    }
    
    return thoughts[Math.floor(Math.random() * thoughts.length)];
  }

  private personalizeThought(thought: string, context: any): string {
    // ペルソナの特徴を反映
    let personalizedThought = thought;
    
    // 口癖を追加
    if (this.persona.flavorInfo.catchPhrase && Math.random() < 0.3) {
      personalizedThought = `${thought}...${this.persona.flavorInfo.catchPhrase}`;
    }
    
    // 技術レベルに応じた表現
    if (this.persona.cognitiveTraits.techSavviness === 'low') {
      personalizedThought = personalizedThought.replace('要素', 'ボタン');
      personalizedThought = personalizedThought.replace('クリック', 'クリック');
    } else if (this.persona.cognitiveTraits.techSavviness === 'high') {
      if (context.selector) {
        personalizedThought += ` (${context.selector})`;
      }
    }
    
    // 行動パターンに応じた表現
    if (this.persona.behaviorPatterns.clickPattern === 'careful') {
      personalizedThought = personalizedThought.replace('してみよう', 'を慎重に確認してからやってみよう');
    } else if (this.persona.behaviorPatterns.clickPattern === 'impulsive') {
      personalizedThought = personalizedThought.replace('してみよう', 'しちゃおう！');
    }
    
    return personalizedThought;
  }

  generateErrorThought(error: string): string {
    const errorResponse = this.persona.behaviorPatterns.errorResponse;
    
    switch (errorResponse) {
      case 'retry':
        return 'うまくいかなかったけど、もう一度試してみよう';
      case 'abandon':
        return 'これは難しすぎるかも...諦めようかな';
      case 'seek_help':
        return 'エラーが出た...どうすればいいんだろう？';
      default:
        return '何か問題が起きたようだ';
    }
  }

  generateInsight(actionHistory: any[]): string[] {
    const insights: string[] = [];
    
    // 行動パターンから洞察を生成
    const clickCount = actionHistory.filter(a => a.action === 'click').length;
    const errorCount = actionHistory.filter(a => !a.success).length;
    
    if (errorCount > 2) {
      insights.push('このページは少し使いにくいかもしれません');
    }
    
    if (clickCount > 10) {
      insights.push('目的の機能を見つけるのに時間がかかりました');
    }
    
    return insights;
  }
}