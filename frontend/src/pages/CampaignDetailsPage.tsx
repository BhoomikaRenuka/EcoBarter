import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'

import type { RootState } from '../store/types'
import { fetchCampaignById, joinCampaign, setJoinedLocal } from '../store/campaignsSlice'
import CampaignStatusBadge from '../components/campaigns/CampaignStatusBadge'

export default function CampaignDetailsPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const dispatch = useDispatch<any>()
  const user = useSelector((s: RootState) => s.auth.user)
  const joinedLocal = useSelector((s: RootState) => Boolean(id && s.campaigns?.joinedIds?.[id]))

  const campaign = useSelector((s: RootState) => (id ? s.campaigns.byId[id] : undefined))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [joinBusy, setJoinBusy] = useState(false)

  useEffect(() => {
    let alive = true
    async function run() {
      if (!id) return
      try {
        setLoading(true)
        setError(null)
        await dispatch(fetchCampaignById(id))
      } catch (e: any) {
        if (!alive) return
        setError(e?.response?.data?.message || e.message || t('errors.failed_load_campaign'))
      } finally {
        if (alive) setLoading(false)
      }
    }
    run()
    return () => {
      alive = false
    }
  }, [dispatch, id])

  const participants = useMemo(() => {
    const raw = campaign?.participants || []
    return raw.map((p: any) => (typeof p === 'string' ? { _id: p, name: p } : p))
  }, [campaign?.participants])

  const participantsCount = participants.length
  const max = campaign?.maxParticipants || 0
  const isFull = max > 0 && participantsCount >= max
  const statusText = String(campaign?.status || '').toUpperCase()
  const derivedStatus = statusText === 'COMPLETED' ? 'COMPLETED' : isFull || statusText === 'FULL' ? 'FULL' : 'OPEN'

  const organizer = campaign?.organizer
  const organizerId = typeof organizer === 'string' ? organizer : organizer?._id
  const organizerName = typeof organizer === 'string' ? t('common.organizer') : organizer?.name || t('common.organizer')
  const isOrganizer = Boolean(user && organizerId && organizerId === user._id)

  const alreadyJoined =
    joinedLocal || participants.some((p: any) => (typeof p === 'string' ? p === user?._id : p?._id === user?._id))

  async function onJoin() {
    if (!id || !user) return
    try {
      setJoinBusy(true)
      dispatch(setJoinedLocal({ campaignId: id, joined: true }))
      await dispatch(joinCampaign({ campaignId: id }))
      await dispatch(fetchCampaignById(id))
    } catch (e: any) {
      dispatch(setJoinedLocal({ campaignId: id, joined: false }))
      setError(e?.response?.data?.message || e.message || t('errors.failed_join'))
    } finally {
      setJoinBusy(false)
    }
  }

  if (loading) return <div className="animate-pulse rounded-2xl border border-white/10 bg-white/5 p-5 text-white/60">{t('common.loading')}</div>
  if (error) return <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-red-100">{error}</div>
  if (!campaign) return <div className="text-white/70">{t('campaign.details.not_found')}</div>

  const pct = max ? Math.max(0, Math.min(100, Math.round((participantsCount / max) * 100))) : 0
  const joinDisabled = alreadyJoined || isFull || derivedStatus === 'COMPLETED' || joinBusy

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
        <div className="h-80 bg-white/5">
          {campaign.imageUrl ? (
            <img src={campaign.imageUrl} alt={campaign.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/40">{t('campaign.details.no_image')}</div>
          )}
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-white truncate">{campaign.title}</h1>
              <div className="text-sm text-white/60 mt-1">
                {t('common.by')} <span className="text-white/80">{organizerName}</span>
              </div>
              <div className="text-sm text-white/60 mt-1">
                {campaign.location || t('campaign.card.location_tbd')}
                {campaign.dateTime ? ` • ${new Date(campaign.dateTime).toLocaleString()}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {alreadyJoined && (
                <span className="text-[11px] rounded-full border border-emerald-300/20 bg-emerald-400/15 px-2 py-0.5 text-emerald-200">
                  {t('campaign.details.you_joined')}
                </span>
              )}
              <CampaignStatusBadge status={derivedStatus} />
            </div>
          </div>

          {campaign.description ? <p className="text-sm text-white/70 mt-4 whitespace-pre-wrap">{campaign.description}</p> : null}

          {max ? (
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-white/60">
                <div>
                  {t('campaign.details.participants_slash', { cur: participantsCount, max })}
                </div>
                <div>{t('campaign.details.pct_filled', { pct })}</div>
              </div>
              <div className="mt-2 h-2 rounded-full bg-black/30 overflow-hidden border border-white/10">
                <div className="h-full bg-emerald-400/70" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ) : (
            <div className="mt-5 text-xs text-white/60">{t('campaign.details.participants_count', { n: participantsCount })}</div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              disabled={joinDisabled}
              onClick={onJoin}
              className="rounded-xl bg-emerald-500/90 hover:bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {alreadyJoined
                ? t('campaign.card.joined_btn')
                : derivedStatus === 'COMPLETED'
                  ? t('campaign.card.completed_btn')
                  : isFull
                    ? t('campaign.card.full_btn')
                    : joinBusy
                      ? t('campaign.card.joining')
                      : t('campaign.card.join')}
            </button>
            <Link
              to="/campaigns"
              className="rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/80 hover:bg-black/30"
            >
              {t('campaign.details.back_feed')}
            </Link>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 className="text-white font-semibold">{t('campaign.details.participants_header')}</h2>
        <p className="text-sm text-white/60 mt-1">{t('campaign.details.participants_hint')}</p>

        <div className="mt-4 space-y-2 max-h-[320px] overflow-auto pr-1">
          {participants.length === 0 ? (
            <div className="text-white/60 text-sm">{t('campaign.details.no_participants')}</div>
          ) : (
            participants.map((p: any) => (
              <div key={p._id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-sm text-white/85 truncate">{p.name || p._id}</div>
                  <div className="text-[11px] text-white/50 truncate">{p._id}</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6">
          <h3 className="text-white font-semibold text-sm">{t('campaign.details.reviews')}</h3>
          <div className="text-sm text-white/60 mt-1">{t('campaign.details.reviews_hint')}</div>
          <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white/60">{t('campaign.details.no_reviews')}</div>
        </div>

        {isOrganizer && (
          <div className="mt-6">
            <h3 className="text-white font-semibold text-sm">{t('campaign.details.org_controls')}</h3>
            <div className="text-sm text-white/60 mt-1">{t('campaign.details.org_hint')}</div>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                disabled
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/70 opacity-60 cursor-not-allowed"
                title="Backend endpoint not configured in this build"
              >
                {t('campaign.details.mark_attendance')}
              </button>
              <button
                disabled
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-white/70 opacity-60 cursor-not-allowed"
                title="Backend endpoint not configured in this build"
              >
                {t('campaign.details.close_campaign')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

