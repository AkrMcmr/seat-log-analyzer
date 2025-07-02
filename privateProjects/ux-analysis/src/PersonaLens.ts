import { AutomationEngine } from './core/AutomationEngine';
import { PersonaManager } from './core/PersonaManager';
import { PersonaTemplates } from './templates/PersonaTemplates';
import { PersonaConfig, SessionData, AnalysisReport } from './types';

export class PersonaLens {
  private personaManager: PersonaManager;
  private currentEngine: AutomationEngine | null = null;

  constructor() {
    this.personaManager = new PersonaManager();
    this.initializeDefaultPersonas();
  }

  // ペルソナ関連メソッド
  createPersona(persona: PersonaConfig): void {
    const errors = this.personaManager.validatePersona(persona);
    if (errors.length > 0) {
      throw new Error(`ペルソナの作成に失敗しました: ${errors.join(', ')}`);
    }
    this.personaManager.createPersona(persona);
  }

  getPersona(id: string): PersonaConfig | null {
    return this.personaManager.getPersona(id);
  }

  getAllPersonas(): PersonaConfig[] {
    return this.personaManager.getAllPersonas();
  }

  createPersonaFromTemplate(templateId: string, customizations?: Partial<PersonaConfig>): PersonaConfig {
    const persona = this.personaManager.createFromTemplate(templateId, customizations);
    if (!persona) {
      throw new Error(`テンプレート '${templateId}' が見つかりません`);
    }
    return persona;
  }

  // セッション実行メソッド
  async startSession(personaId: string, targetUrl: string, browserType: 'chromium' | 'firefox' | 'webkit' = 'chromium'): Promise<void> {
    const persona = this.getPersona(personaId);
    if (!persona) {
      throw new Error(`ペルソナ '${personaId}' が見つかりません`);
    }

    this.currentEngine = new AutomationEngine(persona);
    await this.currentEngine.initialize(browserType);
    await this.currentEngine.navigate(targetUrl);
  }

  async endSession(): Promise<SessionData | null> {
    if (!this.currentEngine) {
      console.warn('アクティブなセッションがありません');
      return null;
    }

    const sessionData = await this.currentEngine.close();
    this.currentEngine = null;
    return sessionData;
  }

  // 自動操作メソッド
  async click(selector: string): Promise<void> {
    this.ensureActiveSession();
    await this.currentEngine!.click(selector);
  }

  async type(selector: string, text: string): Promise<void> {
    this.ensureActiveSession();
    await this.currentEngine!.type(selector, text);
  }

  async scroll(direction: 'up' | 'down' | 'top' | 'bottom', amount?: number): Promise<void> {
    this.ensureActiveSession();
    await this.currentEngine!.scroll(direction, amount);
  }

  async wait(ms: number): Promise<void> {
    this.ensureActiveSession();
    await this.currentEngine!.wait(ms);
  }

  async takeScreenshot(name?: string): Promise<string> {
    this.ensureActiveSession();
    return await this.currentEngine!.takeScreenshot(name);
  }

  // シナリオ実行メソッド
  async executeScenario(personaId: string, scenario: TestScenario): Promise<SessionData> {
    console.log(`🎭 シナリオ実行開始: ${scenario.name}`);
    
    await this.startSession(personaId, scenario.startUrl, scenario.browserType);
    
    try {
      for (const step of scenario.steps) {
        console.log(`📝 ステップ: ${step.description}`);
        await this.executeStep(step);
        
        if (step.waitAfter) {
          await this.wait(step.waitAfter);
        }
      }
      
      console.log('✅ シナリオ実行完了');
      return await this.endSession() as SessionData;
      
    } catch (error) {
      console.error('❌ シナリオ実行中にエラーが発生:', error);
      const sessionData = await this.endSession();
      throw error;
    }
  }

  // 分析・レポート生成メソッド
  generateAnalysisReport(sessionData: SessionData): AnalysisReport {
    const persona = this.getPersona(sessionData.personaId);
    if (!persona) {
      throw new Error(`ペルソナ '${sessionData.personaId}' が見つかりません`);
    }

    return {
      sessionId: sessionData.sessionId,
      persona,
      qualitativeInsights: this.generateQualitativeInsights(sessionData),
      quantitativeMetrics: this.calculateQuantitativeMetrics(sessionData),
      recommendations: this.generateRecommendations(sessionData, persona),
      generatedAt: Date.now()
    };
  }

  // ユーティリティメソッド
  listAvailableTemplates(): PersonaConfig[] {
    return PersonaTemplates.getDefaultTemplates();
  }

  searchPersonas(query: string): PersonaConfig[] {
    return this.personaManager.searchPersonas(query);
  }

  private initializeDefaultPersonas(): void {
    const templates = PersonaTemplates.getDefaultTemplates();
    templates.forEach(template => {
      if (!this.personaManager.getPersona(template.id)) {
        this.personaManager.createPersona(template);
      }
    });
    console.log(`📝 ${templates.length}個のデフォルトペルソナを読み込みました`);
  }

  private ensureActiveSession(): void {
    if (!this.currentEngine) {
      throw new Error('アクティブなセッションがありません。startSession()を最初に呼び出してください。');
    }
  }

  private async executeStep(step: ScenarioStep): Promise<void> {
    switch (step.action) {
      case 'click':
        await this.click(step.selector!);
        break;
      case 'type':
        await this.type(step.selector!, step.value!);
        break;
      case 'scroll':
        await this.scroll(step.direction || 'down', step.amount);
        break;
      case 'wait':
        await this.wait(step.duration || 1000);
        break;
      case 'screenshot':
        await this.takeScreenshot(step.filename);
        break;
      default:
        throw new Error(`未知のアクション: ${step.action}`);
    }
  }

  private generateQualitativeInsights(sessionData: SessionData): any[] {
    const insights = [];
    const errorActions = sessionData.actions.filter(action => !action.success);
    const totalActions = sessionData.actions.length;

    if (errorActions.length > 2) {
      insights.push({
        category: 'usability',
        insight: 'ユーザーが複数のエラーに遭遇しており、使いやすさに課題があります',
        severity: 'high',
        evidence: errorActions.map(action => action.error).filter(Boolean)
      });
    }

    if (totalActions > 20) {
      insights.push({
        category: 'navigation',
        insight: '目的の達成に多数のアクションが必要で、ナビゲーションが非効率的です',
        severity: 'medium',
        evidence: [`合計${totalActions}回のアクション`]
      });
    }

    return insights;
  }

  private calculateQuantitativeMetrics(sessionData: SessionData): any {
    const actions = sessionData.actions;
    const totalDuration = (sessionData.endTime || Date.now()) - sessionData.startTime;
    
    return {
      totalDuration,
      actionCount: actions.length,
      errorCount: actions.filter(a => !a.success).length,
      scrollDistance: actions.filter(a => a.action === 'scroll').length * 300,
      clicksPerPage: actions.filter(a => a.action === 'click').length,
      averageActionDelay: actions.length > 0 ? actions.reduce((sum, a) => sum + a.duration, 0) / actions.length : 0
    };
  }

  private generateRecommendations(sessionData: SessionData, persona: PersonaConfig): any[] {
    const recommendations = [];
    const errorCount = sessionData.actions.filter(a => !a.success).length;

    if (errorCount > 0) {
      recommendations.push({
        priority: 'high',
        category: 'エラー処理',
        description: 'エラーメッセージの改善とユーザーガイダンスの強化',
        expectedImpact: 'ユーザーの離脱率を20-30%削減'
      });
    }

    if (persona.cognitiveTraits.techSavviness === 'low' && sessionData.actions.length > 15) {
      recommendations.push({
        priority: 'medium',
        category: 'UI簡素化',
        description: '初心者向けのシンプルなインターフェース設計',
        expectedImpact: '操作効率を40%向上'
      });
    }

    return recommendations;
  }
}

// サポート型定義
export interface TestScenario {
  name: string;
  description: string;
  startUrl: string;
  browserType?: 'chromium' | 'firefox' | 'webkit';
  steps: ScenarioStep[];
}

export interface ScenarioStep {
  description: string;
  action: 'click' | 'type' | 'scroll' | 'wait' | 'screenshot';
  selector?: string;
  value?: string;
  direction?: 'up' | 'down' | 'top' | 'bottom';
  amount?: number;
  duration?: number;
  filename?: string;
  waitAfter?: number;
}