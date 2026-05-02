/**
 * Supabase 客户端
 * 使用 service_role key 进行服务端操作（绕过 RLS）
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

/**
 * Supabase 数据库操作封装
 */
export const db = {
  // 用户
  users: {
    async findByOpenid(openid: string) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('openid', openid)
        .single()
      if (error && error.code !== 'PGRST116') throw error
      return data
    },

    async create(userData: { openid: string; nickname: string; avatar: string }) {
      const { data, error } = await supabase
        .from('users')
        .insert({
          openid: userData.openid,
          nickname: userData.nickname,
          avatar: userData.avatar,
          level: 1,
          exp: 0,
          coins: 500,
          diamonds: 10,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },

    async findById(id: string) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },

    async update(id: string, updates: Record<string, any>) {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },

    async search(keyword: string, limit = 20) {
      const { data, error } = await supabase
        .from('users')
        .select('id, nickname, avatar, level')
        .or(`nickname.ilike.%${keyword}%,id.eq.${keyword}`)
        .limit(limit)
      if (error) throw error
      return data
    },

    async getStats(id: string) {
      const { data, error } = await supabase
        .from('game_records')
        .select('id, is_win, created_at')
        .eq('user_id', id)
        .order('created_at', { ascending: false })
      if (error) throw error

      const totalGames = data.length
      const totalWins = data.filter(r => r.is_win).length
      const streak = calcStreak(data)

      return { totalGames, totalWins, winStreak: streak, bestStreak: streak }
    },
  },

  // 房间
  rooms: {
    async list(filters?: { status?: string; page?: number; limit?: number }) {
      const { page = 1, limit = 20, status } = filters || {}
      let query = supabase
        .from('rooms')
        .select('*, host:user_hosts(id, nickname, avatar)', { count: 'exact' })
        .eq('is_deleted', false)

      if (status) query = query.eq('status', status)

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range((page - 1) * limit, page * limit - 1)
      if (error) throw error
      return { data, total: count || 0 }
    },

    async findById(id: string) {
      const { data, error } = await supabase
        .from('rooms')
        .select(`
          *,
          host:host_user_id(id, nickname, avatar),
          players:room_players(*, user:user_id(id, nickname, avatar, level))
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },

    async create(roomData: {
      name: string
      hostUserId: string
      maxPlayers: number
      puzzleId?: number
      isPrivate?: boolean
      password?: string
    }) {
      const { data, error } = await supabase
        .from('rooms')
        .insert({
          name: roomData.name,
          host_user_id: roomData.hostUserId,
          max_players: roomData.maxPlayers,
          puzzle_id: roomData.puzzleId,
          is_private: roomData.isPrivate || false,
          password: roomData.password,
          status: 'waiting',
        })
        .select()
        .single()
      if (error) throw error

      // 房主自动加入房间
      await supabase.from('room_players').insert({
        room_id: data.id,
        user_id: roomData.hostUserId,
        is_host: true,
        is_ready: true,
      })

      return data
    },

    async update(id: string, updates: Record<string, any>) {
      const { data, error } = await supabase
        .from('rooms')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },

    async join(roomId: string, userId: string, password?: string) {
      // 检查房间状态
      const room = await this.findById(roomId)
      if (room.status !== 'waiting') throw new Error('游戏已开始')
      if (room.is_private && room.password !== password) throw new Error('密码错误')

      // 检查人数
      const { count } = await supabase
        .from('room_players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', roomId)
      if (count && count >= room.max_players) throw new Error('房间已满')

      // 加入
      const { data, error } = await supabase
        .from('room_players')
        .insert({ room_id: roomId, user_id: userId, is_host: false, is_ready: false })
        .select()
        .single()
      if (error) throw error
      return data
    },

    async leave(roomId: string, userId: string) {
      const { error } = await supabase
        .from('room_players')
        .delete()
        .eq('room_id', roomId)
        .eq('user_id', userId)
      if (error) throw error
    },

    async kickPlayer(roomId: string, userId: string) {
      await this.leave(roomId, userId)
    },
  },

  // 题目
  puzzles: {
    async list(filters?: { category?: string; difficulty?: number; page?: number; limit?: number }) {
      const { page = 1, limit = 20, category, difficulty } = filters || {}
      let query = supabase
        .from('puzzles')
        .select('*', { count: 'exact' })

      if (category) query = query.eq('category', category)
      if (difficulty) query = query.eq('difficulty', difficulty)

      const { data, error, count } = await query
        .order('id', { ascending: true })
        .range((page - 1) * limit, page * limit - 1)
      if (error) throw error
      return { data, total: count || 0 }
    },

    async findById(id: number) {
      const { data, error } = await supabase
        .from('puzzles')
        .select('*')
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },

    async getDaily() {
      const today = new Date().toISOString().split('T')[0]
      const { data, error } = await supabase
        .from('daily_challenges')
        .select('puzzle:puzzle_id(*)')
        .eq('date', today)
        .single()
      if (error) throw error
      return (data as any).puzzle
    },

    async getFavorites(userId: string) {
      const { data, error } = await supabase
        .from('puzzle_favorites')
        .select('puzzle:puzzle_id(*)')
        .eq('user_id', userId)
      if (error) throw error
      return data.map((d: any) => d.puzzle)
    },

    async toggleFavorite(userId: string, puzzleId: number) {
      const { data: existing } = await supabase
        .from('puzzle_favorites')
        .select('id')
        .eq('user_id', userId)
        .eq('puzzle_id', puzzleId)
        .single()

      if (existing) {
        await supabase.from('puzzle_favorites').delete().eq('id', existing.id)
        return false
      } else {
        await supabase.from('puzzle_favorites').insert({ user_id: userId, puzzle_id: puzzleId })
        return true
      }
    },
  },

  // 游戏记录
  games: {
    async createRecord(data: {
      userId: string
      puzzleId: number
      roomId?: string
      isWin: boolean
      questionsCount: number
      hintsUsed: number
      duration: number
    }) {
      const { data: record, error } = await supabase
        .from('game_records')
        .insert({
          user_id: data.userId,
          puzzle_id: data.puzzleId,
          room_id: data.roomId,
          is_win: data.isWin,
          questions_count: data.questionsCount,
          hints_used: data.hintsUsed,
          duration: data.duration,
        })
        .select()
        .single()
      if (error) throw error

      // 更新用户经验
      const expGain = data.isWin ? 50 : 10
      await supabase.rpc('add_user_exp', { uid: data.userId, exp_amount: expGain })

      return record
    },

    async getUserRecords(userId: string, limit = 20) {
      const { data, error } = await supabase
        .from('game_records')
        .select('*, puzzle:puzzle_id(title, category, difficulty)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    },
  },

  // 签到
  checkin: {
    async record(userId: string) {
      const today = new Date().toISOString().split('T')[0]

      // 检查今日是否已签到
      const { data: existing } = await supabase
        .from('checkin_records')
        .select('id')
        .eq('user_id', userId)
        .eq('date', today)
        .single()

      if (existing) throw new Error('今日已签到')

      // 获取连续签到天数
      const { data: recentCheckins } = await supabase
        .from('checkin_records')
        .select('date')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(30)

      const streak = calcCheckinStreak(recentCheckins || [])
      const coinsReward = Math.min(50 + streak * 10, 200) // 签到奖励递增，上限200

      // 记录签到
      const { data, error } = await supabase
        .from('checkin_records')
        .insert({ user_id: userId, date: today, streak: streak + 1 })
        .select()
        .single()
      if (error) throw error

      // 发放奖励
      await supabase.rpc('add_user_coins', { uid: userId, amount: coinsReward })

      return { record: data, streak: streak + 1, coinsReward }
    },

    async getRecords(userId: string) {
      const { data, error } = await supabase
        .from('checkin_records')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(30)
      if (error) throw error
      return data
    },
  },

  // 好友
  friends: {
    async list(userId: string) {
      const { data, error } = await supabase
        .from('friendships')
        .select(`
          friend:friend_id(id, nickname, avatar, level, is_online, last_active_at)
        `)
        .eq('user_id', userId)
      if (error) throw error
      return data.map((d: any) => d.friend)
    },

    async add(userId: string, friendId: string) {
      // 检查是否已是好友
      const { data: existing } = await supabase
        .from('friendships')
        .select('id')
        .eq('user_id', userId)
        .eq('friend_id', friendId)
        .single()

      if (existing) throw new Error('已是好友')

      // 双向添加
      await supabase.from('friendships').insert([
        { user_id: userId, friend_id: friendId },
        { user_id: friendId, friend_id: userId },
      ])
    },

    async remove(userId: string, friendId: string) {
      await supabase
        .from('friendships')
        .delete()
        .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`)
    },
  },

  // 商城
  shop: {
    async getProducts(category?: string) {
      let query = supabase.from('shop_items').select('*')
      if (category) query = query.eq('category', category)
      const { data, error } = await query.order('price', { ascending: true })
      if (error) throw error
      return data
    },

    async purchase(userId: string, itemId: number) {
      const { data: item, error: itemError } = await supabase
        .from('shop_items')
        .select('*')
        .eq('id', itemId)
        .single()
      if (itemError) throw new Error('商品不存在')

      const { data: user } = await supabase
        .from('users')
        .select('coins, diamonds')
        .eq('id', userId)
        .single()

      if (!user) throw new Error('用户不存在')

      const currency = (item.currency_type || 'coins') as 'coins' | 'diamonds'
      if (user[currency] < item.price) throw new Error('余额不足')

      // 扣款
      await supabase.rpc(`deduct_user_${currency}`, { uid: userId, amount: item.price })

      // 添加物品
      const { data, error } = await supabase
        .from('user_items')
        .insert({ user_id: userId, item_id: itemId })
        .select()
        .single()
      if (error) throw error

      return { item: data, remaining: user[currency] - item.price }
    },

    async getMyItems(userId: string) {
      const { data, error } = await supabase
        .from('user_items')
        .select('*, item:item_id(*)')
        .eq('user_id', userId)
      if (error) throw error
      return data
    },
  },

  // 排行榜
  leaderboard: {
    async get(type: 'level' | 'coins' | 'wins' | 'streak', limit = 50) {
      let query: any

      switch (type) {
        case 'level':
          query = supabase.from('users').select('id, nickname, avatar, level as value').order('level', { ascending: false })
          break
        case 'coins':
          query = supabase.from('users').select('id, nickname, avatar, coins as value').order('coins', { ascending: false })
          break
        case 'wins':
          query = supabase.rpc('get_wins_leaderboard', { limit_count: limit })
          break
        case 'streak':
          query = supabase.rpc('get_streak_leaderboard', { limit_count: limit })
          break
      }

      const { data, error } = await query.limit(limit)
      if (error) throw error
      return data
    },

    async getMyRank(userId: string, type: 'level' | 'coins' | 'wins' | 'streak') {
      const { data, error } = await supabase.rpc(`get_my_${type}_rank`, { uid: userId })
      if (error) throw error
      return data
    },
  },
}

// 辅助函数
function calcStreak(records: any[]): number {
  let streak = 0
  let currentDate = new Date()
  
  for (const record of records) {
    const recordDate = new Date(record.created_at).toDateString()
    if (recordDate === currentDate.toDateString()) {
      if (record.is_win) streak++
      currentDate.setDate(currentDate.getDate() - 1)
    } else {
      break
    }
  }
  
  return streak
}

function calcCheckinStreak(records: any[]): number {
  let streak = 0
  let expectedDate = new Date()
  expectedDate.setDate(expectedDate.getDate() - 1)

  for (const record of records) {
    const recordDate = new Date(record.date).toDateString()
    if (recordDate === expectedDate.toDateString()) {
      streak++
      expectedDate.setDate(expectedDate.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}
