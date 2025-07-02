import { PersonaConfig } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class PersonaManager {
  private personasPath: string;
  private personas: Map<string, PersonaConfig> = new Map();

  constructor(personasPath: string = 'personas') {
    this.personasPath = personasPath;
    this.ensurePersonasDirectory();
    this.loadPersonas();
  }

  // ペルソナを作成
  createPersona(persona: PersonaConfig): void {
    this.personas.set(persona.id, persona);
    this.savePersonaToFile(persona);
  }

  // ペルソナを取得
  getPersona(id: string): PersonaConfig | null {
    return this.personas.get(id) || null;
  }

  // 全ペルソナを取得
  getAllPersonas(): PersonaConfig[] {
    return Array.from(this.personas.values());
  }

  // ペルソナを更新
  updatePersona(id: string, updates: Partial<PersonaConfig>): boolean {
    const existingPersona = this.personas.get(id);
    if (!existingPersona) return false;

    const updatedPersona = { ...existingPersona, ...updates };
    this.personas.set(id, updatedPersona);
    this.savePersonaToFile(updatedPersona);
    return true;
  }

  // ペルソナを削除
  deletePersona(id: string): boolean {
    if (!this.personas.has(id)) return false;

    this.personas.delete(id);
    const filePath = path.join(this.personasPath, `${id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return true;
  }

  // ペルソナを複製
  clonePersona(sourceId: string, newId: string, newName: string): PersonaConfig | null {
    const sourcePersona = this.personas.get(sourceId);
    if (!sourcePersona) return null;

    const clonedPersona: PersonaConfig = {
      ...sourcePersona,
      id: newId,
      name: newName,
      description: `${sourcePersona.description} (複製)`
    };

    this.createPersona(clonedPersona);
    return clonedPersona;
  }

  // テンプレートからペルソナを作成
  createFromTemplate(templateName: string, customization?: Partial<PersonaConfig>): PersonaConfig | null {
    const template = this.getTemplate(templateName);
    if (!template) return null;

    const newPersona: PersonaConfig = {
      ...template,
      id: this.generateId(),
      ...customization
    };

    this.createPersona(newPersona);
    return newPersona;
  }

  // ペルソナをバリデーション
  validatePersona(persona: PersonaConfig): string[] {
    const errors: string[] = [];

    if (!persona.id || persona.id.trim() === '') {
      errors.push('ペルソナIDが必要です');
    }

    if (!persona.name || persona.name.trim() === '') {
      errors.push('ペルソナ名が必要です');
    }

    if (!persona.description || persona.description.trim() === '') {
      errors.push('ペルソナの説明が必要です');
    }

    // 認知特性の検証
    const validCognitiveTraits = {
      attentionSpan: ['short', 'medium', 'long'],
      processingSpeed: ['slow', 'moderate', 'fast'],
      riskTolerance: ['low', 'medium', 'high'],
      techSavviness: ['low', 'medium', 'high'],
      patternRecognition: ['poor', 'average', 'excellent']
    };

    Object.entries(validCognitiveTraits).forEach(([trait, validValues]) => {
      const value = persona.cognitiveTraits[trait as keyof typeof persona.cognitiveTraits];
      if (!validValues.includes(value)) {
        errors.push(`認知特性 ${trait} の値が無効です: ${value}`);
      }
    });

    // 行動パターンの検証
    const validBehaviorPatterns = {
      clickPattern: ['careful', 'impulsive', 'methodical'],
      scrollBehavior: ['scan', 'thorough', 'skip'],
      errorResponse: ['retry', 'abandon', 'seek_help'],
      navigationStyle: ['linear', 'exploratory', 'goal_oriented']
    };

    Object.entries(validBehaviorPatterns).forEach(([pattern, validValues]) => {
      const value = persona.behaviorPatterns[pattern as keyof typeof persona.behaviorPatterns];
      if (!validValues.includes(value)) {
        errors.push(`行動パターン ${pattern} の値が無効です: ${value}`);
      }
    });

    return errors;
  }

  // ペルソナを検索
  searchPersonas(query: string): PersonaConfig[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.personas.values()).filter(persona =>
      persona.name.toLowerCase().includes(lowerQuery) ||
      persona.description.toLowerCase().includes(lowerQuery) ||
      persona.flavorInfo.quirks.some(quirk => quirk.toLowerCase().includes(lowerQuery))
    );
  }

  // カテゴリ別にペルソナを取得
  getPersonasByCategory(category: keyof PersonaConfig['cognitiveTraits'], value: string): PersonaConfig[] {
    return Array.from(this.personas.values()).filter(persona =>
      persona.cognitiveTraits[category] === value
    );
  }

  private ensurePersonasDirectory(): void {
    if (!fs.existsSync(this.personasPath)) {
      fs.mkdirSync(this.personasPath, { recursive: true });
    }
  }

  private loadPersonas(): void {
    if (!fs.existsSync(this.personasPath)) return;

    const files = fs.readdirSync(this.personasPath);
    for (const file of files) {
      if (path.extname(file) === '.json') {
        try {
          const filePath = path.join(this.personasPath, file);
          const data = fs.readFileSync(filePath, 'utf-8');
          const persona: PersonaConfig = JSON.parse(data);
          this.personas.set(persona.id, persona);
        } catch (error) {
          console.error(`Failed to load persona from ${file}:`, error);
        }
      }
    }
  }

  private savePersonaToFile(persona: PersonaConfig): void {
    try {
      const filePath = path.join(this.personasPath, `${persona.id}.json`);
      fs.writeFileSync(filePath, JSON.stringify(persona, null, 2));
    } catch (error) {
      console.error(`Failed to save persona ${persona.id}:`, error);
    }
  }

  private generateId(): string {
    return `persona-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private getTemplate(templateName: string): PersonaConfig | null {
    // テンプレート定義 - 実際の実装では外部ファイルから読み込み
    const templates: { [key: string]: PersonaConfig } = {
      'tech-savvy': {
        id: 'template-tech-savvy',
        name: 'テック・サビー',
        description: '技術に詳しく、新しいツールに積極的なユーザー',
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
          catchPhrase: 'これ面白そう！',
          quirks: ['ショートカットキーを多用する', '新機能を見つけるとすぐ試す'],
          preferences: ['効率的なUI', '高度な機能', 'カスタマイズ性']
        }
      },
      'beginner': {
        id: 'template-beginner',
        name: 'ビギナー',
        description: '技術に不慣れで、慎重にWebサイトを利用するユーザー',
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
          catchPhrase: 'これで大丈夫かな...',
          quirks: ['エラーを恐れる', '一つずつ確認しながら進む'],
          preferences: ['シンプルなUI', '明確な指示', 'ヘルプ機能']
        }
      }
    };

    return templates[templateName] || null;
  }
}