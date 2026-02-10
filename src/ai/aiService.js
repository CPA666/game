// AI服务模块，集成DeepSeek API

const API_KEY = 'sk-8ee2726f59984dd393a9888742dce9e6'
const API_URL = 'https://api.deepseek.com/v1/chat/completions'

// 玩家知识库管理
const playerKnowledgeBases = new Map()

// 初始化玩家知识库
function initPlayerKnowledgeBase(playerId) {
  if (!playerKnowledgeBases.has(playerId)) {
    playerKnowledgeBases.set(playerId, {
      facts: new Set(), // 已知事实
      beliefs: new Map(), // 信念（带置信度）
      reasoningHistory: [], // 推理历史
      dialogueHistory: [], // 对话历史
      memory: [] // 长期记忆
    })
  }
  return playerKnowledgeBases.get(playerId)
}

// 生成AI玩家发言
export async function fetchAISpeech(player, players, currentPhase, day, gameHistory = []) {
  try {
    // 初始化知识库
    const knowledgeBase = initPlayerKnowledgeBase(player.id)
    
    // 构建上下文信息
    const context = buildContext(player, players, currentPhase, day)
    
    // 整合游戏历史到知识库
    integrateGameHistory(knowledgeBase, gameHistory, player)
    
    // 构建系统提示
    const systemPrompt = buildSystemPrompt(player.role, player.camp)
    
    // 构建用户提示
    const userPrompt = `请以${player.name}的身份，在当前${phaseText[currentPhase]}阶段，生成一段符合你角色身份的发言。\n\n${context}\n\n发言要求：\n1. 符合你角色的身份和阵营立场\n2. 基于当前游戏局势和已知信息\n3. 发言长度适中，1-2句话即可\n4. 语言自然，符合狼人杀游戏语境\n\n请同时提供你的内部思考过程，格式如下：\n\n【发言】你的发言内容\n【知识】你当前拥有的相关信息\n【推理】你的思考过程\n【结论】你的最终结论`
    
    // 调用API
    const response = await callDeepSeekAPI(systemPrompt, userPrompt)
    
    // 解析响应，提取发言和推理过程
    const { speech, knowledge, reasoning, conclusion } = parseAIResponse(response)
    
    // 更新知识库
    updateKnowledgeBase(knowledgeBase, { speech, knowledge, reasoning, conclusion, phase: currentPhase, day })
    
    // 检查一致性
    checkConsistency(knowledgeBase)
    
    return {
      speech: speech || generateDefaultSpeech(player, currentPhase),
      knowledge,
      reasoning,
      conclusion
    }
  } catch (error) {
    console.error('AI发言生成失败:', error)
    // 使用本地备用逻辑
    const defaultSpeech = generateDefaultSpeech(player, currentPhase)
    return {
      speech: defaultSpeech,
      knowledge: '基础游戏规则和当前局势',
      reasoning: '基于角色身份和游戏规则的基本判断',
      conclusion: '根据当前局势做出的合理决策'
    }
  }
}

// 生成AI玩家决策（如投票）
export async function fetchAIDecision(player, players, currentPhase, day, gameHistory = []) {
  try {
    // 初始化知识库
    const knowledgeBase = initPlayerKnowledgeBase(player.id)
    
    // 构建上下文信息
    const context = buildContext(player, players, currentPhase, day)
    
    // 整合游戏历史到知识库
    integrateGameHistory(knowledgeBase, gameHistory, player)
    
    // 构建系统提示
    const systemPrompt = buildSystemPrompt(player.role, player.camp)
    
    // 构建用户提示
    let userPrompt
    if (currentPhase === 'night' || currentPhase === 'prophet' || currentPhase === 'witch' || currentPhase === 'guard') {
      // 夜间行动的特殊提示
      switch (currentPhase) {
        case 'night':
          userPrompt = `请以${player.name}（狼人）的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 选择一个你认为最有威胁的好人作为杀害目标\n2. 基于当前游戏局势和已知信息\n3. 只返回你要杀害的玩家ID，如：player-1\n4. 同时提供你的详细思考过程\n\n请按照以下格式返回：\n\n【决策】player-X\n【知识】你当前拥有的相关信息\n【推理】你的详细思考过程\n【结论】你的最终结论`
          break
        case 'prophet':
          userPrompt = `请以${player.name}（预言家）的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 选择一个你认为最可疑的玩家进行查验\n2. 基于当前游戏局势和已知信息\n3. 只返回你要查验的玩家ID，如：player-1\n4. 同时提供你的详细思考过程\n\n请按照以下格式返回：\n\n【决策】player-X\n【知识】你当前拥有的相关信息\n【推理】你的详细思考过程\n【结论】你的最终结论`
          break
        case 'witch':
          userPrompt = `请以${player.name}（女巫）的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 决定是否使用解药救被狼人杀害的玩家，或使用毒药毒死可疑的狼人\n2. 基于当前游戏局势和已知信息\n3. 只返回你要行动的玩家ID，如：player-1（如果不使用药水，返回"none"）\n4. 同时提供你的详细思考过程\n\n请按照以下格式返回：\n\n【决策】player-X 或 none\n【知识】你当前拥有的相关信息\n【推理】你的详细思考过程\n【结论】你的最终结论`
          break
        case 'guard':
          userPrompt = `请以${player.name}（守卫）的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 选择一个你认为最重要的玩家进行守护\n2. 基于当前游戏局势和已知信息\n3. 只返回你要守护的玩家ID，如：player-1\n4. 同时提供你的详细思考过程\n\n请按照以下格式返回：\n\n【决策】player-X\n【知识】你当前拥有的相关信息\n【推理】你的详细思考过程\n【结论】你的最终结论`
          break
        default:
          userPrompt = `请以${player.name}的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 符合你角色的身份和阵营立场\n2. 基于当前游戏局势和已知信息\n3. 只返回你要投票的玩家ID，如：player-1\n4. 同时提供你的内部思考过程\n\n请按照以下格式返回：\n\n【决策】player-X\n【知识】你当前拥有的相关信息\n【推理】你的思考过程\n【结论】你的最终结论`
      }
    } else {
      // 普通投票提示
      userPrompt = `请以${player.name}的身份，在当前${phaseText[currentPhase]}阶段，做出你的决策。\n\n${context}\n\n决策要求：\n1. 符合你角色的身份和阵营立场\n2. 基于当前游戏局势和已知信息\n3. 只返回你要投票的玩家ID，如：player-1\n4. 同时提供你的内部思考过程\n\n请按照以下格式返回：\n\n【决策】player-X\n【知识】你当前拥有的相关信息\n【推理】你的思考过程\n【结论】你的最终结论`
    }
    
    // 调用API
    const response = await callDeepSeekAPI(systemPrompt, userPrompt)
    
    // 解析响应，提取决策和推理过程
    const { decision, knowledge, reasoning, conclusion } = parseAIDecision(response)
    
    // 更新知识库
    updateKnowledgeBase(knowledgeBase, { decision, knowledge, reasoning, conclusion, phase: currentPhase, day })
    
    // 检查一致性
    checkConsistency(knowledgeBase)
    
    // 解析投票目标
    const voteTarget = parseVoteTarget(decision || response, players, player.id)
    
    // 返回包含决策和思考过程的对象
    return {
      decision: voteTarget,
      knowledge,
      reasoning,
      conclusion
    }
  } catch (error) {
    console.error('AI决策生成失败:', error)
    // 使用本地备用逻辑
    const defaultDecision = generateDefaultDecision(player, players)
    // 更新知识库
    const knowledgeBase = initPlayerKnowledgeBase(player.id)
    updateKnowledgeBase(knowledgeBase, {
      decision: defaultDecision,
      knowledge: '基础游戏规则和当前局势',
      reasoning: '基于角色身份和游戏规则的基本判断',
      conclusion: '根据当前局势做出的合理决策',
      phase: currentPhase,
      day
    })
    
    // 返回包含默认决策和备用思考过程的对象
    return {
      decision: defaultDecision,
      knowledge: '基础游戏规则和当前局势',
      reasoning: '基于角色身份和游戏规则的基本判断',
      conclusion: '根据当前局势做出的合理决策'
    }
  }
}

// 调用DeepSeek API
async function callDeepSeekAPI(systemPrompt, userPrompt) {
  const requestBody = {
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.7,
    max_tokens: 200,
    top_p: 0.95
  }
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify(requestBody)
    })
    
    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status}`)
    }
    
    const data = await response.json()
    return data.choices[0].message.content.trim()
  } catch (error) {
    // 重试一次
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify(requestBody)
      })
      
      if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`)
      }
      
      const data = await response.json()
      return data.choices[0].message.content.trim()
    } catch (retryError) {
      throw retryError
    }
  }
}

// 构建系统提示
function buildSystemPrompt(role, camp) {
  const roleInfo = {
    werewolf: {
      description: '你是一名狼人，属于狼人阵营。你的目标是杀光所有好人阵营的玩家。',
      strategy: '你需要伪装成好人，误导其他玩家，保护自己和其他狼人不被发现。'
    },
    villager: {
      description: '你是一名村民，属于好人阵营。你的目标是找出并放逐所有狼人。',
      strategy: '你需要分析其他玩家的发言，找出狼人的线索，与其他好人阵营玩家合作。'
    },
    prophet: {
      description: '你是一名预言家，属于好人阵营。你每晚可以查验一名玩家的身份。',
      strategy: '你需要尽快向其他好人阵营玩家表明身份，分享你的查验结果，引导好人投票。'
    },
    witch: {
      description: '你是一名女巫，属于好人阵营。你有一瓶解药和一瓶毒药，每晚可以使用其中一瓶。',
      strategy: '你需要谨慎使用你的药水，保护好人阵营的关键角色，毒死可疑的狼人。'
    },
    guard: {
      description: '你是一名守卫，属于好人阵营。你每晚可以守护一名玩家，防止其被狼人杀死。',
      strategy: '你需要守护关键的好人阵营角色，如预言家或女巫，避免他们被狼人杀害。'
    }
  }
  
  const info = roleInfo[role] || roleInfo.villager
  
  return `你正在参加狼人杀游戏，你的身份是：${getRoleName(role)}（${getCampName(camp)}）。\n\n${info.description}\n${info.strategy}\n\n请严格按照你的角色身份和阵营立场进行发言和决策。`
}

// 构建上下文信息
function buildContext(player, players, currentPhase, day) {
  const alivePlayers = players.filter(p => p.isAlive)
  const deadPlayers = players.filter(p => !p.isAlive)
  
  let context = `当前游戏状态：\n`
  context += `- 当前天数：第 ${day} 天\n`
  context += `- 当前阶段：${phaseText[currentPhase]}\n`
  context += `- 存活玩家：${alivePlayers.map(p => p.name).join('、')}\n`
  
  if (deadPlayers.length > 0) {
    context += `- 死亡玩家：${deadPlayers.map(p => `${p.name}（${p.deathReason || '已死亡'}）`).join('、')}\n`
  }
  
  // 添加特殊角色信息
  if (player.role === 'prophet' && player.checkedPlayers.length > 0) {
    const checkedPlayersInfo = player.checkedPlayers.map(id => {
      const checkedPlayer = players.find(p => p.id === id)
      return checkedPlayer ? `${checkedPlayer.name}是${checkedPlayer.camp === 'werewolf' ? '狼人' : '好人'}` : ''
    }).filter(Boolean).join('、')
    if (checkedPlayersInfo) {
      context += `- 你查验过的玩家：${checkedPlayersInfo}\n`
    }
  }
  
  if (player.role === 'witch') {
    context += `- 你的解药状态：${player.hasUsedPotion ? '已使用' : '未使用'}\n`
    context += `- 你的毒药状态：${player.hasUsedPoison ? '已使用' : '未使用'}\n`
  }
  
  if (player.role === 'guard' && player.guardedPlayer) {
    const guardedPlayer = players.find(p => p.id === player.guardedPlayer)
    if (guardedPlayer) {
      context += `- 你上一晚守护的玩家：${guardedPlayer.name}\n`
    }
  }
  
  return context
}

// 解析投票目标
function parseVoteTarget(response, players, voterId) {
  if (!response) {
    return generateDefaultDecision(voterId, players)
  }
  
  // 提取玩家ID
  const playerIdMatch = response.match(/player-\d+/)
  if (playerIdMatch) {
    const targetId = playerIdMatch[0]
    const targetPlayer = players.find(p => p.id === targetId && p.isAlive && p.id !== voterId)
    if (targetPlayer) {
      return targetId
    }
  }
  
  // 提取玩家名称
  const alivePlayers = players.filter(p => p.isAlive && p.id !== voterId)
  for (const p of alivePlayers) {
    if (response.includes(p.name)) {
      return p.id
    }
  }
  
  // 默认决策
  return generateDefaultDecision(voterId, players)
}

// 生成默认发言
function generateDefaultSpeech(player, currentPhase) {
  const roleSpeeches = {
    werewolf: {
      day: '大家好，我是一个普通村民，昨晚平安夜，希望大家都能团结起来找出狼人。',
      speech: '我觉得今天的局势比较复杂，需要仔细分析每个人的发言。',
      vote: '我会根据大家的发言，投票给最可疑的人。'
    },
    villager: {
      day: '大家好，我是一个普通村民，希望能和大家一起找出狼人。',
      speech: '我仔细听了大家的发言，觉得有些地方很可疑。',
      vote: '我会投票给我认为最像狼人的玩家。'
    },
    prophet: {
      day: '我是预言家，昨晚查验了[玩家]，他是[身份]。',
      speech: '作为预言家，我会带领大家找出所有狼人。',
      vote: '根据我的查验结果，我建议大家投票给[狼人]。'
    },
    witch: {
      day: '我是女巫，昨晚[使用了解药/没有使用药水]。',
      speech: '我会根据局势使用我的药水，保护好人阵营。',
      vote: '我会投票给我认为最可疑的玩家。'
    },
    guard: {
      day: '我是守卫，昨晚守护了[玩家]。',
      speech: '我会继续守护关键角色，防止狼人杀害好人。',
      vote: '我会投票给我认为最像狼人的玩家。'
    }
  }
  
  const speeches = roleSpeeches[player.role] || roleSpeeches.villager
  return speeches[currentPhase] || '我会根据局势做出判断。'
}

// 生成默认决策
function generateDefaultDecision(voterId, players) {
  const alivePlayers = players.filter(p => p.isAlive && p.id !== voterId)
  if (alivePlayers.length === 0) {
    return null
  }
  
  // 随机选择一个玩家
  const randomIndex = Math.floor(Math.random() * alivePlayers.length)
  return alivePlayers[randomIndex].id
}

// 辅助函数
function getRoleName(role) {
  const roleMap = {
    werewolf: '狼人',
    villager: '村民',
    prophet: '预言家',
    witch: '女巫',
    guard: '守卫'
  }
  return roleMap[role] || '未知角色'
}

function getCampName(camp) {
  const campMap = {
    werewolf: '狼人阵营',
    villager: '好人阵营'
  }
  return campMap[camp] || '未知阵营'
}

const phaseText = {
  day: '天亮',
  night: '天黑',
  speech: '发言',
  vote: '投票'
}

// 解析AI发言响应
function parseAIResponse(response) {
  if (!response) {
    return {
      speech: null,
      knowledge: null,
      reasoning: null,
      conclusion: null
    }
  }
  
  const speechMatch = response.match(/【发言】([\s\S]*?)【知识】/)
  const knowledgeMatch = response.match(/【知识】([\s\S]*?)【推理】/)
  const reasoningMatch = response.match(/【推理】([\s\S]*?)【结论】/)
  const conclusionMatch = response.match(/【结论】([\s\S]*)/)
  
  return {
    speech: speechMatch ? speechMatch[1].trim() : response.split('【')[0].trim(),
    knowledge: knowledgeMatch ? knowledgeMatch[1].trim() : null,
    reasoning: reasoningMatch ? reasoningMatch[1].trim() : null,
    conclusion: conclusionMatch ? conclusionMatch[1].trim() : null
  }
}

// 解析AI决策响应
function parseAIDecision(response) {
  if (!response) {
    return {
      decision: null,
      knowledge: null,
      reasoning: null,
      conclusion: null
    }
  }
  
  const decisionMatch = response.match(/【决策】([\s\S]*?)【知识】/)
  const knowledgeMatch = response.match(/【知识】([\s\S]*?)【推理】/)
  const reasoningMatch = response.match(/【推理】([\s\S]*?)【结论】/)
  const conclusionMatch = response.match(/【结论】([\s\S]*)/)
  
  return {
    decision: decisionMatch ? decisionMatch[1].trim() : response,
    knowledge: knowledgeMatch ? knowledgeMatch[1].trim() : null,
    reasoning: reasoningMatch ? reasoningMatch[1].trim() : null,
    conclusion: conclusionMatch ? conclusionMatch[1].trim() : null
  }
}

// 整合游戏历史到知识库
function integrateGameHistory(knowledgeBase, gameHistory, player) {
  if (!gameHistory || gameHistory.length === 0) return
  
  for (const event of gameHistory) {
    if (event.type === 'speech' && event.playerId !== player.id) {
      // 整合其他玩家的发言
      const speechEvent = {
        type: 'speech',
        speaker: event.playerName,
        content: event.content,
        phase: event.phase,
        day: event.day,
        timestamp: event.timestamp
      }
      knowledgeBase.dialogueHistory.push(speechEvent)
      
      // 提取发言中的信息
      extractInformationFromSpeech(knowledgeBase, speechEvent, player)
    } else if (event.type === 'vote') {
      // 整合投票信息
      const voteEvent = {
        type: 'vote',
        voter: event.voterName,
        target: event.targetName,
        phase: event.phase,
        day: event.day,
        timestamp: event.timestamp
      }
      knowledgeBase.facts.add(`${event.voterName}投票给了${event.targetName}`)
    } else if (event.type === 'death') {
      // 整合死亡信息
      const deathEvent = {
        type: 'death',
        player: event.playerName,
        reason: event.reason,
        phase: event.phase,
        day: event.day,
        timestamp: event.timestamp
      }
      knowledgeBase.facts.add(`${event.playerName}${event.reason}`)
    }
  }
}

// 从发言中提取信息
function extractInformationFromSpeech(knowledgeBase, speechEvent, player) {
  const { content, speaker } = speechEvent
  
  // 提取身份声明
  if (content.includes('预言家')) {
    knowledgeBase.beliefs.set(`${speaker}是预言家`, 0.7)
  } else if (content.includes('女巫')) {
    knowledgeBase.beliefs.set(`${speaker}是女巫`, 0.7)
  } else if (content.includes('守卫')) {
    knowledgeBase.beliefs.set(`${speaker}是守卫`, 0.7)
  }
  
  // 提取查验信息
  const checkMatch = content.match(/查验了(.+)，他是(.+)/)
  if (checkMatch) {
    const target = checkMatch[1].trim()
    const identity = checkMatch[2].trim()
    knowledgeBase.facts.add(`${speaker}查验了${target}，结果是${identity}`)
    knowledgeBase.beliefs.set(`${target}是${identity}`, 0.8)
  }
  
  // 提取怀疑信息
  const suspectMatch = content.match(/怀疑(.+)/)
  if (suspectMatch) {
    const suspect = suspectMatch[1].trim()
    knowledgeBase.beliefs.set(`${suspect}是狼人`, 
      (knowledgeBase.beliefs.get(`${suspect}是狼人`) || 0) + 0.3)
  }
}

// 更新知识库
function updateKnowledgeBase(knowledgeBase, data) {
  if (!knowledgeBase) return
  
  // 添加知识
  if (data.knowledge) {
    const facts = data.knowledge.split('\n').filter(f => f.trim())
    for (const fact of facts) {
      knowledgeBase.facts.add(fact)
    }
  }
  
  // 添加推理历史
  if (data.reasoning) {
    knowledgeBase.reasoningHistory.push({
      timestamp: Date.now(),
      reasoning: data.reasoning,
      phase: data.phase,
      day: data.day,
      type: data.speech ? 'speech' : 'decision'
    })
  }
  
  // 添加对话历史
  if (data.speech) {
    knowledgeBase.dialogueHistory.push({
      timestamp: Date.now(),
      speaker: 'self',
      content: data.speech,
      phase: data.phase,
      day: data.day
    })
  }
  
  // 添加长期记忆
  if (data.conclusion) {
    knowledgeBase.memory.push({
      timestamp: Date.now(),
      content: data.conclusion,
      phase: data.phase,
      day: data.day,
      importance: 0.8
    })
  }
  
  // 限制记忆大小
  if (knowledgeBase.memory.length > 50) {
    knowledgeBase.memory = knowledgeBase.memory
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 50)
  }
}

// 检查一致性
function checkConsistency(knowledgeBase) {
  if (!knowledgeBase) return
  
  const facts = Array.from(knowledgeBase.facts)
  const beliefs = Array.from(knowledgeBase.beliefs.entries())
  
  // 检查事实冲突
  for (let i = 0; i < facts.length; i++) {
    for (let j = i + 1; j < facts.length; j++) {
      if (isConflict(facts[i], facts[j])) {
        console.warn(`发现事实冲突: ${facts[i]} 与 ${facts[j]}`)
        // 可以根据时间戳或来源可信度解决冲突
      }
    }
  }
  
  // 检查信念冲突
  for (const [belief1, confidence1] of beliefs) {
    for (const [belief2, confidence2] of beliefs) {
      if (belief1 !== belief2 && isConflict(belief1, belief2)) {
        console.warn(`发现信念冲突: ${belief1} (${confidence1}) 与 ${belief2} (${confidence2})`)
        // 可以根据置信度解决冲突
      }
    }
  }
}

// 检查两个陈述是否冲突
function isConflict(statement1, statement2) {
  // 简单的冲突检测逻辑
  if (statement1.includes('是狼人') && statement2.includes('是狼人')) {
    return false
  }
  if (statement1.includes('是好人') && statement2.includes('是狼人')) {
    const subject1 = statement1.split('是')[0].trim()
    const subject2 = statement2.split('是')[0].trim()
    return subject1 === subject2
  }
  if (statement1.includes('已死亡') && statement2.includes('存活')) {
    const subject1 = statement1.split('已')[0].trim()
    const subject2 = statement2.split('存')[0].trim()
    return subject1 === subject2
  }
  return false
}

// 获取玩家知识库
export function getPlayerKnowledgeBase(playerId) {
  return playerKnowledgeBases.get(playerId) || initPlayerKnowledgeBase(playerId)
}

// 清除玩家知识库
export function clearPlayerKnowledgeBase(playerId) {
  playerKnowledgeBases.delete(playerId)
}
