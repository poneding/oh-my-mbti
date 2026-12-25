import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { groups } from '../features/personality/data'
import type { Personality } from '../features/personality/data'
import { characterNames, portraitPath } from '../features/personality/portraits'

export function PersonalityMark({ entry, large = false, decorative = false }: { entry: Personality; large?: boolean; decorative?: boolean }) {
  return <img className={`personality-mark tone-${groups[entry.group].tone}${large ? ' large' : ''}`}
    src={portraitPath(entry.code)} width={240} height={240} loading={large ? 'eager' : 'lazy'}
    decoding="async" alt={decorative ? '' : `${characterNames[entry.code]}头像`} />
}

export function PersonalityCard({ entry }: { entry: Personality }) {
  return <Link to={`/personalities/${entry.code}`} className={`personality-card tone-${groups[entry.group].tone}`}>
    <div className="personality-card-art"><PersonalityMark entry={entry} decorative /><ArrowUpRight size={18} className="card-arrow" /></div>
    <div className="personality-card-body">
      <div className="personality-card-label"><span className="small-code">{entry.code}</span><span className="character-name">{characterNames[entry.code]}</span></div>
      <h3>{entry.name}</h3><p>{entry.motto}</p>
    </div>
  </Link>
}
