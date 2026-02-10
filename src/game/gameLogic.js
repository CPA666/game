// 游戏逻辑核心模块

// 初始化游戏
export function initGame() {
  // 玩家配置
  const playerNames = ['玩家1', '玩家2', '玩家3', '玩家4', '玩家5', '玩家6', '玩家7', '玩家8']
  const roles = [
    { role: 'werewolf', camp: 'werewolf' },
    { role: 'werewolf', camp: 'werewolf' },
    { role: 'prophet', camp: 'villager' },
    { role: 'witch', camp: 'villager' },
    { role: 'guard', camp: 'villager' },
    { role: 'villager', camp: 'villager' },
    { role: 'villager', camp: 'villager' },
    { role: 'villager', camp: 'villager' }
  ]
  
  // 随机分配角色
  const shuffledRoles = shuffleArray([...roles])
  const players = playerNames.map((name, index) => {
    const roleInfo = shuffledRoles[index]
    return {
      id: `player-${index + 1}`,
      name,
      role: roleInfo.role,
      camp: roleInfo.camp,
      isAlive: true,
      votes: 0,
      deathReason: null,
      deathPhase: null,
      // 特殊角色状态
      hasUsedPotion: false, // 女巫是否使用了解药
      hasUsedPoison: false, // 女巫是否使用了毒药
      guardedPlayer: null, // 守卫守护的玩家
      checkedPlayers: [] // 预言家查验过的玩家
    }
  })
  
  return {
    players,
    day: 1,
    currentPhase: 'night'
  }
}

// 开始夜间行动
export function startNight(players) {
  const updatedPlayers = [...players]
  const alivePlayers = updatedPlayers.filter(p => p.isAlive)
  const werewolves = alivePlayers.filter(p => p.role === 'werewolf')
  const prophet = alivePlayers.find(p => p.role === 'prophet')
  const witch = alivePlayers.find(p => p.role === 'witch')
  const guard = alivePlayers.find(p => p.role === 'guard')
  const day = 1 // 简化处理，实际应该从游戏状态获取
  
  // 狼人行动：选择击杀目标（智能选择）
  if (werewolves.length > 0) {
    const eligibleTargets = alivePlayers.filter(p => p.camp !== 'werewolf')
    if (eligibleTargets.length > 0) {
      // 智能AI：优先选择神民角色
      const priorityTargets = eligibleTargets.filter(p => 
        p.role === 'prophet' || p.role === 'witch' || p.role === 'guard'
      )
      
      let target
      if (priorityTargets.length > 0) {
        // 从神民中选择目标
        const targetIndex = Math.floor(Math.random() * priorityTargets.length)
        target = priorityTargets[targetIndex]
      } else {
        // 没有神民时选择村民
        const targetIndex = Math.floor(Math.random() * eligibleTargets.length)
        target = eligibleTargets[targetIndex]
      }
      
      target.isAlive = false
      target.deathReason = '被狼人杀害'
      target.deathPhase = day
    }
  }
  
  // 预言家行动：查验身份（智能选择）
  if (prophet) {
    const eligibleTargets = alivePlayers.filter(p => p.id !== prophet.id && !prophet.checkedPlayers.includes(p.id))
    if (eligibleTargets.length > 0) {
      // 智能AI：优先查验可疑的玩家（这里简化处理，实际可以根据发言记录判断）
      const suspiciousTargets = eligibleTargets.filter(p => 
        p.role !== 'villager' // 优先查验非村民角色
      )
      
      let target
      if (suspiciousTargets.length > 0) {
        const targetIndex = Math.floor(Math.random() * suspiciousTargets.length)
        target = suspiciousTargets[targetIndex]
      } else {
        const targetIndex = Math.floor(Math.random() * eligibleTargets.length)
        target = eligibleTargets[targetIndex]
      }
      
      prophet.checkedPlayers.push(target.id)
    }
  }
  
  // 女巫行动：决定是否使用解药（智能选择）
  if (witch && !witch.hasUsedPotion) {
    const deadPlayers = updatedPlayers.filter(p => !p.isAlive && p.deathPhase === day)
    if (deadPlayers.length > 0) {
      // 智能AI：优先救神民角色
      const priorityTargets = deadPlayers.filter(p => 
        p.role === 'prophet' || p.role === 'guard'
      )
      
      if (priorityTargets.length > 0) {
        // 救神民
        const target = priorityTargets[0]
        target.isAlive = true
        target.deathReason = null
        target.deathPhase = null
        witch.hasUsedPotion = true
      } else if (Math.random() > 0.3) {
        // 30%的概率不救村民
        const target = deadPlayers[0]
        target.isAlive = true
        target.deathReason = null
        target.deathPhase = null
        witch.hasUsedPotion = true
      }
    }
  }
  
  // 守卫行动：选择守护目标（智能选择）
  if (guard) {
    const eligibleTargets = alivePlayers.filter(p => p.id !== guard.guardedPlayer)
    if (eligibleTargets.length > 0) {
      // 智能AI：优先守护神民角色
      const priorityTargets = eligibleTargets.filter(p => 
        p.role === 'prophet' || p.role === 'witch'
      )
      
      let target
      if (priorityTargets.length > 0) {
        const targetIndex = Math.floor(Math.random() * priorityTargets.length)
        target = priorityTargets[targetIndex]
      } else {
        const targetIndex = Math.floor(Math.random() * eligibleTargets.length)
        target = eligibleTargets[targetIndex]
      }
      
      guard.guardedPlayer = target.id
    }
  }
  
  return {
    players: updatedPlayers
  }
}

// 开始白天
export function startDay(players) {
  return {
    players
  }
}

// 开始发言阶段
export function startSpeech(players) {
  return {
    players
  }
}

// 开始投票阶段
export function startVote(players) {
  return {
    players
  }
}

// 检查胜利条件
export function checkWinCondition(players) {
  const alivePlayers = players.filter(p => p.isAlive)
  const aliveWerewolves = alivePlayers.filter(p => p.camp === 'werewolf')
  const aliveVillagers = alivePlayers.filter(p => p.camp === 'villager')
  
  // 狼人全部死亡，好人获胜
  if (aliveWerewolves.length === 0) {
    return {
      hasWinner: true,
      winner: '好人'
    }
  }
  
  // 狼人数量大于等于好人数量，狼人获胜
  if (aliveWerewolves.length >= aliveVillagers.length) {
    return {
      hasWinner: true,
      winner: '狼人'
    }
  }
  
  return {
    hasWinner: false,
    winner: null
  }
}

// 辅助函数：随机打乱数组
function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// 辅助函数：获取玩家角色名称
export function getRoleName(role) {
  const roleMap = {
    werewolf: '狼人',
    villager: '村民',
    prophet: '预言家',
    witch: '女巫',
    guard: '守卫'
  }
  return roleMap[role] || '未知角色'
}

// 辅助函数：获取阵营名称
export function getCampName(camp) {
  const campMap = {
    werewolf: '狼人阵营',
    villager: '好人阵营'
  }
  return campMap[camp] || '未知阵营'
}