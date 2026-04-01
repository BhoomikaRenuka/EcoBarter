import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'

import LocationPicker, { type LatLng } from '../components/maps/LocationPicker'
import { http } from '../api/http'
import { createCampaign } from '../store/campaignsSlice'

const schema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(4000),
  category: z.string().min(2).max(60),
  location: z.string().min(2).max(140),
  dateTime: z.string().min(1),
  maxParticipants: z.number().min(1).max(100000),
})

type FormValues = z.infer<typeof schema>

export default function CreateCampaignPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch<any>()
  const navigate = useNavigate()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [coords, setCoords] = useState<LatLng>({ lat: 28.6139, lng: 77.209 })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: 'Cleanup',
      maxParticipants: 100,
    },
  })

  async function uploadImageIfAny() {
    if (!imageFile) return null
    const form = new FormData()
    form.append('files', imageFile)
    const res = await http.post('/api/media/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    const urls = res.data.urls as string[]
    return urls?.[0] || null
  }

  async function onSubmit(values: FormValues) {
    try {
      setBusy(true)
      setError(null)
      const imageUrl = await uploadImageIfAny()

      const payload = {
        title: values.title,
        description: values.description,
        category: values.category,
        location: values.location,
        coordinates: coords,
        dateTime: values.dateTime,
        maxParticipants: values.maxParticipants,
        imageUrl,
      }

      const action = await dispatch(createCampaign(payload))
      const created = action?.payload
      if (created?._id) navigate(`/campaigns/${created._id}`)
      else navigate('/campaigns')
    } catch (e: any) {
      setError(e?.response?.data?.message || e.message || t('errors.failed_create_campaign'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-white">{t('campaign.create.title')}</h1>
        <p className="text-sm text-white/60 mt-2">{t('campaign.create.subtitle')}</p>
      </div>

      <form className="rounded-2xl border border-white/10 bg-white/5 p-5" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_title')}</label>
            <input
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('title')}
              placeholder={t('campaign.create.f_title_ph')}
            />
            {errors.title && <div className="text-xs text-red-300 mt-1">{errors.title.message}</div>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_description')}</label>
            <textarea
              className="w-full min-h-[120px] rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('description')}
              placeholder={t('campaign.create.f_description_ph')}
            />
            {errors.description && <div className="text-xs text-red-300 mt-1">{errors.description.message}</div>}
          </div>

          <div>
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_category')}</label>
            <input
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('category')}
              placeholder={t('campaign.create.f_category_ph')}
            />
            {errors.category && <div className="text-xs text-red-300 mt-1">{errors.category.message}</div>}
          </div>

          <div>
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_location')}</label>
            <input
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('location')}
              placeholder={t('campaign.create.f_location_ph')}
            />
            {errors.location && <div className="text-xs text-red-300 mt-1">{errors.location.message}</div>}
          </div>

          <div>
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_datetime')}</label>
            <input
              type="datetime-local"
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('dateTime')}
            />
            {errors.dateTime && <div className="text-xs text-red-300 mt-1">{errors.dateTime.message}</div>}
          </div>

          <div>
            <label className="block text-xs text-white/70 mb-2">{t('campaign.create.f_max_participants')}</label>
            <input
              type="number"
              min={1}
              step={1}
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 outline-none focus:border-emerald-400/60"
              {...register('maxParticipants', { valueAsNumber: true })}
            />
            {errors.maxParticipants && <div className="text-xs text-red-300 mt-1">{errors.maxParticipants.message}</div>}
          </div>
        </div>

        <div className="mt-5">
          <LocationPicker value={coords} onChange={setCoords} />
          <div className="text-xs text-white/60 mt-2">
            {t('campaign.create.map_hint', { lat: coords.lat.toFixed(4), lng: coords.lng.toFixed(4) })}
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs text-white/70 mb-2">{t('campaign.create.image_label')}</label>
          <input
            type="file"
            accept="image/*"
            className="w-full text-white/70"
            onChange={(e) => setImageFile((e.target.files || [])[0] || null)}
          />
        </div>

        {error && <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-red-100 mt-4">{error}</div>}

        <button
          disabled={busy}
          className="mt-5 w-full rounded-xl bg-emerald-500/90 hover:bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {busy ? t('campaign.create.creating') : t('campaign.create.submit')}
        </button>
      </form>
    </div>
  )
}

