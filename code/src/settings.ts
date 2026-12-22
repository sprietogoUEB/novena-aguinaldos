type Settings = { date: string; day: number; music: boolean; volume: number; positions: Record<string, string> }

export function settingsFor(date: string, detected: number | null): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem('novena.v1') ?? '{}') as Partial<Settings> | null
    const day = saved?.day
    const valid = typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 9
    return {
      date,
      day: valid && saved?.date === date ? day : detected ?? (valid ? day : 1),
      music: saved?.music !== false,
      volume: typeof saved?.volume === 'number' ? Math.min(100, Math.max(0, saved.volume)) : 65,
      positions: saved?.date === date && saved.positions ? saved.positions : {},
    }
  } catch {
    return { date, day: detected ?? 1, music: true, volume: 65, positions: {} }
  }
}

export function save(settings: Settings) {
  try { localStorage.setItem('novena.v1', JSON.stringify(settings)) } catch { /* Optional persistence. */ }
}
