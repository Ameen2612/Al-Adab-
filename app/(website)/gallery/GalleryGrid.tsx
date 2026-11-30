'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { X, ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react'

export default function GalleryGrid({ images }: { images: any[] }) {
  const [category, setCategory] = useState('All')
  const [open, setOpen] = useState<number | null>(null)

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(images.map((i) => i.category || 'General')))],
    [images]
  )
  const shown = useMemo(
    () => (category === 'All' ? images : images.filter((i) => (i.category || 'General') === category)),
    [images, category]
  )

  const step = useCallback(
    (d: number) => setOpen((o) => (o === null || shown.length === 0 ? o : (o + d + shown.length) % shown.length)),
    [shown.length]
  )

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, step])

  const current = open !== null ? shown[open] : null

  return (
    <>
      {categories.length > 2 && (
        <div className="mb-6 flex flex-wrap gap-2.5">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setOpen(null) }}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                c === category ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-200 bg-white text-slate-700 hover:border-brand-400'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
        {shown.map((img, idx) => (
          <button
            key={img.id}
            onClick={() => setOpen(idx)}
            className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-100 text-left"
          >
            <Image
              src={img.image_url}
              alt={img.caption || 'School photo'}
              fill
              sizes="(max-width:1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/80 to-transparent p-4 pt-12 text-white">
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-300">{img.category || 'General'}</p>
              {img.caption && <p className="mt-0.5 line-clamp-2 text-sm font-semibold md:text-[15px]">{img.caption}</p>}
            </div>
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="flex flex-col items-center py-24 text-slate-500">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-100">
            <ImageIcon className="h-9 w-9 text-brand-600" />
          </div>
          <p className="text-lg font-semibold">No photos uploaded yet.</p>
          <p className="text-sm">Check back soon.</p>
        </div>
      )}

      {current && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-brand-950/95 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <div className="flex justify-end p-4">
            <button aria-label="Close" onClick={() => setOpen(null)} className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="relative mx-auto min-h-0 w-full max-w-6xl flex-1 px-4" onClick={(e) => e.stopPropagation()}>
            <Image src={current.image_url} alt={current.caption || 'School photo'} fill sizes="100vw" className="object-contain" priority />
          </div>
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 p-4 text-white" onClick={(e) => e.stopPropagation()}>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-300">{current.category || 'General'}</p>
              {current.caption && <p className="truncate text-lg font-semibold">{current.caption}</p>}
            </div>
            {shown.length > 1 && (
              <div className="flex flex-none gap-2">
                <button aria-label="Previous photo" onClick={() => step(-1)} className="rounded-full bg-white/10 p-3 hover:bg-white/20"><ChevronLeft className="h-5 w-5" /></button>
                <button aria-label="Next photo" onClick={() => step(1)} className="rounded-full bg-white p-3 text-brand-900 hover:bg-brand-50"><ChevronRight className="h-5 w-5" /></button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
