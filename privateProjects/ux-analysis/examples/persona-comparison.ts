import { PersonaLens } from '../src/PersonaLens';

async function personaComparisonExample() {
  console.log('🎭 PersonaLens ペルソナ比較例');
  
  const personaLens = new PersonaLens();
  
  // 同じサイトを異なるペルソナで操作して比較
  const targetUrl = 'https://example.com';
  const testPersonas = [
    'cautious-beginner',    // 慎重なビギナー
    'tech-savvy-user',      // テックサビー
    'busy-professional',    // 忙しいプロフェッショナル
    'senior-traditional',   // 伝統的なシニア
    'mobile-native'         // モバイルネイティブ
  ];
  
  const comparisonResults: any[] = [];
  
  console.log(`\n🌐 対象サイト: ${targetUrl}`);
  console.log('📊 各ペルソナの行動パターンを比較します...\n');
  
  for (const personaId of testPersonas) {
    const persona = personaLens.getPersona(personaId);
    if (!persona) continue;
    
    console.log(`🎭 ${persona.name} (${persona.flavorInfo.avatar || '👤'}) でテスト実行中...`);
    console.log(`   特徴: ${persona.description}`);
    
    try {
      // セッション開始
      await personaLens.startSession(personaId, targetUrl);
      
      // 共通のテストアクション
      await personaLens.takeScreenshot(`${personaId}-initial`);
      await personaLens.wait(1000);
      
      // ペルソナの特性に応じた行動
      if (persona.behaviorPatterns.scrollBehavior === 'thorough') {
        console.log('   📜 丁寧にページを確認中...');
        await personaLens.scroll('down', 200);
        await personaLens.wait(2000);
        await personaLens.scroll('down', 200);
        await personaLens.wait(2000);
      } else if (persona.behaviorPatterns.scrollBehavior === 'scan') {
        console.log('   👀 ページをざっと確認中...');
        await personaLens.scroll('down', 500);
        await personaLens.wait(500);
        await personaLens.scroll('down', 500);
        await personaLens.wait(500);
      } else {
        console.log('   ⚡ ページをすばやく確認中...');
        await personaLens.scroll('down', 800);
        await personaLens.wait(300);
      }
      
      // 思考パターンに応じた待機時間
      const waitTime = persona.cognitiveTraits.processingSpeed === 'slow' ? 3000 :
                      persona.cognitiveTraits.processingSpeed === 'moderate' ? 1500 : 800;
      await personaLens.wait(waitTime);
      
      await personaLens.takeScreenshot(`${personaId}-after-scroll`);
      
      // セッション終了
      const sessionData = await personaLens.endSession();
      
      if (sessionData) {
        const report = personaLens.generateAnalysisReport(sessionData);
        
        comparisonResults.push({
          persona: {
            id: personaId,
            name: persona.name,
            avatar: persona.flavorInfo.avatar,
            catchPhrase: persona.flavorInfo.catchPhrase,
            techSavviness: persona.cognitiveTraits.techSavviness,
            processingSpeed: persona.cognitiveTraits.processingSpeed,
            riskTolerance: persona.cognitiveTraits.riskTolerance
          },
          metrics: report.quantitativeMetrics,
          insights: report.qualitativeInsights,
          recommendations: report.recommendations
        });
        
        console.log(`   ✅ 完了 - 実行時間: ${(report.quantitativeMetrics.totalDuration / 1000).toFixed(1)}秒\n`);
      }
      
    } catch (error) {
      console.error(`   ❌ エラー: ${error.message}\n`);
    }
  }
  
  // 比較分析結果の表示
  console.log('📊 ペルソナ比較分析結果');
  console.log('='.repeat(60));
  
  // 実行時間の比較
  console.log('\n⏱️ 実行時間比較:');
  comparisonResults
    .sort((a, b) => a.metrics.totalDuration - b.metrics.totalDuration)
    .forEach(result => {
      const time = (result.metrics.totalDuration / 1000).toFixed(1);
      console.log(`${result.persona.avatar} ${result.persona.name}: ${time}秒`);
    });
  
  // アクション数の比較
  console.log('\n🎯 アクション数比較:');
  comparisonResults
    .sort((a, b) => a.metrics.actionCount - b.metrics.actionCount)
    .forEach(result => {
      console.log(`${result.persona.avatar} ${result.persona.name}: ${result.metrics.actionCount}回`);
    });
  
  // 特性別の傾向分析
  console.log('\n🧠 認知特性別の傾向:');
  
  const techSavvyUsers = comparisonResults.filter(r => r.persona.techSavviness === 'high');
  const beginnerUsers = comparisonResults.filter(r => r.persona.techSavviness === 'low');
  
  if (techSavvyUsers.length > 0) {
    const avgTechTime = techSavvyUsers.reduce((sum, r) => sum + r.metrics.totalDuration, 0) / techSavvyUsers.length;
    console.log(`💻 技術に詳しいユーザー (平均実行時間: ${(avgTechTime / 1000).toFixed(1)}秒):`);
    techSavvyUsers.forEach(r => {
      console.log(`   ${r.persona.avatar} ${r.persona.name}: "${r.persona.catchPhrase}"`);
    });
  }
  
  if (beginnerUsers.length > 0) {
    const avgBeginnerTime = beginnerUsers.reduce((sum, r) => sum + r.metrics.totalDuration, 0) / beginnerUsers.length;
    console.log(`🔰 初心者ユーザー (平均実行時間: ${(avgBeginnerTime / 1000).toFixed(1)}秒):`);
    beginnerUsers.forEach(r => {
      console.log(`   ${r.persona.avatar} ${r.persona.name}: "${r.persona.catchPhrase}"`);
    });
  }
  
  // 推奨事項のまとめ
  console.log('\n💡 改善推奨事項:');
  const allRecommendations = comparisonResults.flatMap(r => r.recommendations);
  const recommendationCounts = allRecommendations.reduce((acc, rec) => {
    acc[rec.category] = (acc[rec.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  Object.entries(recommendationCounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, count]) => {
      console.log(`   📌 ${category}: ${count}回指摘`);
    });
  
  console.log('\n🎉 比較分析完了！');
}

// 実行
if (require.main === module) {
  personaComparisonExample().catch(console.error);
}