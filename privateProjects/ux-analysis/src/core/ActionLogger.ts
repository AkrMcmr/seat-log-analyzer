import { ActionLog } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class ActionLogger {
  private logFile: string;
  private logs: ActionLog[] = [];

  constructor() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFile = path.join('logs', `session-${timestamp}.json`);
    this.ensureLogDirectory();
  }

  log(action: ActionLog): void {
    this.logs.push(action);
    this.writeToFile(action);
    this.logToConsole(action);
  }

  getLogs(): ActionLog[] {
    return [...this.logs];
  }

  getLogsSummary(): any {
    const totalActions = this.logs.length;
    const successfulActions = this.logs.filter(log => log.success).length;
    const failedActions = totalActions - successfulActions;
    const actionTypes = this.logs.reduce((acc, log) => {
      acc[log.action] = (acc[log.action] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalDuration = this.logs.reduce((sum, log) => sum + log.duration, 0);
    const averageDuration = totalActions > 0 ? totalDuration / totalActions : 0;

    return {
      totalActions,
      successfulActions,
      failedActions,
      successRate: totalActions > 0 ? (successfulActions / totalActions) * 100 : 0,
      actionTypes,
      totalDuration,
      averageDuration
    };
  }

  exportToFile(filename?: string): string {
    const exportFile = filename || this.logFile.replace('.json', '-export.json');
    const exportData = {
      summary: this.getLogsSummary(),
      logs: this.logs,
      exportedAt: new Date().toISOString()
    };

    fs.writeFileSync(exportFile, JSON.stringify(exportData, null, 2));
    return exportFile;
  }

  private ensureLogDirectory(): void {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  private writeToFile(action: ActionLog): void {
    try {
      const logEntry = {
        timestamp: new Date(action.timestamp).toISOString(),
        action: action.action,
        element: action.element,
        value: action.value,
        thinking: action.thinking,
        duration: action.duration,
        success: action.success,
        error: action.error
      };

      const logLine = JSON.stringify(logEntry) + '\n';
      fs.appendFileSync(this.logFile, logLine);
    } catch (error) {
      console.error('Failed to write log to file:', error);
    }
  }

  private logToConsole(action: ActionLog): void {
    const timestamp = new Date(action.timestamp).toLocaleTimeString();
    const status = action.success ? '✅' : '❌';
    const duration = `${action.duration}ms`;
    
    let logMessage = `${timestamp} ${status} ${action.action.toUpperCase()}`;
    
    if (action.element) {
      logMessage += ` [${action.element}]`;
    }
    
    if (action.value) {
      logMessage += ` "${action.value}"`;
    }
    
    logMessage += ` (${duration})`;
    
    if (action.error) {
      logMessage += ` - Error: ${action.error}`;
    }

    console.log(logMessage);
  }

  // 特定のアクションタイプのログを取得
  getLogsByAction(actionType: string): ActionLog[] {
    return this.logs.filter(log => log.action === actionType);
  }

  // エラーログのみを取得
  getErrorLogs(): ActionLog[] {
    return this.logs.filter(log => !log.success);
  }

  // 指定した時間範囲のログを取得
  getLogsByTimeRange(startTime: number, endTime: number): ActionLog[] {
    return this.logs.filter(log => 
      log.timestamp >= startTime && log.timestamp <= endTime
    );
  }

  // パフォーマンス分析用のメトリクスを取得
  getPerformanceMetrics(): any {
    const clickActions = this.getLogsByAction('click');
    const typeActions = this.getLogsByAction('type');
    const scrollActions = this.getLogsByAction('scroll');

    return {
      averageClickTime: this.calculateAverageTime(clickActions),
      averageTypeTime: this.calculateAverageTime(typeActions),
      averageScrollTime: this.calculateAverageTime(scrollActions),
      clickSuccessRate: this.calculateSuccessRate(clickActions),
      typeSuccessRate: this.calculateSuccessRate(typeActions),
      totalErrorCount: this.getErrorLogs().length
    };
  }

  private calculateAverageTime(actions: ActionLog[]): number {
    if (actions.length === 0) return 0;
    const totalTime = actions.reduce((sum, action) => sum + action.duration, 0);
    return totalTime / actions.length;
  }

  private calculateSuccessRate(actions: ActionLog[]): number {
    if (actions.length === 0) return 100;
    const successfulActions = actions.filter(action => action.success).length;
    return (successfulActions / actions.length) * 100;
  }
}