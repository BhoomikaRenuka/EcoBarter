import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'

import type { RootState } from '../store/types'
import { fetchCampaigns, joinCampaign, setJoinedLocal } from '../store/campaignsSlice'
import CampaignCard from '../components/campaigns/CampaignCard'
import SkeletonCampaignCard from '../components/campaigns/SkeletonCampaignCard'
import type { Campaign } from '../types/campaigns'

type Tab = 'all' | 'open' | 'full' | 'completed'

export default function CampaignsPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch<any>()
  const list = useSelector((s: RootState) => s.campaigns.list) as Campaign[]
  const status = useSelector((s: RootState) => s.campaigns.status)
  const error = useSelector((s: RootState) => s.campaigns.error)
  const user = useSelector((s: RootState) => s.auth.user)

  const [tab, setTab] = useState<Tab>('all')
  const [q, setQ] = useState('')
  const [joinBusy, setJoinBusy] = useState<string | null>(null)

  useEffect(() => {
    dispatch(fetchCampaigns())
  }, [dispatch])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return (list || [])
      .filter((c: Campaign) => {
        const statusText = String(c.status || '').toUpperCase()
        const participants = c.participants?.length || 0
        const max = c.maxParticipants || 0
        const derived = statusText === 'COMPLETED' ? 'COMPLETED' : max > 0 && participants >= max ? 'FULL' : statusText === 'FULL' ? 'FULL' : 'OPEN'
        if (tab === 'open' && derived !== 'OPEN') return false
        if (tab === 'full' && derived !== 'FULL') return false
        if (tab === 'completed' && derived !== 'COMPLETED') return false
        if (!query) return true
        const hay = `${c.title || ''} ${c.location || ''}`.toLowerCase()
        return hay.includes(query)
      })
      .sort((a: Campaign, b: Campaign) => {
        const ad = a.dateTime ? new Date(a.dateTime).getTime() : 0
        const bd = b.dateTime ? new Date(b.dateTime).getTime() : 0
        return bd - ad
      })
  }, [list, q, tab])

  async function onJoin(id: string) {
    if (!user) return
    try {
      setJoinBusy(id)
      // optimistic local joined badge to keep UI snappy
      dispatch(setJoinedLocal({ campaignId: id, joined: true }))
      await dispatch(joinCampaign({ campaignId: id }))
    } catch {
      dispatch(setJoinedLocal({ campaignId: id, joined: false }))
    } finally {
      setJoinBusy(null)
    }
  }

  const tabBtn = (id: Tab, label: string) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
        tab === id ? 'border-emerald-300/30 bg-emerald-400/15 text-emerald-100' : 'border-white/10 bg-black/20 text-white/70 hover:bg-black/30'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="relative">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-white">{t('campaigns.page_title')}</h1>
          <p className="text-sm text-white/60">{t('campaigns.page_subtitle')}</p>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('campaigns.search_ph')}
            className="w-full sm:w-72 rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
          />
          <Link
            to="/campaigns/create"
            className="rounded-xl bg-emerald-500/90 hover:bg-emerald-500 px-3 py-2 text-sm font-semibold text-white whitespace-nowrap"
          >
            {t('campaigns.create')}
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        {tabBtn('all', t('campaigns.tab_all'))}
        {tabBtn('open', t('campaigns.tab_open'))}
        {tabBtn('full', t('campaigns.tab_full'))}
        {tabBtn('completed', t('campaigns.tab_completed'))}
      </div>

      {status === 'loading' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <SkeletonCampaignCard key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-red-100">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="text-white/70">{t('campaigns.none')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c: Campaign) => (
            <CampaignCard key={c._id} campaign={c} onJoin={onJoin} joinBusy={joinBusy === c._id} />
          ))}
        </div>
      )}

      <Link
        to="/campaigns/create"
        className="fixed bottom-6 right-6 md:right-10 md:bottom-10 h-12 w-12 rounded-full bg-emerald-500 text-black flex items-center justify-center shadow-xl hover:bg-emerald-400 transition"
        aria-label={t('campaigns.create_aria')}
        title={t('campaigns.create_aria')}
      >
        <span className="text-2xl leading-none">+</span>
      </Link>
    </div>
  )
}

