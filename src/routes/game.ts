/**
 * 游戏路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 提交问题（单人模式直接返回答案）
router.post('/:puzzleId/ask', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { question } = req.body
    const puzzleId = Number(req.params.puzzleId)
    
    if (!question) return fail(res, '问题不能为空')

    // 获取题目
    const puzzle = await db.puzzles.findById(puzzleId)
    
    // 简单 AI 判官逻辑（实际项目中可接入大模型）
    const answer = generateAnswer(question, puzzle)
    
    return success(res, { answer, isRelevant: answer !== '无关' })
  } catch (error) {
    return serverError(res, error)
  }
})

// 猜答案
router.post('/:puzzleId/guess', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { answer } = req.body
    const puzzleId = Number(req.params.puzzleId)

    const puzzle = await db.puzzles.findById(puzzleId)
    const isCorrect = checkAnswer(answer, puzzle.answer)

    if (isCorrect) {
      // 记录游戏胜利
      await db.games.createRecord({
        userId: req.userId!,
        puzzleId,
        isWin: true,
        questionsCount: 0,
        hintsUsed: 0,
        duration: 0,
      })
    }

    return success(res, {
      isCorrect,
      correctAnswer: isCorrect ? puzzle.answer : undefined,
    })
  } catch (error) {
    return serverError(res, error)
  }
})

// 使用提示
router.post('/:puzzleId/hint', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const puzzleId = Number(req.params.puzzleId)
    const puzzle = await db.puzzles.findById(puzzleId)
    
    // 返回已解锁的提示数量（由前端管理）
    return success(res, { hints: puzzle.hints || [] })
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取游戏记录
router.get('/record/:gameId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const records = await db.games.getUserRecords(req.userId!)
    return success(res, records)
  } catch (error) {
    return serverError(res, error)
  }
})

// AI 判官：生成回答
function generateAnswer(question: string, puzzle: any): string {
  const q = question.toLowerCase()
  
  // 匹配题目关键词
  const keywords = extractKeywords(puzzle)
  
  for (const keyword of keywords) {
    if (q.includes(keyword)) {
      return '是'
    }
  }

  // 默认随机回答
  const answers = ['是', '否', '无关']
  return answers[Math.floor(Math.random() * answers.length)]
}

// 提取关键词
function extractKeywords(puzzle: any): string[] {
  const text = `${puzzle.soup} ${puzzle.answer}`.toLowerCase()
  const keywords: string[] = []

  // 从答案中提取关键词
  const patterns = [
    /她是个(.+?)[，。]/,
    /他是(.+?)[，。]/,
    /因为(.+?)[，。]/,
    /实际上(.+?)[，。]/,
    /真相是(.+?)[，。]/,
  ]

  for (const pattern of patterns) {
    const match = puzzle.answer.match(pattern)
    if (match) {
      keywords.push(match[1].trim())
    }
  }

  return keywords
}

// 检查答案是否正确
function checkAnswer(userAnswer: string, correctAnswer: string): boolean {
  const normalize = (s: string) => s
    .toLowerCase()
    .replace(/[，。！？、\s]/g, '')
    .replace(/[,.!?]/g, '')

  const normalized = normalize(userAnswer)
  const correct = normalize(correctAnswer)

  // 完全匹配
  if (normalized === correct) return true

  // 包含关键信息
  const keyPhrases = correct.match(/[\u4e00-\u9fa5]{2,}/g) || []
  let matchCount = 0
  
  for (const phrase of keyPhrases) {
    if (normalized.includes(phrase)) {
      matchCount++
    }
  }

  // 匹配超过 60% 的关键信息就算对
  return matchCount >= Math.ceil(keyPhrases.length * 0.6)
}

export default router
