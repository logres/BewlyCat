import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import process from 'node:process'

import { PERSONAL_EDGE_ID } from '../src/constants/personalEdge.ts'
import { isDev, isFirefox, isSafari, log } from './utils.ts'

// Chromium 取 key 摘要的前 16 字节，将十六进制数字映射到 a-p。
function extensionId(bytes: Buffer) {
  return createHash('sha256')
    .update(bytes)
    .digest('hex')
    .slice(0, 32)
    .replace(/[0-9a-f]/g, (digit) => String.fromCharCode(97 + Number.parseInt(digit, 16)))
}

/** 只在本地 Chromium 发行构建中使用个人 OneDrive，开发版与公开产物保持独立。 */
export async function readPersonalEdgeKey(): Promise<string | undefined> {
  if (isDev || isFirefox || isSafari || process.env.CI || process.env.GITHUB_ACTIONS) return

  const root = process.env.OneDriveConsumer || process.env.OneDrive
  if (!root || !isAbsolute(root) || root === process.env.OneDriveCommercial) return

  const directory = join(root, 'BewlyCat')
  let contents: string
  try {
    contents = await readFile(join(directory, 'edge-identity.json'), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' && !existsSync(directory)) return
    throw new Error('无法读取 OneDrive/BewlyCat/edge-identity.json，请先确认个人 OneDrive 已同步。')
  }

  // 不把 JSON 解析异常或身份原文带入构建日志。
  try {
    const identity = JSON.parse(contents.replace(/^\uFEFF/, ''))
    if (
      identity?.schemaVersion === 1 &&
      identity.extensionId === PERSONAL_EDGE_ID &&
      typeof identity.key === 'string'
    ) {
      const bytes = Buffer.from(identity.key, 'base64')
      if (bytes.toString('base64') === identity.key && extensionId(bytes) === PERSONAL_EDGE_ID) {
        log('pre', `个人 Edge ID 已校验 ${PERSONAL_EDGE_ID}，请勿公开分发此构建。`)
        return identity.key
      }
    }
  } catch {
    // 与 ID 不匹配统一处理。
  }
  throw new Error('个人 Edge 身份文件损坏或不匹配，已停止生成扩展。')
}
