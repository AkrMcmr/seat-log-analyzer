import { PersonaLens } from '../src/PersonaLens';

async function basicUsageExample() {
  console.log('🎭 PersonaLens 基本使用例');
  
  // PersonaLensインスタンスを作成
  const personaLens = new PersonaLens();
  
  // 利用可能なペルソナを確認
  console.log('\n📋 利用可能なペルソナ:');
  const personas = personaLens.getAllPersonas();
  personas.forEach(persona => {
    console.log(`- ${persona.name}: ${persona.description}`);
  });
  
  // シンプルなテストシナリオ
  try {
    console.log('\n🚀 セッション開始...');
    
    // 慎重なビギナーユーザーでテスト
    await personaLens.startSession('cautious-beginner', 'https://example.com');
    
    console.log('📸 初期画面のスクリーンショット');
    await personaLens.takeScreenshot('initial-page');
    
    console.log('⏳ ページを確認中...');
    await personaLens.wait(2000);
    
    console.log('📜 ページをスクロール');
    await personaLens.scroll('down', 300);
    
    console.log('⏳ さらに確認中...');
    await personaLens.wait(1500);
    
    console.log('📸 スクロール後のスクリーンショット');
    await personaLens.takeScreenshot('after-scroll');
    
    // セッション終了
    const sessionData = await personaLens.endSession();
    
    if (sessionData) {
      console.log('\n📊 セッション結果:');
      console.log(`- セッションID: ${sessionData.sessionId}`);
      console.log(`- 実行時間: ${(sessionData.endTime! - sessionData.startTime) / 1000}秒`);
      console.log(`- アクション数: ${sessionData.actions.length}`);
      console.log(`- 最終状態: ${sessionData.finalState}`);
      
      // 分析レポート生成
      const report = personaLens.generateAnalysisReport(sessionData);
      console.log('\n📈 分析結果:');
      console.log(`- 定性的洞察: ${report.qualitativeInsights.length}件`);
      console.log(`- 定量的メトリクス: 平均アクション時間 ${report.quantitativeMetrics.averageActionDelay}ms`);
      console.log(`- 推奨事項: ${report.recommendations.length}件`);
    }
    
  } catch (error) {
    console.error('❌ エラーが発生:', error);
  }
}

// 実行
if (require.main === module) {
  basicUsageExample().catch(console.error);
}