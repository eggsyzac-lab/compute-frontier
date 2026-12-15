import { Preferences } from '@capacitor/preferences'
import { catalog, contracts, rivals, roles, sizes, technologies, traitEffect } from './sim/data'
import type { GameState, ModelConfig, Scores, Staff } from './sim/types'

export type Save = {
  state: GameState
  speed: 0 | 1 | 2 | 5
  audio: boolean
}

type Snapshot = Save & { version: number; savedAt: number }

const key = 'compute-frontier.save.v1'
const version = 1
let latestTime = 0
let pending = Promise.resolve(true)

const range = (n: number, low = 0, high = 100) => Number.isFinite(n) && n >= low && n <= high
const integer = (n: number, low = 0, high = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= low && n <= high
const text = (s: string, max = 100) => typeof s === 'string' && s.length <= max && !!s.trim()
const has = (table: object, k: string) =>
  typeof k === 'string' && Object.prototype.hasOwnProperty.call(table, k)
const record = (o: unknown) => o !== null && typeof o === 'object' && !Array.isArray(o)
const distinct = (values: unknown[]) => new Set(values).size === values.length

function validConfig(m: ModelConfig) {
  const parts = [m.mix.web, m.mix.code, m.mix.books, m.mix.synthetic]
  return text(m.name, 32) && sizes.includes(m.size) && range(m.lr, 0.5, 2) &&
    (m.architecture === 'MoE' || (m.architecture === 'Dense' && m.size !== '1.8T')) &&
    typeof m.rlhf === 'boolean' && parts.every(n => range(n)) &&
    Math.abs(parts.reduce((a, b) => a + b) - 100) <= 1e-6
}

function validScores(scores: Scores) {
  return range(scores.mmlu) && range(scores.swe) && range(scores.gpqa) && integer(scores.elo, 1, 10000)
}

// Imported text is untrusted. Check references as well as individual fields:
// a missing live model, an invalid bay or a dangling poaching target can break play.
function valid({ state: s, speed, audio }: Save): boolean {
  if (![0, 1, 2, 5].includes(speed) || typeof audio !== 'boolean' || !record(s) ||
    !integer(s.day, 1, 10_000_000) || !range(s.cash, -1e50, 1e50) || !range(s.allocation) ||
    !integer(s.nextId, 1) || !integer(s.seed, 0, 0xffffffff) || typeof s.won !== 'boolean' ||
    !integer(s.lastPenalty) || !integer(s.lastRefresh, 1, s.day) || !integer(s.lastRescue, -30, s.day)) return false

  const ids = new Set<number>()
  function newId(id: number) {
    if (!integer(id, 1, s.nextId - 1) || ids.has(id)) return false
    ids.add(id)
    return true
  }
  function person(p: Staff) {
    return newId(p.id) && text(p.name) && text(p.resume, 500) && has(traitEffect, p.trait) &&
      roles.includes(p.role) && range(p.skill) && range(p.morale) && range(p.salary, 0, 1e50)
  }

  if (!Array.isArray(s.hardware) || s.hardware.length > 24 ||
    !s.hardware.every(h => newId(h.id) && integer(h.slot, 0, 23) && has(catalog, h.kind) &&
      range(h.health) && [null, 'offline', 'leak', 'fried'].includes(h.fault)) ||
    !distinct(s.hardware.map(h => h.slot))) return false

  if (!Array.isArray(s.staff) || s.staff.length > 24 || !s.staff.every(person) ||
    !Array.isArray(s.candidates) || s.candidates.length !== roles.length || !s.candidates.every(person) ||
    !record(s.computeGrants) || !Object.entries(s.computeGrants).every(([id, until]) =>
      s.staff.some(p => String(p.id) === id) && integer(until, s.day)) ||
    (s.poach !== null && (!text(s.poach.rival) || !integer(s.poach.deadline, s.day) ||
      !s.staff.some(p => p.id === s.poach!.id)))) return false

  const run = s.training
  if (run !== null && (!validConfig(run) || !range(run.progress) || !integer(run.spikes) ||
    !Array.isArray(run.loss) || !run.loss.length || run.loss.length > 180 ||
    !run.loss.every(n => range(n)))) return false

  if (!Array.isArray(s.models) || !s.models.every(m => newId(m.id) && validConfig(m) &&
      validScores(m.scores) && integer(m.day, 1, s.day)) || !s.models.some(m => m.id === s.liveId) ||
    !Array.isArray(s.rivals) || s.rivals.length !== rivals.length ||
    !s.rivals.every(r => text(r.name) && text(r.model) && validScores(r.scores)) ||
    !distinct(s.rivals.map(r => r.name))) return false

  if (!Array.isArray(s.news) || !s.news.length || s.news.length > 100 ||
    !s.news.every(n => newId(n.id) && text(n.title, 500) && integer(n.day, 1, s.day) &&
      ['good', 'info', 'bad'].includes(n.kind)) ||
    !record(s.effects) || !Object.entries(s.effects).every(([name, until]) =>
      ['shortage', 'heatwave', 'viral', 'outage', 'open'].includes(name) && integer(until, s.day))) return false

  const tiers = ['free', 'pro', 'ultra'] as const
  return tiers.every(t => typeof s.tiers[t] === 'boolean' && integer(s.users[t])) &&
    tiers.some(t => s.tiers[t]) && Array.isArray(s.research) && distinct(s.research) &&
    s.research.every(tech => has(technologies, tech)) && Array.isArray(s.contracts) &&
    distinct(s.contracts) && s.contracts.every(id => contracts.some(c => c.id === id))
}

function decode(value: string | null): Snapshot | null {
  if (!value) return null
  try {
    const snapshot: Snapshot = JSON.parse(value, (field, item) => {
      if (field === '__proto__' || field === 'constructor' || field === 'prototype')
        throw new Error('Unexpected key')
      return item
    })
    if (snapshot.version === version && integer(snapshot.savedAt, 1, 8.64e15) && valid(snapshot)) return snapshot
  } catch {
    // Ignore invalid data from this store and try the other copy.
  }
  return null
}

export function exportSave(save: Save): string {
  return JSON.stringify({ ...save, version, savedAt: Date.now() })
}

export function parseSave(value: string): Save | null {
  const data = decode(value.trim())
  if (!data) return null
  // Ignore the other device's clock when writing the restored game locally.
  return { state: data.state, speed: data.speed, audio: data.audio }
}

export async function loadSave(): Promise<Save | null> {
  await pending
  let local: Snapshot | null = null
  let backup: Snapshot | null = null
  try { local = decode(localStorage.getItem(key)) } catch { /* Storage disabled */ }
  try { backup = decode((await Preferences.get({ key })).value) } catch { /* Bridge unavailable */ }

  const newest = local && (!backup || local.savedAt >= backup.savedAt) ? local : backup
  if (!newest) return null
  const { state, speed, audio, savedAt } = newest
  latestTime = Math.max(latestTime, savedAt)
  return { state, speed, audio }
}

export function saveGame(save: Save): Promise<boolean> {
  // Capture once before yielding, including on Android's final visibilitychange.
  let value: string
  try {
    if (!valid(save)) return Promise.resolve(false)
    latestTime = Math.max(Date.now(), latestTime + 1)
    value = JSON.stringify({ ...save, version, savedAt: latestTime })
  } catch {
    return Promise.resolve(false)
  }

  let local = false
  try {
    localStorage.setItem(key, value)
    local = true
  } catch { /* Native Preferences may still be available. */ }

  // Keep bridge writes ordered even when actions overlap an autosave.
  pending = pending.then(async () => {
    try {
      await Preferences.set({ key, value })
      return true
    } catch {
      return local
    }
  })
  return pending
}
