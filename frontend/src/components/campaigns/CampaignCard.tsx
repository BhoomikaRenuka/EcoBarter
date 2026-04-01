import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'

import type { Campaign } from '../../types/campaigns'
import type { RootState } from '../../store/types'
import CampaignStatusBadge from './CampaignStatusBadge'

function clampText(text: string, max = 140) {
  const t = (text || '').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

export default function CampaignCard({
  campaign,
  onJoin,
  joinBusy,
}: {
  campaign: Campaign
  onJoin: (id: string) => void
  joinBusy?: boolean
}) {
  const { t } = useTranslation()
  const user = useSelector((s: RootState) => s.auth.user)
  const joinedLocal = useSelector((s: RootState) => Boolean(s.campaigns?.joinedIds?.[campaign._id]))

  const participantsCount = useMemo(() => (campaign.participants?.length ? campaign.participants.length : 0), [campaign.participants])
  const max = campaign.maxParticipants || 0
  const pct = useMemo(() => {
    if (!max) return 0
    return Math.max(0, Math.min(100, Math.round((participantsCount / max) * 100)))
  }, [participantsCount, max])

  const statusText = String(campaign.status || '').toUpperCase()
  const derivedStatus =
    statusText === 'COMPLETED' ? 'COMPLETED' : max > 0 && participantsCount >= max ? 'FULL' : statusText === 'FULL' ? 'FULL' : 'OPEN'

  const organizerName =
    typeof campaign.organizer === 'string'
      ? t('common.organizer')
      : campaign.organizer?.name
        ? campaign.organizer.name
        : t('common.organizer')

  const alreadyJoined = joinedLocal || campaign.participants?.some((p: any) => (typeof p === 'string' ? p === user?._id : p?._id === user?._id))
  const isFull = derivedStatus === 'FULL'
  const isCompleted = derivedStatus === 'COMPLETED'
  const joinDisabled = Boolean(joinBusy || alreadyJoined || isFull || isCompleted)

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden hover:border-white/15 transition">
      <div className="h-52 bg-white/5">
        {campaign.imageUrl ? (
          <img src={campaign.imageUrl} alt={campaign.title} className="w-full h-full object-cover" />
        ) : (
          <div className="h-full flex items-center justify-center text-white/35">{t('campaign.card.no_image')}</div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-white font-semibold truncate">{campaign.title}</div>
            <div className="text-xs text-white/60 mt-1">
              {campaign.location ? campaign.location : t('campaign.card.location_tbd')}
              {campaign.dateTime ? ` • ${new Date(campaign.dateTime).toLocaleString()}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {alreadyJoined && <span className="text-[11px] rounded-full border border-emerald-300/20 bg-emerald-400/15 px-2 py-0.5 text-emerald-200">{t('campaign.card.you_joined')}</span>}
            <CampaignStatusBadge status={derivedStatus} />
          </div>
        </div>

        {campaign.description && <p className="text-sm text-white/70 mt-3">{clampText(campaign.description, 160)}</p>}

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="text-xs text-white/60">
            {t('common.by')} <span className="text-white/80">{organizerName}</span>
          </div>
          <div className="text-xs text-white/70 whitespace-nowrap">
            <span className="text-white/90 font-semibold">{participantsCount}</span>
            {max ? ` / ${max}` : ''} {t('campaign.card.joined_word')}
          </div>
        </div>

        {max ? (
          <div className="mt-3">
            <div className="h-2 rounded-full bg-black/30 overflow-hidden border border-white/10">
              <div className="h-full bg-emerald-400/70" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1 text-[11px] text-white/55">{t('campaign.card.filled', { pct })}</div>
          </div>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <button
            disabled={joinDisabled}
            onClick={() => onJoin(campaign._id)}
            className="flex-1 rounded-xl bg-emerald-500/90 hover:bg-emerald-500 px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
          >
            {alreadyJoined
              ? t('campaign.card.joined_btn')
              : isCompleted
                ? t('campaign.card.completed_btn')
                : isFull
                  ? t('campaign.card.full_btn')
                  : joinBusy
                    ? t('campaign.card.joining')
                    : t('campaign.card.join')}
          </button>
          <Link
            to={`/campaigns/${campaign._id}`}
            className="flex-1 text-center rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white/80 hover:bg-black/30"
          >
            {t('campaign.card.view_details')}
          </Link>
        </div>
      </div>
    </div>
  )
}

