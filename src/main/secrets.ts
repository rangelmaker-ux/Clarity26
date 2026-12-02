import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { ProviderId } from '../shared/types'

const file = (): string => join(app.getPath('userData'), 'keys.bin')

function readAll(): Record<string, string> {
  if (!existsSync(file())) return {}
  try {
    return JSON.parse(readFileSync(file(), 'utf8')) as Record<string, string>
  } catch {
    return {}
  }
}

function writeAll(map: Record<string, string>): void {
  const tmp = file() + '.tmp'
  writeFileSync(tmp, JSON.stringify(map), 'utf8')
  renameSync(tmp, file())
}

export function setKey(provider: ProviderId, key: string): void {
  const map = readAll()
  if (!key.trim()) {
    delete map[provider]
  } else {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Criptografia do sistema indisponível: a chave não foi salva.')
    }
    map[provider] = safeStorage.encryptString(key.trim()).toString('base64')
  }
  writeAll(map)
}

export function getKey(provider: ProviderId): string {
  const enc = readAll()[provider]
  if (!enc) return ''
  try {
    return safeStorage.decryptString(Buffer.from(enc, 'base64'))
  } catch {
    return ''
  }
}

export function hasKey(provider: ProviderId): boolean {
  return Boolean(readAll()[provider])
}
