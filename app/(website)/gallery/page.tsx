import { createClient } from '@/utils/supabase/server'
import GalleryGrid from './GalleryGrid'

export const revalidate = 300
export const metadata = { title: 'Gallery | Al-Adab Group of Schools' }

export default async function GalleryPage() {
  const supabase = await createClient()
  const { data: images } = await supabase.from('gallery').select('*').order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-brand-50 pb-24">
      <div className="bg-brand-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-6 pb-16 pt-16 md:pt-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-300">School gallery</p>
            <h1 className="mt-3 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] md:text-6xl">Moments of learning, joy and growth</h1>
          </div>
          <p className="max-w-sm text-brand-100">Photos from classrooms, events and campus life. Updated by the school.</p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6 pt-8">
        <GalleryGrid images={images || []} />
      </div>
    </div>
  )
}
