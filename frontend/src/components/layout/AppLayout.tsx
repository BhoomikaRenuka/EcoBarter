import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Moon, Sun, Home, User, Plus, CreditCard, MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { RootState } from '../../store/types'
import { logout } from '../../store/authSlice'
import { http } from '../../api/http'
import { useTheme } from '../../contexts/ThemeContext'
import Chatbot from '../Chatbot'

export default function AppLayout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation()
  const user = useSelector((s: RootState) => s.auth.user)
  const isAdmin = user?.role === 'admin'
  const accessToken = useSelector((s: RootState) => s.auth.accessToken)
  const dispatch = useDispatch()
  const nav = useNavigate()
  const location = useLocation()
  const [unreadMsgs, setUnreadMsgs] = useState(0)
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()

  const isChatRoute = useMemo(() => location.pathname.startsWith('/chat'), [location.pathname])

  useEffect(() => {
    let alive = true

    async function refreshUnread() {
      if (!user) {
        if (alive) setUnreadMsgs(0)
        return
      }
      if (!accessToken) return
      try {
        const res = await http.get('/api/notifications', {
          params: { unread: 1 },
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        const items = res.data.notifications || []
        const count = items.filter((n: any) => n?.type === 'message_received' && n?.isRead === false).length
        if (alive) setUnreadMsgs(count)
      } catch (err: any) {
        if (err?.response?.status === 401) {
          dispatch(logout())
          nav('/login')
        }
      }
    }

    refreshUnread()
    const t = setInterval(refreshUnread, 8000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [user, accessToken])

  useEffect(() => {
    // When user opens chat, clear message notifications.
    async function clearChatUnread() {
      if (!user) return
      if (!isChatRoute) return
      if (unreadMsgs <= 0) return
      if (!accessToken) return
      try {
        await http.post(
          '/api/notifications/read-all',
          { type: 'message_received' },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )
        setUnreadMsgs(0)
      } catch (err: any) {
        if (err?.response?.status === 401) {
          dispatch(logout())
          nav('/login')
        }
      }
    }
    clearChatUnread()
  }, [isChatRoute, user, unreadMsgs])

  useEffect(() => {
    setIsMoreOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-primary-50 dark:bg-dark-bg transition-colors">
      <header className="sticky top-0 z-20 bg-primary-500 backdrop-blur-md border-b border-primary-400/30">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-xl bg-white/20 text-white flex items-center justify-center font-bold shadow-glow group-hover:bg-white/30">
              E
            </div>
            <div className="leading-tight">
              <div className="text-white font-semibold tracking-tight group-hover:text-white/90">EcoBarter+</div>
              <div className="text-xs text-white/80">{t('layout.brand_tagline')}</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-4 text-sm">
            {isAdmin ? (
              <Link className="text-white/90 hover:text-white" to="/admin">
                {t('admin_dashboard')}
              </Link>
            ) : (
              <>
                <Link className="text-white/90 hover:text-white" to={user ? '/feed' : '/'}>
                  {t('home')}
                </Link>
                <Link className="text-white/90 hover:text-white" to="/campaigns">
                  {t('campaigns')}
                </Link>
                <Link className="text-secondary-700 dark:text-white/70 hover:text-primary-600 dark:hover:text-white" to="/items/new">
                  {t('create_item')}
                </Link>
                <Link className="text-secondary-700 dark:text-white/70 hover:text-primary-600 dark:hover:text-white" to="/dashboard">
                  {t('dashboard')}
                </Link>
                <Link className="text-secondary-700 dark:text-white/70 hover:text-primary-600 dark:hover:text-white" to="/profile">
                  {t('profile')}
                </Link>
              </>
            )}

            {!isAdmin && (
              <div className="relative">
                <button 
                  className="text-white/90 hover:text-white"
                  onClick={() => setIsMoreOpen(!isMoreOpen)}
                >
                  {t('more')}
                </button>
                {isMoreOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-primary-400/30 bg-primary-500 backdrop-blur-md shadow-glass overflow-hidden">
                    <Link 
                      className="block px-4 py-3 text-sm text-white/90 hover:bg-primary-600" 
                      to="/chat"
                      onClick={() => setIsMoreOpen(false)}
                    >
                      {t('chat')}
                      {unreadMsgs > 0 && (
                        <span className="ml-2 inline-flex items-center justify-center rounded-full bg-white/20 text-white text-[10px] px-2 py-0.5 border border-white/30">
                          {unreadMsgs}
                        </span>
                      )}
                    </Link>
                    <Link 
                      className="block px-4 py-3 text-sm text-white/90 hover:bg-primary-600" 
                      to="/waste"
                      onClick={() => setIsMoreOpen(false)}
                    >
                      {t('waste_pickup')}
                    </Link>
                    <Link 
                      className="block px-4 py-3 text-sm text-white/90 hover:bg-primary-600" 
                      to="/wallet"
                      onClick={() => setIsMoreOpen(false)}
                    >
                      {t('wallet')}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <select
              value={i18n.resolvedLanguage || 'en'}
              onChange={(e) => {
                i18n.changeLanguage(e.target.value);
                localStorage.setItem('i18nextLng', e.target.value);
              }}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer transition-colors"
            >
              <option value="en" className="text-black">English</option>
              <option value="hi" className="text-black">हिंदी</option>
              <option value="kn" className="text-black">ಕನ್ನಡ</option>
            </select>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors flex-shrink-0"
            >
              {theme === 'light' ? <Moon className="w-5 h-5 text-secondary-700" /> : <Sun className="w-5 h-5 text-yellow-400" />}
            </button>
            {user ? (
              <>
                {!isAdmin && (
                  <div className="hidden sm:block text-xs text-white/80">
                    <span className="text-accent font-semibold">{user.credits}</span> {t('layout.credits_label')}
                  </div>
                )}
                <button
                  className="rounded-lg border border-white/30 bg-white/20 px-3 py-2 text-xs text-white hover:bg-white/30"
                  onClick={() => {
                    dispatch(logout())
                    nav('/login')
                  }}
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <Link className="rounded-lg border border-white/30 bg-white/20 px-3 py-2 text-xs text-white hover:bg-white/30" to="/login">
                {t('login')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-20 md:pb-6">{children}</main>

      {/* Mobile Bottom Navigation */}
      {user && !isAdmin && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-primary-500 backdrop-blur-md border-t border-primary-400/30">
          <div className="flex items-center justify-around py-2">
            <Link to="/feed" className="flex flex-col items-center p-2 text-white/80 hover:text-white">
              <Home className="w-5 h-5" />
              <span className="text-xs mt-1">{t('feed')}</span>
            </Link>
            <Link to="/dashboard" className="flex flex-col items-center p-2 text-white/80 hover:text-white">
              <User className="w-5 h-5" />
              <span className="text-xs mt-1">{t('dashboard')}</span>
            </Link>
            <div className="relative">
              <Link
                to="/waste"
                className="absolute -top-6 left-1/2 transform -translate-x-1/2 w-14 h-14 bg-white hover:bg-white/90 text-primary-500 rounded-full flex items-center justify-center shadow-lg"
              >
                <Plus className="w-6 h-6" />
              </Link>
            </div>
            <Link to="/wallet" className="flex flex-col items-center p-2 text-white/80 hover:text-white">
              <CreditCard className="w-5 h-5" />
              <span className="text-xs mt-1">{t('wallet')}</span>
            </Link>
            <Link to="/chat" className="flex flex-col items-center p-2 text-white/80 hover:text-white relative">
              <MessageCircle className="w-5 h-5" />
              <span className="text-xs mt-1">{t('chat')}</span>
              {unreadMsgs > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-white text-xs rounded-full flex items-center justify-center">
                  {unreadMsgs}
                </span>
              )}
            </Link>
          </div>
        </nav>
      )}

      <Chatbot />
    </div>
  )
}

