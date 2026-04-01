import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { Heart, Bookmark, Plus } from 'lucide-react'

import type { RootState } from '../store/types'
import type { Item } from '../types/models'
import { http } from '../api/http'
import SkeletonCard from '../components/common/SkeletonCard'

export default function FeedPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useSelector((s: RootState) => s.auth.user)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [actionBusy, setActionBusy] = useState<string | null>(null)

  const qs = useMemo(() => {
    const params = new URLSearchParams()
    params.set('status', 'Available')
    if (q.trim()) params.set('q', q.trim())
    params.set('limit', '20')
    return params.toString()
  }, [q])

  useEffect(() => {
    let ignore = false
    async function run() {
      try {
        setLoading(true)
        setError(null)
        const res = await http.get(`/api/items?${qs}`)
        if (ignore) return
        setItems(res.data.items || [])
      } catch (e: any) {
        if (ignore) return
        setError(e?.response?.data?.message || e.message || t('errors.failed_load_feed'))
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    run()
    return () => {
      ignore = true
    }
  }, [qs])

  async function toggle(endpoint: string, itemId: string) {
    try {
      setActionBusy(itemId)
      const res = await http.post(`/api/items/${itemId}/${endpoint}`)
      const updated = res.data.item || res.data
      setItems((prev) => prev.map((it) => (it._id === itemId ? { ...it, ...updated } : it)))
    } finally {
      setActionBusy(null)
    }
  }

  async function interested(itemId: string) {
    try {
      setActionBusy(itemId)
      await http.post(`/api/items/${itemId}/interested`)
      // optimistic: just keep UI smooth
      setItems((prev) =>
        prev.map((it) =>
          it._id === itemId ? { ...it, interestedUsers: [...(it.interestedUsers || []), user?._id].filter(Boolean) as string[] } : it
        )
      )
    } catch (e: any) {
      const msg = e?.response?.data?.message || e.message || t('errors.failed_interest')
      setError(msg)
    } finally {
      setActionBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-primary-50 dark:bg-dark-bg p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-primary-900 dark:text-white">{t('feed.title')}</h2>
            <p className="text-sm text-secondary-600 dark:text-white/60">{t('feed.subtitle')}</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('feed.search_placeholder')}
              className="w-full sm:w-72 rounded-xl border border-white/20 dark:border-white/10 bg-white/70 dark:bg-black/50 backdrop-blur-md px-3 py-2 outline-none focus:border-primary-400/60 text-primary-900 dark:text-white"
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setQ((s) => s)}
              className="rounded-xl bg-primary-500 hover:bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-lg"
            >
              {t('common.search')}
            </motion.button>
          </div>
        </div>

        {loading ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {Array.from({ length: 9 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-red-100">{error}</div>
        ) : items.length === 0 ? (
          <div className="text-secondary-600 dark:text-white/70 text-center py-12">{t('feed.no_items')}</div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {items.map((it, index) => (
              <motion.div
                key={it._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="break-inside-avoid rounded-2xl bg-primary-50 dark:bg-black/50 backdrop-blur-md shadow-glass overflow-hidden hover:shadow-glow transition-shadow duration-300 relative group"
              >
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate(`/items/${it._id}`)}
                  role="button"
                >
                  {it.images?.[0] ? (
                    <img src={it.images[0]} alt={it.title} className="w-full object-cover rounded-t-2xl" />
                  ) : (
                    <div className="h-48 flex items-center justify-center text-secondary-400 dark:text-white/40 bg-secondary-100 dark:bg-dark-bg rounded-t-2xl">{t('feed.no_image')}</div>
                  )}
                  {/* Floating Quick Interest Button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      interested(it._id)
                    }}
                    disabled={!user || actionBusy === it._id}
                    className="absolute top-3 right-3 w-10 h-10 bg-primary-500 hover:bg-primary-600 text-white rounded-full shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Plus className="w-5 h-5" />
                  </motion.button>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-primary-900 dark:text-white font-semibold truncate">{it.title}</div>
                      <div className="text-xs text-secondary-600 dark:text-white/60 mt-1">
                        {typeof it.seller === 'string' ? t('common.seller') : it.seller?.name}
                      </div>
                    </div>
                    <div className="text-sm text-accent dark:text-accent font-semibold whitespace-nowrap">{t('item.details.credits_price', { n: it.price })}</div>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      disabled={actionBusy === it._id}
                      onClick={() => toggle('like', it._id)}
                      className="flex-1 rounded-xl border border-white/20 dark:border-white/10 bg-white/50 dark:bg-black/30 px-3 py-2 text-xs text-primary-700 dark:text-white/80 hover:bg-white/70 dark:hover:bg-black/50 flex items-center justify-center gap-1"
                    >
                      <Heart className="w-4 h-4" />
                      {t('feed.like')}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      disabled={actionBusy === it._id}
                      onClick={() => toggle('save', it._id)}
                      className="flex-1 rounded-xl border border-white/20 dark:border-white/10 bg-white/50 dark:bg-black/30 px-3 py-2 text-xs text-primary-700 dark:text-white/80 hover:bg-white/70 dark:hover:bg-black/50 flex items-center justify-center gap-1"
                    >
                      <Bookmark className="w-4 h-4" />
                      {t('feed.save')}
                    </motion.button>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={!user || actionBusy === it._id}
                    onClick={() => interested(it._id)}
                    className="w-full rounded-xl bg-secondary-500 hover:bg-secondary-600 px-3 py-2 text-xs font-medium text-white mt-3 disabled:opacity-60 shadow-lg"
                  >
                    {t('feed.interested')}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

