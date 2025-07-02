import { Browser, BrowserContext, Page, chromium, firefox, webkit } from 'playwright';
import { PersonaConfig, ActionLog, ActionType, SessionData } from '../types';
import { PersonaThinking } from './PersonaThinking';
import { ActionLogger } from './ActionLogger';

export class AutomationEngine {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private persona: PersonaConfig;
  private thinking: PersonaThinking;
  private logger: ActionLogger;
  private sessionData: SessionData;

  constructor(persona: PersonaConfig) {
    this.persona = persona;
    this.thinking = new PersonaThinking(persona);
    this.logger = new ActionLogger();
    this.sessionData = {
      sessionId: this.generateSessionId(),
      personaId: persona.id,
      targetUrl: '',
      startTime: Date.now(),
      actions: [],
      finalState: 'completed',
      insights: []
    };
  }

  async initialize(browserType: 'chromium' | 'firefox' | 'webkit' = 'chromium'): Promise<void> {
    const browsers = { chromium, firefox, webkit };
    
    this.browser = await browsers[browserType].launch({
      headless: false,
      slowMo: this.getSlowMoDelay()
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: this.getUserAgent()
    });

    this.page = await this.context.newPage();
    
    // Set up error handling
    this.page.on('pageerror', (error) => {
      this.logAction('evaluate', '', '', `Page error: ${error.message}`, 0, false, error.message);
    });
  }

  async navigate(url: string): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');
    
    this.sessionData.targetUrl = url;
    const startTime = Date.now();
    
    const thinking = await this.thinking.generateThought('navigate', { url });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    try {
      await this.page.goto(url, { waitUntil: 'networkidle' });
      const duration = Date.now() - startTime;
      this.logAction('navigate', '', url, thinking, duration, true);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logAction('navigate', '', url, thinking, duration, false, error.message);
      throw error;
    }
  }

  async click(selector: string, options?: { force?: boolean }): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');
    
    const startTime = Date.now();
    const thinking = await this.thinking.generateThought('click', { selector });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    try {
      await this.page.click(selector, {
        force: options?.force,
        delay: this.getActionDelay()
      });
      const duration = Date.now() - startTime;
      this.logAction('click', selector, '', thinking, duration, true);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logAction('click', selector, '', thinking, duration, false, error.message);
      
      if (this.persona.behaviorPatterns.errorResponse === 'retry') {
        console.log(`🔄 ${this.persona.name}: リトライします...`);
        await this.wait(1000);
        return this.click(selector, { force: true });
      } else if (this.persona.behaviorPatterns.errorResponse === 'abandon') {
        this.sessionData.finalState = 'abandoned';
        throw new Error(`${this.persona.name} gave up after clicking failed: ${error.message}`);
      }
      throw error;
    }
  }

  async type(selector: string, text: string): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');
    
    const startTime = Date.now();
    const thinking = await this.thinking.generateThought('type', { selector, text });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    try {
      await this.page.fill(selector, text);
      await this.page.type(selector, '', { delay: this.getTypingDelay() });
      await this.page.fill(selector, text);
      
      const duration = Date.now() - startTime;
      this.logAction('type', selector, text, thinking, duration, true);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logAction('type', selector, text, thinking, duration, false, error.message);
      throw error;
    }
  }

  async scroll(direction: 'up' | 'down' | 'top' | 'bottom', amount?: number): Promise<void> {
    if (!this.page) throw new Error('Page not initialized');
    
    const startTime = Date.now();
    const thinking = await this.thinking.generateThought('scroll', { direction, amount });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    try {
      let scrollAmount = amount || 300;
      
      switch (direction) {
        case 'up':
          await this.page.mouse.wheel(0, -scrollAmount);
          break;
        case 'down':
          await this.page.mouse.wheel(0, scrollAmount);
          break;
        case 'top':
          await this.page.evaluate(() => window.scrollTo(0, 0));
          break;
        case 'bottom':
          await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          break;
      }
      
      const duration = Date.now() - startTime;
      this.logAction('scroll', '', direction, thinking, duration, true);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logAction('scroll', '', direction, thinking, duration, false, error.message);
      throw error;
    }
  }

  async wait(ms: number): Promise<void> {
    const startTime = Date.now();
    const thinking = await this.thinking.generateThought('wait', { duration: ms });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    await new Promise(resolve => setTimeout(resolve, ms));
    
    const duration = Date.now() - startTime;
    this.logAction('wait', '', ms.toString(), thinking, duration, true);
  }

  async takeScreenshot(name?: string): Promise<string> {
    if (!this.page) throw new Error('Page not initialized');
    
    const startTime = Date.now();
    const filename = name || `screenshot-${Date.now()}.png`;
    const thinking = await this.thinking.generateThought('screenshot', { filename });
    console.log(`💭 ${this.persona.name}: ${thinking}`);
    
    try {
      await this.page.screenshot({ path: `screenshots/${filename}` });
      const duration = Date.now() - startTime;
      this.logAction('screenshot', '', filename, thinking, duration, true);
      return filename;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logAction('screenshot', '', filename, thinking, duration, false, error.message);
      throw error;
    }
  }

  async close(): Promise<SessionData> {
    this.sessionData.endTime = Date.now();
    
    if (this.browser) {
      await this.browser.close();
    }
    
    return this.sessionData;
  }

  private logAction(
    action: ActionType,
    element: string,
    value: string,
    thinking: string,
    duration: number,
    success: boolean,
    error?: string
  ): void {
    const actionLog: ActionLog = {
      timestamp: Date.now(),
      action,
      element,
      value,
      thinking,
      duration,
      success,
      error
    };
    
    this.sessionData.actions.push(actionLog);
    this.logger.log(actionLog);
  }

  private getSlowMoDelay(): number {
    const speed = this.persona.cognitiveTraits.processingSpeed;
    switch (speed) {
      case 'slow': return 1000;
      case 'moderate': return 500;
      case 'fast': return 100;
      default: return 500;
    }
  }

  private getActionDelay(): number {
    const pattern = this.persona.behaviorPatterns.clickPattern;
    switch (pattern) {
      case 'careful': return 500;
      case 'methodical': return 300;
      case 'impulsive': return 50;
      default: return 200;
    }
  }

  private getTypingDelay(): number {
    const speed = this.persona.cognitiveTraits.processingSpeed;
    switch (speed) {
      case 'slow': return 200;
      case 'moderate': return 100;
      case 'fast': return 50;
      default: return 100;
    }
  }

  private getUserAgent(): string {
    // Simulate different user agents based on tech savviness
    const techLevel = this.persona.cognitiveTraits.techSavviness;
    if (techLevel === 'low') {
      return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.4896.88 Safari/537.36';
    }
    return 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}