import { PersonaLens, TestScenario } from '../src/PersonaLens';

async function scenarioTestExample() {
  console.log('🎭 PersonaLens シナリオテスト例');
  
  const personaLens = new PersonaLens();
  
  // テストシナリオの定義
  const loginScenario: TestScenario = {
    name: 'ユーザー登録フロー',
    description: '新規ユーザーがサイトに登録するまでの一連の流れをテスト',
    startUrl: 'https://example.com',
    browserType: 'chromium',
    steps: [
      {
        description: '初期ページの確認',
        action: 'screenshot',
        filename: 'login-step1-initial'
      },
      {
        description: 'ページを下にスクロール',
        action: 'scroll',
        direction: 'down',
        amount: 500,
        waitAfter: 1000
      },
      {
        description: '登録ボタンを探してクリック（例）',
        action: 'click',
        selector: 'a[href*="register"], button:contains("登録")',
        waitAfter: 2000
      },
      {
        description: '登録ページのスクリーンショット',
        action: 'screenshot',
        filename: 'login-step2-register-page'
      },
      {
        description: 'メールアドレス入力フィールドに入力',
        action: 'type',
        selector: 'input[type="email"], input[name="email"]',
        value: 'test@example.com',
        waitAfter: 500
      },
      {
        description: 'パスワード入力フィールドに入力',
        action: 'type',
        selector: 'input[type="password"], input[name="password"]',
        value: 'testpassword123',
        waitAfter: 500
      },
      {
        description: '入力完了後のスクリーンショット',
        action: 'screenshot',
        filename: 'login-step3-form-filled'
      },
      {
        description: '登録ボタンをクリック',
        action: 'click',
        selector: 'button[type="submit"], input[type="submit"]',
        waitAfter: 3000
      },
      {
        description: '最終結果のスクリーンショット',
        action: 'screenshot',
        filename: 'login-step4-final'
      }
    ]
  };
  
  // 異なるペルソナでテスト実行
  const testPersonas = [
    'cautious-beginner',  // 慎重なビギナー
    'busy-professional',  // 忙しいプロフェッショナル
    'tech-savvy-user'     // テック・サビー
  ];
  
  const results: any[] = [];
  
  for (const personaId of testPersonas) {
    const persona = personaLens.getPersona(personaId);
    if (!persona) {
      console.warn(`⚠️ ペルソナ '${personaId}' が見つかりません`);
      continue;
    }
    
    console.log(`\n🎭 ${persona.name} でテスト実行中...`);
    
    try {
      const sessionData = await personaLens.executeScenario(personaId, loginScenario);
      const report = personaLens.generateAnalysisReport(sessionData);
      
      results.push({
        persona: persona.name,
        sessionData,
        report
      });
      
      console.log(`✅ ${persona.name} のテスト完了`);
      console.log(`   - 実行時間: ${(sessionData.endTime! - sessionData.startTime) / 1000}秒`);
      console.log(`   - アクション数: ${sessionData.actions.length}`);
      console.log(`   - エラー数: ${report.quantitativeMetrics.errorCount}`);
      
    } catch (error) {
      console.error(`❌ ${persona.name} のテスト中にエラー:`, error);
      results.push({
        persona: persona.name,
        error: error.message
      });
    }
    
    // 次のテストまで少し待機
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // 結果の比較分析
  console.log('\n📊 テスト結果の比較分析:');
  console.log('='.repeat(50));
  
  results.forEach(result => {
    if (result.error) {
      console.log(`❌ ${result.persona}: エラー - ${result.error}`);
    } else {
      const metrics = result.report.quantitativeMetrics;
      console.log(`✅ ${result.persona}:`);
      console.log(`   実行時間: ${(metrics.totalDuration / 1000).toFixed(1)}秒`);
      console.log(`   アクション数: ${metrics.actionCount}`);
      console.log(`   エラー数: ${metrics.errorCount}`);
      console.log(`   平均アクション時間: ${metrics.averageActionDelay.toFixed(0)}ms`);
      
      if (result.report.recommendations.length > 0) {
        console.log(`   推奨事項: ${result.report.recommendations.length}件`);
      }
    }
  });
  
  // 最も問題の多いペルソナを特定
  const problemPersonas = results
    .filter(r => !r.error && r.report.quantitativeMetrics.errorCount > 0)
    .sort((a, b) => b.report.quantitativeMetrics.errorCount - a.report.quantitativeMetrics.errorCount);
  
  if (problemPersonas.length > 0) {
    console.log(`\n⚠️ 最も問題が多かったペルソナ: ${problemPersonas[0].persona}`);
    console.log('   改善が必要な可能性があります');
  }
}

// 実行
if (require.main === module) {
  scenarioTestExample().catch(console.error);
}