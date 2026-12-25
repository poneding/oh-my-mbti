import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Heart } from 'lucide-react'
import { db } from '../../lib/storage'
import type { Favorite } from '../../lib/storage'

export function FavoriteButton({ kind, target }: { kind: Favorite['kind']; target: string }) {
  const [error, setError] = useState(false)
  const saved = useLiveQuery(async () => {
    try { return Boolean(await db.favorites.get(`${kind}:${target}`)) } catch { return null }
  }, [kind, target])
  return <div className="action-with-message">
    <button className="button outline small" aria-pressed={Boolean(saved)} disabled={saved === undefined || saved === null} onClick={async () => {
      setError(false)
      try { await db.toggleFavorite(kind, target) } catch { setError(true) }
    }}>
      <Heart size={17} fill={saved ? 'currentColor' : 'none'} />{saved ? '已收藏' : '收藏'}
    </button>
    {(error || saved === null) && <span role="alert">无法保存本地收藏。</span>}
  </div>
}
