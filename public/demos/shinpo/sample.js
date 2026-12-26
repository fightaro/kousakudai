{
  const entries = [
    ['紙の飛行機を飛ばした','glad','翼の先を折ると遠くまで飛んだ。'],
    ['星座の地図を描いた','calm','明るい星を先に結ぶと覚えやすい。'],
    ['紙の橋を組み立てた','frustrated','次は柱の間隔を狭めてみよう。'],
    ['雲の形をスケッチした','neutral','風に合わせて輪郭が変わった。']
  ].map(([action, emotion, learning], i) => {
    const date = new Date(Date.now() - i * 43200000).toISOString()
    return {id: String(i), action, emotion, learning, comment: '展示用の架空の記録',
      happenedAt: date, createdAt: date, updatedAt: date}
  })
  localStorage.setItem('shinpo.entries.v1', JSON.stringify(entries))
}
