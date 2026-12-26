{
  const logs = []
  for (let day = 0; day < 5; day++) {
    for (const [action, category, hour, minutes] of [['朝の散歩','運動',7,25],['図書館で読書','勉強',10,40],['お茶をいれる','休憩',15,15]]) {
      const start = new Date()
      start.setDate(start.getDate() - day)
      start.setHours(hour, 0, 0, 0)
      logs.push({ id: crypto.randomUUID(), action, category, note: '展示用の架空の記録', energy: 4,
        startedAt: start, endedAt: new Date(+start + minutes * 60000) })
    }
  }
  localStorage.setItem('action-log-v1', JSON.stringify(logs.reverse()))
}
