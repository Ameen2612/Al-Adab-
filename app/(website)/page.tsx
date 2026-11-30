import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/utils/supabase/server'
import { ArrowRight, BookOpen, MoonStar, Cpu, MapPin, Clock, GraduationCap, FileText, PhoneCall } from 'lucide-react'

export const revalidate = 300 // refresh the news list every 5 minutes

const teaching = [
  {
    icon: BookOpen,
    title: 'Western education',
    text: 'Sciences, Arts and Commercial subjects taught to the national curriculum, with focused WAEC, NECO and JAMB preparation.',
  },
  {
    icon: MoonStar,
    title: 'Islamic studies',
    text: "Tahfeez (Qur'an memorisation), Arabic language and Fiqh, built into the daily timetable rather than added after school.",
  },
  {
    icon: Cpu,
    title: 'Practical skills',
    text: 'Coding, robotics, entrepreneurship and public speaking, so students leave ready for work and further study.',
  },
]

const steps = [
  { title: 'Apply online', text: 'Fill the short form in about 10 minutes. No paperwork needed at this stage.' },
  { title: 'Entrance assessment', text: "We contact you with a date for your child's assessment and a short interview." },
  { title: 'Resume with us', text: 'Pay the first-term fees, collect uniforms, and your child gets their portal login.' },
]

const campus = ['/school.jpg', '/NewSchool.jpg', '/Adab.jpg', '/Schoolbg.jpg']

export default async function LandingPage() {
  const supabase = await createClient()
  const { data: posts } = await supabase
    .from('posts')
    .select('id, title, slug, excerpt, created_at')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(3)

  return (
    <div className="bg-white text-brand-950 selection:bg-brand-100 selection:text-brand-900">

      {/* HERO */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <Image src="/Main.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/70 via-brand-900/70 to-brand-900" />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-16 pb-24 md:pt-24 md:pb-32">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs sm:text-sm font-semibold">
            <span className="h-2 w-2 rounded-full bg-brand-300" /> Admissions open · 2026/2027 session
          </span>

          <h1 className="mt-6 text-5xl sm:text-6xl md:text-7xl font-extrabold leading-[1.05]">
            Knowledge is light.
          </h1>
          <p className="mt-6 max-w-2xl text-lg sm:text-xl text-brand-100 leading-relaxed">
            Western education and Islamic upbringing under one roof. We prepare students for WAEC, NECO and JAMB while raising them with sound character and faith.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/admissions/apply" className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-brand-900 px-7 py-3.5 font-bold hover:bg-brand-50 transition-colors">
              Start an application <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/contact" className="inline-flex items-center justify-center rounded-full border border-white/40 px-7 py-3.5 font-bold hover:bg-white/10 transition-colors">
              Book a school visit
            </Link>
          </div>
        </div>
      </section>

      {/* QUICK FACTS */}
      <section className="relative -mt-10 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-3 gap-px rounded-2xl overflow-hidden bg-brand-100 shadow-xl shadow-brand-900/10">
          {[
            { icon: GraduationCap, big: 'JSS 1 – SSS 2', small: 'Classes admitting now' },
            { icon: MoonStar, big: 'Tahfeez & Arabic', small: 'In the daily timetable' },
            { icon: MapPin, big: 'Gbede-Ogun, Ibadan', small: 'Off Akanran Road' },
          ].map(f => (
            <div key={f.big} className="bg-white p-5 sm:p-6 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-brand-50 text-brand-600"><f.icon className="w-6 h-6" /></div>
              <div>
                <p className="font-bold text-brand-950">{f.big}</p>
                <p className="text-sm text-slate-500">{f.small}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NUMBERS */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-16">
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            { v: '15+', l: 'Years of teaching' },
            { v: '1,200+', l: 'Students enrolled' },
            { v: '85+', l: 'Teaching & support staff' },
          ].map(s => (
            <div key={s.l}>
              <p className="font-display text-3xl sm:text-5xl font-extrabold text-brand-600">{s.v}</p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHAT WE TEACH */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20">
        <p className="text-sm font-bold uppercase tracking-widest text-brand-600">What we teach</p>
        <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">One school day, three kinds of growth</h2>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {teaching.map((t, i) => (
            <div key={t.title} className="rounded-2xl border border-brand-100 bg-brand-50/60 p-7">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-brand-600 text-white"><t.icon className="w-6 h-6" /></div>
                <span className="font-display text-4xl font-extrabold text-brand-200">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-xl font-bold">{t.title}</h3>
              <p className="mt-2 text-slate-600 leading-relaxed">{t.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CAMPUS */}
      <section className="bg-brand-50 py-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Our campus</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">See where your child will learn</h2>
            </div>
            <Link href="/gallery" className="hidden sm:inline-flex items-center gap-1 font-bold text-brand-600 hover:text-brand-800">
              View the full gallery <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {campus.map((src, i) => (
              <div key={src} className={`relative overflow-hidden rounded-2xl ${i === 0 ? 'col-span-2 md:col-span-2 aspect-[16/10]' : 'aspect-square'}`}>
                <Image src={src} alt="Al-Adab campus" fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover hover:scale-105 transition-transform duration-500" />
              </div>
            ))}
          </div>
          <Link href="/gallery" className="sm:hidden mt-6 inline-flex items-center gap-1 font-bold text-brand-600">View the full gallery <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </section>

      {/* PRINCIPAL */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20 grid md:grid-cols-5 gap-10 items-center">
        <div className="md:col-span-2 relative aspect-[4/5] rounded-3xl overflow-hidden bg-brand-100">
          <Image src="/principal.jpg" alt="The Principal, Mr. Yinus Aiwinnilomo" fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
        </div>
        <div className="md:col-span-3">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">From the Principal</p>
          <blockquote className="mt-3 font-display text-2xl sm:text-3xl font-bold leading-snug">
            &ldquo;At Al-Adab, education goes beyond the classroom. We nurture the whole child: heart, mind and soul.&rdquo;
          </blockquote>
          <p className="mt-6 font-bold text-lg">Mr. Yinus Aiwinnilomo</p>
          <p className="text-slate-500">Principal</p>
          <Link href="/about" className="mt-6 inline-flex items-center gap-1 font-bold text-brand-600 hover:text-brand-800">Read the full message <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </section>

      {/* PARENTS: 3 STEPS */}
      <section className="bg-brand-900 text-white py-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-300">For parents</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">Joining Al-Adab in three steps</h2>
          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl bg-white/5 border border-white/10 p-7">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-300 text-brand-950 font-extrabold">{i + 1}</span>
                <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-brand-100 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWS */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-brand-600">School news</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">What&apos;s happening</h2>
          </div>
          <Link href="/blog" className="inline-flex items-center gap-1 font-bold text-brand-600 hover:text-brand-800">All news <ArrowRight className="w-4 h-4" /></Link>
        </div>

        {posts && posts.length > 0 ? (
          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {posts.map(p => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="group rounded-2xl border border-brand-100 p-6 hover:border-brand-300 hover:shadow-lg transition-all">
                <p className="text-xs font-semibold text-brand-600">{new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <h3 className="mt-2 text-lg font-bold group-hover:text-brand-600 transition-colors">{p.title}</h3>
                {p.excerpt && <p className="mt-2 text-sm text-slate-600 line-clamp-3">{p.excerpt}</p>}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-8 text-slate-500">News and announcements will appear here.</p>
        )}
      </section>

      {/* CALL TO ACTION */}
      <section className="px-4 sm:px-8 pb-20">
        <div className="max-w-6xl mx-auto rounded-3xl bg-brand-600 text-white p-10 sm:p-14 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold">Ready to join the Al-Adab family?</h2>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/admissions/apply" className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-brand-900 px-7 py-3.5 font-bold hover:bg-brand-50">
              <FileText className="w-5 h-5" /> Start an application
            </Link>
            <a href="tel:+2349064330233" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/50 px-7 py-3.5 font-bold hover:bg-white/10">
              <PhoneCall className="w-5 h-5" /> Call admissions
            </a>
          </div>
          <p className="mt-6 text-sm text-brand-100 inline-flex items-center gap-2 justify-center"><Clock className="w-4 h-4" /> Visit us Mon–Fri, 8am–3pm</p>
        </div>
      </section>
    </div>
  )
}
