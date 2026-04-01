import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import type { RootState } from '../store/types'
import { Leaf, Recycle, Zap } from 'lucide-react'

const slides = [
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1920&h=1080&fit=crop', // Forest
  'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=1920&h=1080&fit=crop', // Ocean
  'https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=1920&h=1080&fit=crop', // Solar farm
]

function HeroSlideshow() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="absolute inset-0">
      <AnimatePresence>
        <motion.div
          key={current}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${slides[current]})` }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-black/40" />
    </div>
  )
}

function BentoItem({ image, stat, title, delay }: { image: string; stat: string; title: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="relative group overflow-hidden rounded-2xl bg-white/70 backdrop-blur-md shadow-glass"
    >
      <img src={image} alt={title} className="w-full h-48 object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="absolute bottom-4 left-4 text-white">
        <div className="text-2xl font-bold">{stat}</div>
        <div className="text-sm">{title}</div>
      </div>
    </motion.div>
  )
}

export default function LandingPage() {
  const { t } = useTranslation()
  const user = useSelector((s: RootState) => s.auth.user)
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-primary-50 dark:bg-dark-bg transition-colors">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <HeroSlideshow />
        <div className="relative z-10 text-center px-4">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-primary-700 to-secondary-500 bg-clip-text text-transparent mb-6"
          >
            EcoBarter+
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl text-white mb-8 max-w-2xl mx-auto"
          >
            {t('landing.hero_subtitle')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            {user ? (
              <>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate('/dashboard')}
                  className="px-8 py-3 bg-primary-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl transition-shadow"
                >
                  {t('landing.go_dashboard')}
                </motion.button>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    to="/feed"
                    className="px-8 py-3 bg-white/20 backdrop-blur-md text-white rounded-full font-semibold border border-white/30"
                  >
                    {t('landing.browse_feed')}
                  </Link>
                </motion.div>
              </>
            ) : (
              <>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    to="/register"
                    className="px-8 py-3 bg-primary-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl transition-shadow"
                  >
                    {t('landing.get_started')}
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Link
                    to="/login"
                    className="px-8 py-3 bg-white/20 backdrop-blur-md text-white rounded-full font-semibold border border-white/30"
                  >
                    {t('landing.sign_in')}
                  </Link>
                </motion.div>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {/* Sustainability Gallery */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold text-center mb-12 bg-gradient-to-r from-primary-700 to-secondary-500 bg-clip-text text-transparent"
          >
            {t('landing.why_title')}
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <BentoItem
              image="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=400&h=300&fit=crop"
              stat={t('landing.bento1.stat')}
              title={t('landing.bento1.title')}
              delay={0}
            />
            <BentoItem
              image="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop"
              stat={t('landing.bento2.stat')}
              title={t('landing.bento2.title')}
              delay={0.1}
            />
            <BentoItem
              image="https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=400&h=300&fit=crop"
              stat={t('landing.bento3.stat')}
              title={t('landing.bento3.title')}
              delay={0.2}
            />
            <BentoItem
              image="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop"
              stat={t('landing.bento4.stat')}
              title={t('landing.bento4.title')}
              delay={0.3}
            />
            <BentoItem
              image="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop"
              stat={t('landing.bento5.stat')}
              title={t('landing.bento5.title')}
              delay={0.4}
            />
            <BentoItem
              image="https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=400&h=300&fit=crop"
              stat={t('landing.bento6.stat')}
              title={t('landing.bento6.title')}
              delay={0.5}
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-white/50 dark:bg-dark-bg/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto text-center">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold mb-8 text-primary-900 dark:text-white"
          >
            {t('landing.features_title')}
          </motion.h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="p-6 bg-white/70 dark:bg-white/10 backdrop-blur-md rounded-2xl shadow-glass"
            >
              <Recycle className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2 text-primary-900 dark:text-white">{t('landing.feature_barter_title')}</h3>
              <p className="text-secondary-600 dark:text-gray-300">{t('landing.feature_barter_desc')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="p-6 bg-white/70 dark:bg-white/10 backdrop-blur-md rounded-2xl shadow-glass"
            >
              <Zap className="w-12 h-12 text-accent mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2 text-primary-900 dark:text-white">{t('landing.feature_qr_title')}</h3>
              <p className="text-secondary-600 dark:text-gray-300">{t('landing.feature_qr_desc')}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="p-6 bg-white/70 dark:bg-white/10 backdrop-blur-md rounded-2xl shadow-glass"
            >
              <Leaf className="w-12 h-12 text-secondary-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2 text-primary-900 dark:text-white">{t('landing.feature_eco_title')}</h3>
              <p className="text-secondary-600 dark:text-gray-300">{t('landing.feature_eco_desc')}</p>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}

