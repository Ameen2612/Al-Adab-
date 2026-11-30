import Image from 'next/image'
import Link from 'next/link'

export const metadata = { title: 'About | Al-Adab Group of Schools' }

const pillars = [
  { t: 'Academic excellence', d: 'National curriculum with focused WAEC, NECO and JAMB preparation in Sciences, Arts and Commercial.' },
  { t: 'Islamic Tarbiyah', d: 'Tahfeez, Arabic and Fiqh sit inside the daily timetable, not after it.' },
  { t: 'Practical skills & extracurriculars', d: 'Clubs, sports and hands-on activities that build confidence, teamwork and skills beyond the textbook.' },
  { t: 'Discipline & service', d: 'Clear expectations, respect for teachers and each other, and a habit of service.' },
]

export default function AboutPage() {
  return (
    <div className="bg-white text-brand-950">
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <Image src="/school.jpg" alt="" fill priority className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/50 to-brand-900" />
        <div className="relative mx-auto max-w-7xl px-6 pb-28 pt-20 md:pb-32 md:pt-24">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-300">About Al-Adab</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] md:text-6xl">
            A legacy of excellence, discipline and moral upbringing since 2008.
          </h1>
        </div>
      </section>

      <section className="relative mx-auto -mt-12 grid max-w-7xl gap-6 px-6 md:grid-cols-2">
        <div className="rounded-3xl border border-brand-100 bg-white p-8 shadow-xl shadow-brand-900/10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">Our mission</p>
          <p className="mt-3 font-display text-xl font-semibold leading-snug md:text-2xl">
            To provide a conducive learning environment that fosters academic excellence, moral discipline and spiritual growth, producing well-rounded individuals capable of facing global challenges.
          </p>
        </div>
        <div className="rounded-3xl bg-brand-600 p-8 text-white shadow-xl shadow-brand-900/20">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-200">Our vision</p>
          <p className="mt-3 font-display text-xl font-semibold leading-snug md:text-2xl">
            To be a leading institution recognized globally for producing intellectual giants who are grounded in Islamic values and ethics.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pt-24 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Our history</p>
          <h2 className="mb-5 mt-2 font-display text-3xl font-extrabold leading-tight md:text-4xl">From a rented apartment to a permanent campus</h2>
          <p className="mb-4 text-lg leading-relaxed text-slate-600">
            Al-Adab School was founded in 2008 by a group of visionary educators who saw the need for a school that prioritised both Western education and Islamic Tarbiyah.
          </p>
          <p className="text-lg leading-relaxed text-slate-600">
            We began with 50 students in a small rented apartment. Today more than 1,200 learners study on our permanent campus in Gbede-Ogun, Ibadan.
          </p>
          <dl className="mt-8 flex gap-10">
            {[['2008', 'Founded'], ['50', 'First students'], ['1,200+', 'Learners today']].map(([n, l]) => (
              <div key={l}>
                <dt className="font-display text-3xl font-extrabold text-brand-600 md:text-4xl">{n}</dt>
                <dd className="text-sm text-slate-500">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <figure>
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-brand-100">
              <Image src="/OldSchool.jpg" alt="The school campus in 2015" fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover" />
            </div>
            <figcaption className="mt-2 text-sm font-semibold text-slate-500">2015 campus</figcaption>
          </figure>
          <figure className="mt-10">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-brand-100">
              <Image src="/NewSchool.jpg" alt="The school campus today" fill sizes="(max-width:1024px) 50vw, 25vw" className="object-cover" />
            </div>
            <figcaption className="mt-2 text-sm font-bold text-brand-600">Today</figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pt-24">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">How we teach</p>
        <h2 className="mb-7 mt-2 font-display text-3xl font-extrabold md:text-4xl">Character first, then results</h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.t} className="rounded-2xl bg-brand-50 p-7">
              <h3 className="font-display text-xl font-extrabold">{p.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pt-24">
        <div className="flex flex-col items-center gap-8 rounded-3xl bg-brand-100 p-8 md:flex-row md:p-10">
          <div className="relative h-48 w-48 flex-none overflow-hidden rounded-3xl">
            <Image src="/principal.jpg" alt="Mr. Yinus Aiwinnilomo, Principal" fill sizes="192px" className="object-cover" />
          </div>
          <div>
            <p className="font-display text-xl font-semibold leading-snug md:text-2xl">
              &ldquo;At Al-Adab, education goes beyond the classroom. We nurture the whole child: heart, mind and soul.&rdquo;
            </p>
            <p className="mt-4 font-bold">Mr. Yinus Aiwinnilomo</p>
            <p className="text-sm text-slate-500">Principal</p>
          </div>
        </div>
      </section>

      <section className="mx-auto my-24 max-w-7xl px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-6 py-16 text-center text-white md:py-20">
          <Image src="/Adab.jpg" alt="" fill className="object-cover opacity-30" />
          <div className="relative">
            <h2 className="font-display text-3xl font-extrabold md:text-4xl">Come and see the campus</h2>
            <p className="mx-auto mb-7 mt-3 max-w-lg text-lg text-brand-100">Book a visit, meet the teachers and see a school day for yourself. Mon–Fri, 8am–3pm.</p>
            <Link href="/contact" className="inline-block rounded-full bg-white px-7 py-3.5 font-bold text-brand-900 hover:bg-brand-50">Book a school visit</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
