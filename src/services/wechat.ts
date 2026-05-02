/**
 * 微信开放平台服务
 * 负责 code2session、access_token 管理
 */
import crypto from 'crypto'

const WECHAT_APPID = process.env.WECHAT_APPID!
const WECHAT_SECRET = process.env.WECHAT_SECRET!

// access_token 缓存
let accessTokenCache: { token: string; expiresAt: number } | null = null

/**
 * 微信 code2session
 * 用 code 换取 openid + session_key
 */
export async function code2Session(code: string): Promise<{
  openid: string
  session_key: string
  unionid?: string
  errcode?: number
  errmsg?: string
}> {
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WECHAT_APPID}&secret=${WECHAT_SECRET}&js_code=${code}&grant_type=authorization_code`
  
  const res = await fetch(url)
  const data: any = await res.json()
  
  if (data.errcode) {
    throw new Error(`微信 code2session 失败: ${data.errmsg}`)
  }
  
  return data
}

/**
 * 获取微信 access_token（服务端调用微信接口用）
 * 有效期 2 小时，自动缓存
 */
export async function getAccessToken(): Promise<string> {
  // 检查缓存
  if (accessTokenCache && Date.now() < accessTokenCache.expiresAt) {
    return accessTokenCache.token
  }

  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${WECHAT_APPID}&secret=${WECHAT_SECRET}`
  
  const res = await fetch(url)
  const data: any = await res.json()
  
  if (data.errcode) {
    throw new Error(`获取 access_token 失败: ${data.errmsg}`)
  }

  // 缓存，提前 5 分钟过期
  accessTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  }

  return data.access_token
}

/**
 * 验证微信数据签名
 * 用于验证用户手机号等敏感数据
 */
export function verifySignature(
  rawData: string,
  signature: string,
  sessionKey: string
): boolean {
  const sha1 = crypto.createHash('sha1')
  sha1.update(rawData + sessionKey)
  return sha1.digest('hex') === signature
}

/**
 * 解密微信敏感数据（如手机号）
 */
export function decryptData(
  encryptedData: string,
  iv: string,
  sessionKey: string
): any {
  const sessionKeyBuffer = Buffer.from(sessionKey, 'base64')
  const encryptedDataBuffer = Buffer.from(encryptedData, 'base64')
  const ivBuffer = Buffer.from(iv, 'base64')

  const decipher = crypto.createDecipheriv('aes-128-cbc', sessionKeyBuffer, ivBuffer)
  decipher.setAutoPadding(true)

  let decoded = decipher.update(encryptedDataBuffer, undefined, 'utf8')
  decoded += decipher.final('utf8')

  return JSON.parse(decoded)
}
