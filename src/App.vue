<template>
  <div class="app-container" :class="{ 'night-mode': currentPhase === 'night' }">
    <!-- 顶部游戏阶段显示 -->
    <div class="phase-indicator">
      <div class="phase-content">
        <div class="phase-icon">{{ phaseIcon }}</div>
        <h2>{{ phaseText }}</h2>
        <div class="phase-progress">
          <span class="progress-dot" v-for="i in 3" :key="i"></span>
        </div>
      </div>
    </div>

    <!-- 游戏主界面 -->
    <div class="game-main">
      <!-- 左侧关键事件 -->
      <div class="left-panel">
        <h3>关键事件</h3>
        <div class="event-content">
          <div v-if="!gameStarted" class="event-item">
            游戏未开始
          </div>
          <div v-else v-for="event in gameEvents" :key="event.id" class="event-item">
            {{ event.content }}
          </div>
        </div>
      </div>

      <!-- 中间游戏区域 -->
      <div class="center-panel">
        <!-- 游戏信息区域 -->
        <div class="game-info" v-if="gameStarted">
          <!-- 发言区域 -->
          <div class="speech-panel" v-if="currentPhase === 'speech'">
            <div class="panel-header">
              <h3>发言</h3>
            </div>
            <div class="panel-content">
              <p class="speaker">{{ speakingPlayerName }}:</p>
              <p class="speech-text">{{ currentSpeech }}</p>
              <div class="speech-timer">
                {{ speechTimer }}s
              </div>
            </div>
            <!-- AI推理过程 -->
            <div class="reasoning-content" v-if="showReasoning && (currentKnowledge || currentReasoning || currentConclusion)">
              <div class="reasoning-section" v-if="currentKnowledge">
                <h4>【知识】</h4>
                <p>{{ currentKnowledge }}</p>
              </div>
              <div class="reasoning-section" v-if="currentReasoning">
                <h4>【推理】</h4>
                <p>{{ currentReasoning }}</p>
              </div>
              <div class="reasoning-section" v-if="currentConclusion">
                <h4>【结论】</h4>
                <p>{{ currentConclusion }}</p>
              </div>
            </div>
          </div>

          <!-- 投票结果区域 -->
          <div class="vote-panel" v-if="currentPhase === 'vote'">
            <div class="panel-header">
              <h3>投票结果</h3>
            </div>
            <div class="panel-content">
              <div class="vote-results">
                <div
                  v-for="player in players"
                  :key="`vote-${player.id}`"
                  class="vote-result-item"
                  :class="{ 'high-votes': player.votes > 0 }"
                >
                  <span>{{ player.name }}:</span>
                  <div class="vote-count-container">
                    <span class="vote-count">{{ player.votes }}</span>
                    <div class="vote-bars">
                      <div class="vote-bar" :style="{ width: `${(player.votes / Math.max(...players.map(p => p.votes), 1)) * 100}%` }"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 夜间行动区域 -->
          <div class="night-panel" v-if="currentPhase === 'night'">
            <div class="panel-header">
              <h3>夜间行动</h3>
            </div>
            <div class="panel-content">
              <p class="night-action-text">{{ nightActionText }}</p>
              <!-- AI思考过程 -->
              <div class="ai-thinking" v-if="currentNightThinking">
                <h4>{{ thinkingPlayerName }}的思考:</h4>
                <div class="thinking-content">
                  <p class="thinking-text">{{ currentNightThinking }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- 游戏未开始 -->
          <div class="game-not-started" v-else>
            <div class="start-game-content">
              <div class="game-icon">🐺</div>
              <h2>AI狼人杀游戏</h2>
              <p>点击下方按钮开始游戏</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧玩家信息 -->
      <div class="right-panel">
        <h3>玩家信息</h3>
        <div class="players-container">
          <div
            v-for="player in players"
            :key="player.id"
            class="player-card"
            :class="{
              'dead': !player.isAlive,
              'werewolf': player.role === 'werewolf',
              'villager': player.role === 'villager',
              'prophet': player.role === 'prophet',
              'witch': player.role === 'witch',
              'guard': player.role === 'guard',
              'speaking': speakingPlayer === player.id,
              'voted': votedPlayers.includes(player.id),
              'thinking': thinkingPlayer === player.id
            }"
          >
            <div class="player-avatar">
              <div class="avatar-icon" :class="player.role">
                {{ roleIcon[player.role] }}
              </div>
              <div class="player-status" v-if="!player.isAlive">
                <span class="status-icon">☠️</span>
              </div>
              <div class="player-thinking" v-if="thinkingPlayer === player.id">
                <div class="thinking-bubbles">
                  <span class="bubble"></span>
                  <span class="bubble"></span>
                  <span class="bubble"></span>
                </div>
              </div>
            </div>
            <div class="player-info">
              <h3>{{ player.name }}</h3>
              <p class="player-role" v-if="showRoles">
                {{ roleText[player.role] }}
                <span class="role-camp">({{ campText[player.camp] }})</span>
              </p>
              <p class="player-status-text" v-if="!player.isAlive">
                {{ player.deathReason || '已死亡' }}
              </p>
            </div>
            <div class="player-votes" v-if="currentPhase === 'vote'">
              <span class="vote-count">{{ player.votes }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部控制按钮 -->
    <div class="bottom-controls">
      <button @click="startGame" v-if="!gameStarted" class="control-btn start-btn">开始游戏</button>
      <button @click="restartGame" v-else class="control-btn restart-btn">重新开始</button>
      <button @click="togglePause" v-if="gameStarted" class="control-btn pause-btn">
        {{ isPaused ? '继续' : '暂停' }}
      </button>
      <button @click="showRules = !showRules" class="control-btn rules-btn">游戏规则</button>
      <button @click="showSettings = !showSettings" class="control-btn settings-btn">设置</button>
    </div>

    <!-- 游戏规则面板 -->
    <div class="rules-modal" v-if="showRules">
      <div class="rules-content">
        <button class="close-button" @click="showRules = false">×</button>
        <h2>狼人杀游戏规则</h2>
        <div class="rules-section">
          <h3>🎭 角色介绍</h3>
          <div class="role-list">
            <div class="role-item werewolf-role">
              <div class="role-header">
                <h4>狼人</h4>
                <span class="role-tag werewolf-tag">狼人阵营</span>
              </div>
              <p>每晚可以与其他狼人一起讨论并杀死一名玩家。</p>
              <p class="role-tip">💡 技巧：伪装成好人，误导其他玩家，保护自己和同伴。</p>
            </div>
            <div class="role-item villager-role">
              <div class="role-header">
                <h4>村民</h4>
                <span class="role-tag villager-tag">好人阵营</span>
              </div>
              <p>没有特殊能力，通过发言和投票找出狼人。</p>
              <p class="role-tip">💡 技巧：分析其他玩家的发言，找出狼人的线索，与好人阵营合作。</p>
            </div>
            <div class="role-item prophet-role">
              <div class="role-header">
                <h4>预言家</h4>
                <span class="role-tag villager-tag">好人阵营</span>
              </div>
              <p>每晚可以查验一名玩家的身份，得知其是狼人还是好人。</p>
              <p class="role-tip">💡 技巧：尽快表明身份，分享查验结果，引导好人投票。</p>
            </div>
            <div class="role-item witch-role">
              <div class="role-header">
                <h4>女巫</h4>
                <span class="role-tag villager-tag">好人阵营</span>
              </div>
              <p>拥有一瓶解药和一瓶毒药，每晚可以使用其中一瓶。解药可以救回一名被狼人杀死的玩家，毒药可以毒死一名玩家。</p>
              <p class="role-tip">💡 技巧：谨慎使用药水，保护关键角色，毒死可疑的狼人。</p>
            </div>
            <div class="role-item guard-role">
              <div class="role-header">
                <h4>守卫</h4>
                <span class="role-tag villager-tag">好人阵营</span>
              </div>
              <p>每晚可以守护一名玩家，防止其被狼人杀死。不能连续两晚守护同一名玩家。</p>
              <p class="role-tip">💡 技巧：守护关键角色，如预言家或女巫，避免他们被狼人杀害。</p>
            </div>
          </div>
        </div>
        <div class="rules-section">
          <h3>🔄 游戏流程</h3>
          <ol class="flow-list">
            <li class="flow-item night-flow">
              <strong>天黑</strong>
              <p>所有玩家执行闭眼动画，狼人阵营进行目标选择（包含内部讨论机制），特殊角色按规则依次执行夜间行动：</p>
              <ul class="sub-flow">
                <li>狼人：选择一名玩家杀害</li>
                <li>预言家：选择一名玩家查验身份</li>
                <li>女巫：决定是否使用药水</li>
                <li>守卫：选择一名玩家守护</li>
              </ul>
            </li>
            <li class="flow-item day-flow">
              <strong>天亮</strong>
              <p>执行天亮转场动画，公布夜晚死亡信息，清晰展示被杀死、被毒死、被处决等不同死亡状态及原因。</p>
            </li>
            <li class="flow-item speech-flow">
              <strong>发言</strong>
              <p>按照预设规则顺序（如从死者身边开始、顺时针或逆时针）进行AI玩家发言讨论，展示发言者标识、发言内容及发言时长控制。</p>
            </li>
            <li class="flow-item vote-flow">
              <strong>投票</strong>
              <p>实现玩家投票放逐环节，包含投票动画、实时票数统计及最终结果展示。</p>
            </li>
            <li class="flow-item">
              <strong>重复</strong>
              <p>重复上述流程，直到某一阵营获胜。</p>
            </li>
          </ol>
        </div>
        <div class="rules-section">
          <h3>🏆 胜利条件</h3>
          <ul class="win-conditions">
            <li class="win-item werewolf-win">
              <strong>狼人阵营</strong>
              <p>杀光所有好人，或使狼人数量大于等于好人数量。</p>
            </li>
            <li class="win-item villager-win">
              <strong>好人阵营</strong>
              <p>找出并放逐所有狼人。</p>
            </li>
          </ul>
        </div>
        <div class="rules-section">
          <h3>📖 特殊规则</h3>
          <ul class="special-rules">
            <li>如果狼人夜晚杀害的玩家被女巫救起，则为平安夜。</li>
            <li>如果狼人夜晚杀害的玩家被守卫守护，则为平安夜。</li>
            <li>如果同一玩家同时被狼人杀害和女巫毒死，则该玩家死亡，显示为被毒死。</li>
            <li>投票时如果出现平票，则进行再次投票，若仍平票则无人被放逐。</li>
            <li>预言家、女巫、守卫等神民角色属于好人阵营。</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- 暂停面板 -->
    <div class="pause-modal" v-if="isPaused && gameStarted">
      <div class="pause-content">
        <h2>游戏暂停</h2>
        <p>当前游戏状态已保存</p>
        <button @click="togglePause" class="resume-btn">继续游戏</button>
      </div>
    </div>

    <!-- 设置面板 -->
    <div class="settings-modal" v-if="showSettings">
      <div class="settings-content">
        <button class="close-button" @click="showSettings = false">×</button>
        <h2>游戏设置</h2>
        <div class="settings-section">
          <h3>游戏配置</h3>
          <div class="setting-item">
            <label>发言时间:</label>
            <input type="number" v-model.number="speechTime" min="1" max="10" />
            <span class="setting-unit">秒</span>
          </div>
          <div class="setting-item">
            <label>夜间行动时间:</label>
            <input type="number" v-model.number="nightActionTime" min="1" max="10" />
            <span class="setting-unit">秒</span>
          </div>
          <div class="setting-item">
            <label>显示角色:</label>
            <input type="checkbox" v-model="showRoles" />
          </div>
          <div class="setting-item">
            <label>显示推理过程:</label>
            <input type="checkbox" v-model="showReasoning" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { initGame, startNight, startDay, startSpeech, startVote, checkWinCondition } from './game/gameLogic.js'
import { fetchAISpeech, fetchAIDecision, getPlayerKnowledgeBase, clearPlayerKnowledgeBase } from './ai/aiService.js'

export default {
  name: 'App',
  setup() {
    // 游戏状态
    const gameStarted = ref(false)
    const isPaused = ref(false)
    const showRules = ref(false)
    const showSettings = ref(false)
    const showRoles = ref(true) // 观察者模式，默认显示所有角色
    
    // 游戏数据
    const players = ref([])
    const currentPhase = ref('day') // day, night, speech, vote
    const day = ref(1)
    const speakingPlayer = ref(null)
    const speakingPlayerName = ref('')
    const thinkingPlayer = ref(null)
    const thinkingPlayerName = ref('')
    const currentSpeech = ref('')
    const currentKnowledge = ref('')
    const currentReasoning = ref('')
    const currentConclusion = ref('')
    const currentNightThinking = ref('')
    const speechTimer = ref(0)
    const speechTime = ref(3) // 发言时间设置
    const nightActionTime = ref(3) // 夜间行动时间设置
    const votedPlayers = ref([])
    const nightActionText = ref('')
    const gameHistory = ref([]) // 游戏历史记录
    const gameEvents = ref([]) // 关键事件记录
    const showReasoning = ref(true) // 是否显示推理过程
    
    // 计算属性
    const phaseText = computed(() => {
      const phaseMap = {
        day: `第 ${day.value} 天 - 天亮`,
        night: `第 ${day.value} 天 - 天黑`,
        speech: `第 ${day.value} 天 - 发言`,
        vote: `第 ${day.value} 天 - 投票`
      }
      return phaseMap[currentPhase.value]
    })
    
    const phaseIcon = computed(() => {
      const iconMap = {
        day: '☀️',
        night: '🌙',
        speech: '💬',
        vote: '🗳️'
      }
      return iconMap[currentPhase.value]
    })
    
    const alivePlayersCount = computed(() => {
      return players.value.filter(p => p.isAlive).length
    })
    
    const werewolfCount = computed(() => {
      return players.value.filter(p => p.camp === 'werewolf' && p.isAlive).length
    })
    
    const villagerCount = computed(() => {
      return players.value.filter(p => p.camp === 'villager' && p.isAlive).length
    })
    
    const roleText = {
      werewolf: '狼人',
      villager: '村民',
      prophet: '预言家',
      witch: '女巫',
      guard: '守卫'
    }
    
    const roleIcon = {
      werewolf: '🐺',
      villager: '👤',
      prophet: '🔮',
      witch: '🧙‍♀️',
      guard: '🛡️'
    }
    
    const campText = {
      werewolf: '狼人阵营',
      villager: '好人阵营'
    }
    
    // 游戏控制方法
    const startGame = () => {
      console.log('开始游戏')
      // 清除之前的知识库
      players.value.forEach(player => {
        clearPlayerKnowledgeBase(player.id)
      })
      // 初始化游戏
      const gameData = initGame()
      players.value = gameData.players
      currentPhase.value = 'night'
      gameStarted.value = true
      isPaused.value = false
      gameHistory.value = [] // 重置游戏历史
      gameEvents.value = [] // 重置游戏事件
      
      // 添加初始事件
      gameEvents.value.push({
        id: Date.now(),
        content: '游戏开始，角色分配完成'
      })
      
      startGameLoop()
    }
    
    const restartGame = () => {
      console.log('重新开始游戏')
      startGame()
    }
    
    const togglePause = () => {
      isPaused.value = !isPaused.value
    }
    
    // 游戏主循环
    const startGameLoop = async () => {
      while (gameStarted.value && !isPaused.value) {
        switch (currentPhase.value) {
          case 'night':
            await handleNightPhase()
            break
          case 'day':
            await handleDayPhase()
            break
          case 'speech':
            await handleSpeechPhase()
            break
          case 'vote':
            await handleVotePhase()
            break
        }
      }
    }
    
    // 处理夜间阶段
    const handleNightPhase = async () => {
      console.log('夜间阶段开始')
      
      // 狼人行动
      nightActionText.value = '狼人正在行动...'
      
      // 获取狼人玩家
      const werewolves = players.value.filter(p => p.role === 'werewolf' && p.isAlive)
      
      // 显示狼人思考过程并使用AI决策
      for (const werewolf of werewolves) {
        thinkingPlayer.value = werewolf.id
        thinkingPlayerName.value = werewolf.name
        currentNightThinking.value = `${werewolf.name}正在思考今晚的目标...`
        
        // 等待动画效果
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 使用AI决策选择目标
        try {
          // 构建狼人目标选择的提示
          const targetPlayers = players.value.filter(p => p.isAlive && p.camp !== 'werewolf')
          if (targetPlayers.length > 0) {
            // 使用AI决策
            const aiResult = await fetchAIDecision(
              werewolf, 
              players.value, 
              'night', 
              day.value, 
              gameHistory.value
            )
            
            // 显示AI的知识
            if (aiResult.knowledge) {
              currentNightThinking.value = `${werewolf.name}：${aiResult.knowledge}`
              await new Promise(resolve => setTimeout(resolve, 2000))
            }
            
            // 显示AI的推理过程
            if (aiResult.reasoning) {
              currentNightThinking.value = `${werewolf.name}：${aiResult.reasoning}`
              await new Promise(resolve => setTimeout(resolve, 3000))
            }
            
            // 执行狼人行动
            const targetPlayer = players.value.find(p => p.id === aiResult.decision)
            if (targetPlayer) {
              targetPlayer.isAlive = false
              targetPlayer.deathReason = '被狼人杀害'
              targetPlayer.deathPhase = day.value
              
              // 显示AI的结论
              if (aiResult.conclusion) {
                currentNightThinking.value = `${werewolf.name}：${aiResult.conclusion}`
              } else {
                currentNightThinking.value = `${werewolf.name}：我决定杀害${targetPlayer.name}`
              }
            }
          }
        } catch (error) {
          console.error('狼人AI决策失败:', error)
          currentNightThinking.value = `${werewolf.name}：我需要选择一个目标...`
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      // 预言家行动
      const prophet = players.value.find(p => p.role === 'prophet' && p.isAlive)
      if (prophet) {
        nightActionText.value = '预言家正在行动...'
        thinkingPlayer.value = prophet.id
        thinkingPlayerName.value = prophet.name
        currentNightThinking.value = `${prophet.name}正在查验玩家身份...`
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 使用AI决策
        try {
          const aiResult = await fetchAIDecision(
            prophet, 
            players.value, 
            'prophet', 
            day.value, 
            gameHistory.value
          )
          
          // 显示AI的知识
          if (aiResult.knowledge) {
            currentNightThinking.value = `${prophet.name}：${aiResult.knowledge}`
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
          
          // 显示AI的推理过程
          if (aiResult.reasoning) {
            currentNightThinking.value = `${prophet.name}：${aiResult.reasoning}`
            await new Promise(resolve => setTimeout(resolve, 3000))
          }
          
          // 执行预言家行动
          const targetPlayer = players.value.find(p => p.id === aiResult.decision)
          if (targetPlayer) {
            prophet.checkedPlayers.push(targetPlayer.id)
            
            // 显示AI的结论
            if (aiResult.conclusion) {
              currentNightThinking.value = `${prophet.name}：${aiResult.conclusion}`
            } else {
              currentNightThinking.value = `${prophet.name}：我查验了${targetPlayer.name}，他是${targetPlayer.camp === 'werewolf' ? '狼人' : '好人'}`
            }
          }
        } catch (error) {
          console.error('预言家AI决策失败:', error)
          currentNightThinking.value = `${prophet.name}：我查验了一名玩家...`
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      // 女巫行动
      const witch = players.value.find(p => p.role === 'witch' && p.isAlive)
      if (witch) {
        nightActionText.value = '女巫正在行动...'
        thinkingPlayer.value = witch.id
        thinkingPlayerName.value = witch.name
        currentNightThinking.value = `${witch.name}正在决定是否使用药水...`
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 使用AI决策
        try {
          const aiResult = await fetchAIDecision(
            witch, 
            players.value, 
            'witch', 
            day.value, 
            gameHistory.value
          )
          
          // 显示AI的知识
          if (aiResult.knowledge) {
            currentNightThinking.value = `${witch.name}：${aiResult.knowledge}`
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
          
          // 显示AI的推理过程
          if (aiResult.reasoning) {
            currentNightThinking.value = `${witch.name}：${aiResult.reasoning}`
            await new Promise(resolve => setTimeout(resolve, 3000))
          }
          
          // 执行女巫行动
          if (aiResult.decision !== 'none') {
            const targetPlayer = players.value.find(p => p.id === aiResult.decision)
            if (targetPlayer && !witch.hasUsedPotion) {
              // 假设AI决定使用解药
              const deadPlayers = players.value.filter(p => !p.isAlive && p.deathPhase === day.value)
              if (deadPlayers.length > 0) {
                deadPlayers[0].isAlive = true
                deadPlayers[0].deathReason = null
                deadPlayers[0].deathPhase = null
                witch.hasUsedPotion = true
              }
            }
          }
          
          // 显示AI的结论
          if (aiResult.conclusion) {
            currentNightThinking.value = `${witch.name}：${aiResult.conclusion}`
          } else {
            currentNightThinking.value = `${witch.name}：我决定不使用药水...`
          }
        } catch (error) {
          console.error('女巫AI决策失败:', error)
          currentNightThinking.value = `${witch.name}：我决定不使用药水...`
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      // 守卫行动
      const guard = players.value.find(p => p.role === 'guard' && p.isAlive)
      if (guard) {
        nightActionText.value = '守卫正在行动...'
        thinkingPlayer.value = guard.id
        thinkingPlayerName.value = guard.name
        currentNightThinking.value = `${guard.name}正在选择守护目标...`
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // 使用AI决策
        try {
          const aiResult = await fetchAIDecision(
            guard, 
            players.value, 
            'guard', 
            day.value, 
            gameHistory.value
          )
          
          // 显示AI的知识
          if (aiResult.knowledge) {
            currentNightThinking.value = `${guard.name}：${aiResult.knowledge}`
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
          
          // 显示AI的推理过程
          if (aiResult.reasoning) {
            currentNightThinking.value = `${guard.name}：${aiResult.reasoning}`
            await new Promise(resolve => setTimeout(resolve, 3000))
          }
          
          // 执行守卫行动
          const targetPlayer = players.value.find(p => p.id === aiResult.decision)
          if (targetPlayer) {
            guard.guardedPlayer = targetPlayer.id
            
            // 显示AI的结论
            if (aiResult.conclusion) {
              currentNightThinking.value = `${guard.name}：${aiResult.conclusion}`
            } else {
              currentNightThinking.value = `${guard.name}：我决定守护${targetPlayer.name}`
            }
          }
        } catch (error) {
          console.error('守卫AI决策失败:', error)
          currentNightThinking.value = `${guard.name}：我决定守护一名玩家...`
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      // 清除思考状态
      thinkingPlayer.value = null
      thinkingPlayerName.value = ''
      currentNightThinking.value = ''
      
      // 记录夜间行动事件
      const deadPlayers = players.value.filter(p => !p.isAlive && p.deathPhase === day.value)
      if (deadPlayers.length > 0) {
        deadPlayers.forEach(player => {
          gameEvents.value.push({
            id: Date.now() + Math.random(),
            content: `${player.name}被${player.deathReason}`
          })
        })
      } else {
        gameEvents.value.push({
          id: Date.now() + Math.random(),
          content: '平安夜，没有人死亡'
        })
      }
      
      // 等待动画效果
      await new Promise(resolve => setTimeout(resolve, nightActionTime.value * 1000))
      
      currentPhase.value = 'day'
    }
    
    // 处理天亮阶段
    const handleDayPhase = async () => {
      console.log('天亮阶段开始')
      
      // 检查死亡玩家
      const deadPlayers = players.value.filter(p => !p.isAlive && p.deathPhase === day.value)
      
      // 等待动画效果
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // 检查游戏是否结束
      const winResult = checkWinCondition(players.value)
      if (winResult.hasWinner) {
        alert(`${winResult.winner}阵营获胜！`)
        gameStarted.value = false
        return
      }
      
      // 第一晚之后才进入发言阶段
      if (day.value > 1) {
        currentPhase.value = 'speech'
      } else {
        // 第一晚直接进入下一晚
        day.value++
        currentPhase.value = 'night'
      }
    }
    
    // 处理发言阶段
    const handleSpeechPhase = async () => {
      console.log('发言阶段开始')
      
      // 获取存活玩家
      const alivePlayers = players.value.filter(p => p.isAlive)
      
      // 按顺序发言
      for (const player of alivePlayers) {
        speakingPlayer.value = player.id
        speakingPlayerName.value = player.name
        
        // 生成AI发言
        try {
          const speechResult = await fetchAISpeech(player, players.value, currentPhase.value, day.value, gameHistory.value)
          currentSpeech.value = speechResult.speech
          currentKnowledge.value = speechResult.knowledge
          currentReasoning.value = speechResult.reasoning
          currentConclusion.value = speechResult.conclusion
          
          // 记录发言到游戏历史
          gameHistory.value.push({
            type: 'speech',
            playerId: player.id,
            playerName: player.name,
            content: speechResult.speech,
            knowledge: speechResult.knowledge,
            reasoning: speechResult.reasoning,
            conclusion: speechResult.conclusion,
            phase: currentPhase.value,
            day: day.value,
            timestamp: Date.now()
          })
        } catch (error) {
          console.error('AI发言生成失败:', error)
          currentSpeech.value = `${player.name}：我认为...` // 备用发言
          currentKnowledge.value = ''
          currentReasoning.value = ''
          currentConclusion.value = ''
        }
        
        // 发言计时器
        speechTimer.value = speechTime.value // 使用设置的发言时间
        while (speechTimer.value > 0) {
          await new Promise(resolve => setTimeout(resolve, 1000))
          speechTimer.value--
        }
        
        speakingPlayer.value = null
        await new Promise(resolve => setTimeout(resolve, 500))
      }
      
      currentPhase.value = 'vote'
    }
    
    // 处理投票阶段
    const handleVotePhase = async () => {
      console.log('投票阶段开始')
      
      // 重置投票
      players.value.forEach(p => p.votes = 0)
      votedPlayers.value = []
      
      // 获取存活玩家
      const alivePlayers = players.value.filter(p => p.isAlive)
      
      // 玩家投票
      for (const voter of alivePlayers) {
        // 生成AI投票决策
        try {
          const voteTarget = await fetchAIDecision(voter, players.value, currentPhase.value, day.value, gameHistory.value)
          const targetPlayer = players.value.find(p => p.id === voteTarget)
          if (targetPlayer) {
            targetPlayer.votes++
            votedPlayers.value.push(targetPlayer.id)
            
            // 记录投票到游戏历史
            gameHistory.value.push({
              type: 'vote',
              voterId: voter.id,
              voterName: voter.name,
              targetId: targetPlayer.id,
              targetName: targetPlayer.name,
              phase: currentPhase.value,
              day: day.value,
              timestamp: Date.now()
            })
            
            // 投票动画
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        } catch (error) {
          console.error('AI投票决策失败:', error)
          // 随机投票
          const eligibleTargets = alivePlayers.filter(p => p.id !== voter.id)
          if (eligibleTargets.length > 0) {
            const randomTarget = eligibleTargets[Math.floor(Math.random() * eligibleTargets.length)]
            randomTarget.votes++
            votedPlayers.value.push(randomTarget.id)
            
            // 记录投票到游戏历史
            gameHistory.value.push({
              type: 'vote',
              voterId: voter.id,
              voterName: voter.name,
              targetId: randomTarget.id,
              targetName: randomTarget.name,
              phase: currentPhase.value,
              day: day.value,
              timestamp: Date.now()
            })
            
            await new Promise(resolve => setTimeout(resolve, 500))
          }
        }
      }
      
      // 等待投票结果显示
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // 处理投票结果
      const maxVotes = Math.max(...players.value.map(p => p.votes))
      const votedPlayersList = players.value.filter(p => p.votes === maxVotes)
      
      if (votedPlayersList.length === 1) {
        // 放逐玩家
        const votedOutPlayer = votedPlayersList[0]
        votedOutPlayer.isAlive = false
        votedOutPlayer.deathReason = '被投票放逐'
        votedOutPlayer.deathPhase = day.value
        
        // 记录放逐事件
        gameEvents.value.push({
          id: Date.now() + Math.random(),
          content: `${votedOutPlayer.name}被投票放逐，身份是${roleText[votedOutPlayer.role]}`
        })
      } else if (votedPlayersList.length > 1) {
        // 平票情况
        gameEvents.value.push({
          id: Date.now() + Math.random(),
          content: '投票平票，无人被放逐'
        })
      }
      
      // 检查游戏是否结束
      const winResult = checkWinCondition(players.value)
      if (winResult.hasWinner) {
        alert(`${winResult.winner}阵营获胜！`)
        gameStarted.value = false
        return
      }
      
      // 进入下一晚
      day.value++
      currentPhase.value = 'night'
    }
    
    return {
      gameStarted,
      isPaused,
      showRules,
      showSettings,
      showRoles,
      players,
      currentPhase,
      day,
      speakingPlayer,
      speakingPlayerName,
      thinkingPlayer,
      thinkingPlayerName,
      currentSpeech,
      currentKnowledge,
      currentReasoning,
      currentConclusion,
      currentNightThinking,
      speechTimer,
      speechTime,
      nightActionTime,
      votedPlayers,
      nightActionText,
      gameHistory,
      gameEvents,
      showReasoning,
      phaseText,
      phaseIcon,
      alivePlayersCount,
      werewolfCount,
      villagerCount,
      roleText,
      roleIcon,
      campText,
      startGame,
      restartGame,
      togglePause
    }
  }
}
</script>

<style scoped>
/* 全局动画 */
@keyframes vote-pulse {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(162, 155, 254, 0.7); }
  70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(162, 155, 254, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(162, 155, 254, 0); }
}

@keyframes thinking-bubble {
  0%, 100% { transform: translateY(0) scale(0.8); opacity: 0.7; }
  50% { transform: translateY(-10px) scale(1); opacity: 1; }
}

@keyframes phase-transition {
  0% { opacity: 0; transform: translateY(-20px); }
  100% { opacity: 1; transform: translateY(0); }
}

@keyframes twinkle {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}

@keyframes progress-pulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

/* 主容器 */
.app-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #1a1a2e;
  color: #ffffff;
  overflow: hidden;
  position: relative;
  transition: background-color 1s ease;
}

/* 夜间模式 */
.app-container.night-mode {
  background-color: #0a0a1a;
}

.app-container.night-mode::before {
  opacity: 0.8;
}

.app-container:not(.night-mode)::before {
  opacity: 0.3;
}

/* 星空背景 */
.app-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: 
    radial-gradient(2px 2px at 20px 30px, #ffffff, rgba(0,0,0,0)),
    radial-gradient(2px 2px at 40px 70px, #ffffff, rgba(0,0,0,0)),
    radial-gradient(1px 1px at 90px 40px, #ffffff, rgba(0,0,0,0)),
    radial-gradient(1px 1px at 130px 80px, #ffffff, rgba(0,0,0,0)),
    radial-gradient(2px 2px at 160px 120px, #ffffff, rgba(0,0,0,0)),
    radial-gradient(1px 1px at 200px 160px, #ffffff, rgba(0,0,0,0));
  background-repeat: repeat;
  background-size: 200px 200px;
  animation: twinkle 3s infinite;
  z-index: 0;
  opacity: 0.5;
}

/* 顶部游戏阶段显示 */
.phase-indicator {
  position: relative;
  z-index: 1;
  background-color: rgba(10, 10, 26, 0.8);
  border-bottom: 1px solid rgba(162, 155, 254, 0.3);
  padding: 1rem;
  text-align: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.phase-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.phase-content h2 {
  font-size: 1.2rem;
  color: #a29bfe;
  margin: 0;
  text-shadow: 0 0 10px rgba(162, 155, 254, 0.5);
}

.phase-icon {
  font-size: 1.5rem;
  animation: vote-pulse 2s infinite;
}

.phase-progress {
  display: flex;
  gap: 0.5rem;
}

.progress-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #a29bfe;
  animation: progress-pulse 1.5s infinite;
}

.progress-dot:nth-child(2) {
  animation-delay: 0.3s;
}

.progress-dot:nth-child(3) {
  animation-delay: 0.6s;
}

/* 游戏主界面 */
.game-main {
  flex: 1;
  display: flex;
  gap: 1rem;
  padding: 1rem;
  position: relative;
  z-index: 1;
  overflow: auto;
}

/* 左侧关键事件 */
.left-panel {
  width: 250px;
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
}

.left-panel h3 {
  font-size: 1rem;
  color: #a29bfe;
  margin-top: 0;
  margin-bottom: 1rem;
  text-align: center;
  border-bottom: 1px solid rgba(162, 155, 254, 0.3);
  padding-bottom: 0.5rem;
}

.event-content {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.event-item {
  padding: 0.5rem;
  background-color: rgba(162, 155, 254, 0.1);
  border-radius: 4px;
  font-size: 0.8rem;
  line-height: 1.4;
  border-left: 3px solid #a29bfe;
}

/* 中间游戏区域 */
.center-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  position: relative;
}

/* 玩家区域 */
.players-container {
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(2, auto);
  gap: 0.5rem;
  overflow-y: visible;
}

.player-card {
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 8px;
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  transition: all 0.3s ease;
  position: relative;
  border: 1px solid transparent;
  min-height: 100px;
}

.player-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.7);
}

.player-card.dead {
  opacity: 0.5;
  background-color: rgba(15, 52, 96, 0.8);
}

.player-card.speaking {
  border: 2px solid #a29bfe;
  box-shadow: 0 0 15px rgba(162, 155, 254, 0.5);
  animation: vote-pulse 1.5s infinite;
}

.player-card.voted {
  animation: vote-pulse 1s ease-in-out;
}

.player-card.thinking {
  border: 2px solid #f39c12;
  box-shadow: 0 0 15px rgba(243, 156, 18, 0.3);
}

.player-card.werewolf {
  border-top: 3px solid #e74c3c;
}

.player-card.villager {
  border-top: 3px solid #2ecc71;
}

.player-card.prophet {
  border-top: 3px solid #3498db;
}

.player-card.witch {
  border-top: 3px solid #9b59b6;
}

.player-card.guard {
  border-top: 3px solid #f39c12;
}

/* 玩家头像 */
.player-avatar {
  position: relative;
}

.avatar-icon {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  color: white;
  transition: all 0.3s ease;
}

.avatar-icon.werewolf {
  background-color: #e74c3c;
}

.avatar-icon.villager {
  background-color: #2ecc71;
}

.avatar-icon.prophet {
  background-color: #3498db;
}

.avatar-icon.witch {
  background-color: #9b59b6;
}

.avatar-icon.guard {
  background-color: #f39c12;
}

.player-status {
  position: absolute;
  top: -3px;
  right: -3px;
  background-color: #e74c3c;
  border-radius: 50%;
  width: 14px;
  height: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.5rem;
  animation: vote-pulse 2s infinite;
}

.player-thinking {
  position: absolute;
  top: -8px;
  right: -8px;
}

.thinking-bubbles {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.bubble {
  width: 5px;
  height: 5px;
  background-color: #f39c12;
  border-radius: 50%;
  animation: thinking-bubble 1.5s infinite;
}

.bubble:nth-child(2) {
  animation-delay: 0.2s;
}

.bubble:nth-child(3) {
  animation-delay: 0.4s;
}

/* 玩家信息 */
.player-info {
  text-align: center;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.player-info h3 {
  margin: 0 0 0.2rem 0;
  font-size: 0.8rem;
  color: #ffffff;
  text-align: center;
}

.player-role {
  font-size: 0.7rem;
  color: #a29bfe;
  margin: 0 0 0.2rem 0;
  text-align: center;
}

.role-camp {
  font-size: 0.6rem;
  opacity: 0.8;
}

.player-status-text {
  font-size: 0.6rem;
  color: #e74c3c;
  margin: 0;
  text-align: center;
}

.player-votes {
  background-color: #6c5ce7;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: bold;
  animation: vote-pulse 2s infinite;
  margin-top: 0.2rem;
}

/* 游戏信息区域 */
.game-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 面板样式 */
.speech-panel,
.vote-panel,
.night-panel {
  flex: 1;
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
}

.panel-header {
  background-color: rgba(22, 33, 62, 0.8);
  border-bottom: 1px solid rgba(162, 155, 254, 0.3);
  padding: 0.8rem;
  border-radius: 8px 8px 0 0;
}

.panel-header h3 {
  margin: 0;
  font-size: 1rem;
  color: #a29bfe;
  text-align: center;
}

.panel-content {
  flex: 1;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow-y: auto;
}

/* 发言区域 */
.speaker {
  font-weight: bold;
  color: #a29bfe;
  margin: 0;
  font-size: 0.9rem;
}

.speech-text {
  margin: 0;
  line-height: 1.4;
  font-size: 0.9rem;
  flex: 1;
}

.speech-timer {
  text-align: right;
  color: #e74c3c;
  font-weight: bold;
  font-size: 0.8rem;
}

.reasoning-content {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(162, 155, 254, 0.3);
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.reasoning-section {
  animation: phase-transition 0.5s ease-in-out;
}

.reasoning-section h4 {
  color: #a29bfe;
  margin: 0 0 0.3rem 0;
  font-size: 0.8rem;
}

.reasoning-section p {
  font-size: 0.8rem;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.8);
  background-color: rgba(162, 155, 254, 0.1);
  padding: 0.6rem;
  border-radius: 4px;
  border-left: 2px solid #a29bfe;
  margin: 0;
}

/* 投票区域 */
.vote-results {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  overflow-y: auto;
}

.vote-result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.6rem;
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 4px;
  transition: all 0.3s ease;
}

.vote-result-item.high-votes {
  border-left: 3px solid #e74c3c;
  background-color: rgba(231, 76, 60, 0.1);
}

.vote-count-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  max-width: 120px;
}

.vote-count {
  font-weight: bold;
  color: #a29bfe;
  min-width: 16px;
  font-size: 0.8rem;
}

.vote-bars {
  flex: 1;
  height: 6px;
  background-color: rgba(162, 155, 254, 0.2);
  border-radius: 3px;
  overflow: hidden;
}

.vote-bar {
  height: 100%;
  background-color: #a29bfe;
  border-radius: 3px;
  transition: width 0.5s ease-in-out;
  animation: vote-pulse 2s infinite;
}

/* 夜间行动区域 */
.night-action-text {
  font-size: 1rem;
  color: #a29bfe;
  text-align: center;
  margin: 0;
  animation: phase-transition 0.5s ease-in-out;
}

.ai-thinking {
  background-color: rgba(243, 156, 18, 0.1);
  border-radius: 4px;
  padding: 1rem;
  border-left: 3px solid #f39c12;
  animation: phase-transition 0.5s ease-in-out;
  margin-top: 1rem;
}

.ai-thinking h4 {
  color: #f39c12;
  margin: 0 0 0.5rem 0;
  font-size: 0.9rem;
}

.thinking-content {
  background-color: rgba(243, 156, 18, 0.05);
  padding: 0.8rem;
  border-radius: 4px;
}

.thinking-text {
  font-size: 0.85rem;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

/* 游戏未开始 */
.game-not-started {
  flex: 1;
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.start-game-content {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.game-icon {
  font-size: 4rem;
  animation: vote-pulse 2s infinite;
}

.start-game-content h2 {
  font-size: 1.5rem;
  color: #a29bfe;
  margin: 0;
  text-shadow: 0 0 10px rgba(162, 155, 254, 0.5);
}

.start-game-content p {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

/* 右侧内心独白 */
.right-panel {
  flex: 1;
  min-width: 400px;
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
}

.right-panel h3 {
  font-size: 1rem;
  color: #a29bfe;
  margin-top: 0;
  margin-bottom: 1rem;
  text-align: center;
  border-bottom: 1px solid rgba(162, 155, 254, 0.3);
  padding-bottom: 0.5rem;
}

.monologue-content {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.monologue-item {
  padding: 0.8rem;
  background-color: rgba(162, 155, 254, 0.1);
  border-radius: 4px;
  font-size: 0.85rem;
  line-height: 1.4;
  border-left: 3px solid #a29bfe;
}

/* 底部控制按钮 */
.bottom-controls {
  position: relative;
  z-index: 1;
  background-color: rgba(10, 10, 26, 0.8);
  border-top: 1px solid rgba(162, 155, 254, 0.3);
  padding: 1rem;
  display: flex;
  justify-content: center;
  gap: 1rem;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.5);
}

.control-btn {
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 4px;
  font-size: 0.9rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
  min-width: 100px;
}

.control-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
}

.start-btn {
  background-color: #2ecc71;
  color: white;
}

.restart-btn {
  background-color: #f39c12;
  color: white;
}

.pause-btn {
  background-color: #3498db;
  color: white;
}

.rules-btn {
  background-color: #9b59b6;
  color: white;
}

.settings-btn {
  background-color: #6c5ce7;
  color: white;
}

.resume-btn {
  padding: 0.75rem 1.5rem;
  background-color: #a29bfe;
  color: #16213e;
  border: none;
  border-radius: 5px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.resume-btn:hover {
  background-color: #8e44ad;
  color: white;
}

/* 模态框 */
.rules-modal,
.pause-modal,
.settings-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: phase-transition 0.3s ease-in-out;
}

.rules-content,
.pause-content,
.settings-content {
  background-color: rgba(10, 10, 26, 0.95);
  border: 1px solid rgba(162, 155, 254, 0.3);
  border-radius: 8px;
  padding: 2rem;
  max-width: 80vw;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 0 20px rgba(162, 155, 254, 0.5);
  position: relative;
  animation: phase-transition 0.5s ease-in-out;
}

.close-button {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  font-size: 2rem;
  color: #a29bfe;
  cursor: pointer;
  transition: all 0.3s ease;
}

.close-button:hover {
  transform: rotate(90deg);
  color: #e74c3c;
}

.rules-content h2,
.pause-content h2,
.settings-content h2 {
  color: #a29bfe;
  margin-bottom: 1rem;
  text-align: center;
}

/* 规则部分 */
.rules-section {
  margin-bottom: 2rem;
}

.rules-section h3 {
  color: #a29bfe;
  margin-bottom: 1rem;
}

.role-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-top: 1rem;
}

.role-item {
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 8px;
  padding: 1.5rem;
  border: 1px solid transparent;
  transition: all 0.3s ease;
}

.role-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.5);
}

.role-item.werewolf-role {
  border-color: #e74c3c;
  background-color: rgba(231, 76, 60, 0.1);
}

.role-item.villager-role {
  border-color: #2ecc71;
  background-color: rgba(46, 204, 113, 0.1);
}

.role-item.prophet-role {
  border-color: #3498db;
  background-color: rgba(52, 152, 219, 0.1);
}

.role-item.witch-role {
  border-color: #9b59b6;
  background-color: rgba(155, 89, 182, 0.1);
}

.role-item.guard-role {
  border-color: #f39c12;
  background-color: rgba(243, 156, 18, 0.1);
}

.role-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.role-item h4 {
  color: #a29bfe;
  margin: 0;
  font-size: 1.1rem;
}

.role-tag {
  padding: 0.25rem 0.75rem;
  border-radius: 15px;
  font-size: 0.8rem;
  font-weight: bold;
}

.role-tag.werewolf-tag {
  background-color: rgba(231, 76, 60, 0.2);
  color: #e74c3c;
  border: 1px solid #e74c3c;
}

.role-tag.villager-tag {
  background-color: rgba(46, 204, 113, 0.2);
  color: #2ecc71;
  border: 1px solid #2ecc71;
}

.role-item p {
  font-size: 0.9rem;
  line-height: 1.4;
  margin-bottom: 0.75rem;
}

.role-tip {
  font-style: italic;
  color: #a29bfe;
  font-size: 0.85rem !important;
}

.flow-list {
  margin-left: 0;
  padding-left: 0;
  list-style: none;
  margin-top: 1rem;
}

.flow-item {
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1rem;
  border-left: 4px solid transparent;
  transition: all 0.3s ease;
}

.flow-item:hover {
  transform: translateX(10px);
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
}

.flow-item.night-flow {
  border-left-color: #34495e;
  background-color: rgba(52, 73, 94, 0.2);
}

.flow-item.day-flow {
  border-left-color: #f1c40f;
  background-color: rgba(241, 196, 15, 0.1);
}

.flow-item.speech-flow {
  border-left-color: #3498db;
  background-color: rgba(52, 152, 219, 0.1);
}

.flow-item.vote-flow {
  border-left-color: #e74c3c;
  background-color: rgba(231, 76, 60, 0.1);
}

.flow-item strong {
  color: #a29bfe;
  font-size: 1.1rem;
  display: block;
  margin-bottom: 0.5rem;
}

.sub-flow {
  margin-left: 1.5rem;
  margin-top: 0.5rem;
}

.sub-flow li {
  margin-bottom: 0.25rem;
  font-size: 0.9rem;
}

.win-conditions {
  margin-left: 0;
  padding-left: 0;
  list-style: none;
  margin-top: 1rem;
}

.win-item {
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1rem;
  border: 1px solid transparent;
  transition: all 0.3s ease;
}

.win-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.5);
}

.win-item.werewolf-win {
  border-color: #e74c3c;
  background-color: rgba(231, 76, 60, 0.1);
}

.win-item.villager-win {
  border-color: #2ecc71;
  background-color: rgba(46, 204, 113, 0.1);
}

.win-item strong {
  color: #a29bfe;
  font-size: 1.1rem;
  display: block;
  margin-bottom: 0.5rem;
}

.special-rules {
  margin-left: 1.5rem;
  margin-top: 1rem;
}

.special-rules li {
  margin-bottom: 0.75rem;
  line-height: 1.4;
  padding: 0.5rem;
  background-color: rgba(162, 155, 254, 0.1);
  border-radius: 4px;
  border-left: 3px solid #a29bfe;
}

.rules-section ol,
.rules-section ul {
  margin-top: 1rem;
}

.rules-section li {
  margin-bottom: 0.5rem;
  line-height: 1.4;
}

.pause-content {
  text-align: center;
}

.pause-content p {
  margin-bottom: 2rem;
  font-size: 1.1rem;
}

/* 设置面板 */
.settings-section {
  margin-bottom: 1.5rem;
}

.settings-section h3 {
  color: #a29bfe;
  margin-bottom: 1rem;
}

.setting-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
  padding: 0.75rem;
  background-color: rgba(22, 33, 62, 0.8);
  border-radius: 4px;
}

.setting-item label {
  flex: 1;
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
}

.setting-item input[type="number"] {
  width: 80px;
  padding: 0.25rem;
  background-color: rgba(10, 10, 26, 0.8);
  border: 1px solid #a29bfe;
  border-radius: 3px;
  color: white;
  text-align: center;
}

.setting-item input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.setting-unit {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.6);
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .left-panel,
  .right-panel {
    width: 180px;
  }
  
  .players-container {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  }
}

@media (max-width: 992px) {
  .game-main {
    flex-direction: column;
  }
  
  .left-panel,
  .right-panel {
    width: 100%;
    flex-direction: row;
    overflow-x: auto;
  }
  
  .left-panel h3,
  .right-panel h3 {
    white-space: nowrap;
    margin-right: 1rem;
    border-bottom: none;
    border-right: 1px solid rgba(162, 155, 254, 0.3);
    padding-right: 1rem;
    padding-bottom: 0;
  }
  
  .event-content,
  .monologue-content {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }
  
  .event-item,
  .monologue-item {
    white-space: nowrap;
  }
  
  .players-container {
    max-height: 30vh;
  }
}

@media (max-width: 768px) {
  .game-main {
    padding: 0.5rem;
    gap: 0.5rem;
  }
  
  .players-container {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
  
  .player-card {
    padding: 0.8rem;
    gap: 0.5rem;
  }
  
  .bottom-controls {
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  
  .control-btn {
    min-width: 80px;
    padding: 0.5rem;
    font-size: 0.8rem;
  }
  
  .phase-content h2 {
    font-size: 1rem;
  }
  
  .start-game-content h2 {
    font-size: 1.2rem;
  }
  
  .game-icon {
    font-size: 3rem;
  }
}
</style>
