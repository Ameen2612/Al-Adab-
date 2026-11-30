import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'

export const revalidate = 300
export const metadata = { title: 'School news | Al-Adab Group of Schools' }

const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function Cover({ post }: { post: any }) {
  return post.image_url ? (
    <Image src={post.image_url} alt={post.title} fill sizes="(max-width:1024px) 100vw, 40vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
  ) : (
    <div className="absolute inset-0 flex items-center justify-center bg-brand-100 font-display text-5xl font-extrabold text-brand-300">Aa</div>
  )
}

export default async function BlogPage() {
  const supabase = await createClient()
  const { data } = await supabase.from('posts').select('*').eq('published', true).order('created_at', { ascending: false })
  const posts = data || []
  const [latest, ...rest] = posts

  return (
    <div className="min-h-screen bg-brand-50 pb-24">
      <div className="mx-auto max-w-7xl px-6 pt-16">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">School news</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] md:text-6xl">Updates, stories and achievements</h1>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-6 pt-10">
        {latest && (
          <Link href={`/blog/${latest.slug}`} className="group grid overflow-hidden rounded-3xl bg-brand-900 text-white lg:grid-cols-2">
            <div className="relative min-h-[260px] lg:min-h-[340px]"><Cover post={latest} /></div>
            <div className="flex flex-col justify-center p-8 md:p-12">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-300">Latest · {day(latest.created_at)}</p>
              <h2 className="mb-4 mt-3 font-display text-3xl font-extrabold leading-tight md:text-4xl">{latest.title}</h2>
              <p className="mb-6 line-clamp-3 text-brand-100">{latest.excerpt}</p>
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-3 text-sm font-bold text-brand-900">
                Read the story <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        )}

        {rest.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white transition-shadow hover:shadow-xl">
                <div className="relative aspect-[16/10] overflow-hidden bg-brand-100"><Cover post={post} /></div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-bold text-brand-600">{day(post.created_at)}</p>
                  <h3 className="mb-2 mt-2 line-clamp-2 font-display text-xl font-extrabold leading-tight group-hover:text-brand-600">{post.title}</h3>
                  <p className="line-clamp-3 text-sm text-slate-600">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {posts.length === 0 && (
          <div className="rounded-3xl border border-dashed border-brand-200 bg-white p-12 text-center">
            <p className="font-display text-2xl font-extrabold">News and announcements will appear here</p>
            <p className="mx-auto mt-2 max-w-md text-slate-600">Check back soon for updates from the school.</p>
          </div>
        )}
      </div>
    </div>
  )
}
