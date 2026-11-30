'use client'

import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react'

const MAP = 'https://www.google.com/maps?q=' + encodeURIComponent('Al-Adab Group of Schools, Gbede-Ogun, Akanran Road, Ibadan, Nigeria') + '&output=embed'
const MAP_LINK = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Al-Adab Group of Schools, Gbede-Ogun, Akanran Road, Ibadan')

const input = 'w-full rounded-xl border border-brand-200 bg-white px-4 py-3 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20'

export default function ContactPage() {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') || '')
    const email = String(f.get('email') || '')
    const subject = String(f.get('subject') || '') || `Inquiry from ${name}`
    const message = String(f.get('message') || '')
    const body = `Name: ${name}\nContact Email: ${email}\n\nMessage:\n${message}`
    window.location.href = `mailto:aladab008@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const info = [
    { icon: MapPin, label: 'Address', body: <>Al-Adab Group of Schools,<br />Gbede-Ogun Area, Off Akanran Rd., Ibadan</> },
    { icon: Phone, label: 'Phone', body: <><a href="tel:+2349064330233" className="hover:text-brand-600">+234 906 433 0233</a><br /><a href="tel:+2349071429027" className="hover:text-brand-600">+234 907 142 9027</a></> },
    { icon: Mail, label: 'Email', body: <a href="mailto:aladab008@gmail.com" className="hover:text-brand-600">aladab008@gmail.com</a> },
    { icon: Clock, label: 'Visiting hours', body: <>Monday to Friday, 8am to 3pm</> },
  ]

  return (
    <div className="min-h-screen bg-brand-50 pb-24">
      <section className="bg-brand-900 text-white">
        <div className="mx-auto max-w-7xl px-6 pb-20 pt-16">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-300">Contact</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] md:text-6xl">We would love to hear from you</h1>
          <p className="mt-4 max-w-xl text-lg text-brand-100">Questions about admissions, fees or a school visit? Call, email or send a message below.</p>
        </div>
      </section>

      <div className="mx-auto -mt-8 grid max-w-7xl items-start gap-6 px-6 lg:grid-cols-2">
        <div className="space-y-3.5">
          {info.map(({ icon: Icon, label, body }) => (
            <div key={label} className="flex gap-4 rounded-2xl border border-brand-100 bg-white p-5">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-600">{label}</p>
                <p className="mt-1 font-medium leading-relaxed">{body}</p>
              </div>
            </div>
          ))}
          <div className="overflow-hidden rounded-2xl border border-brand-100 bg-white">
            <iframe title="Al-Adab Group of Schools on the map" src={MAP} className="h-64 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="block px-5 py-3 text-sm font-bold text-brand-600 hover:text-brand-700">Open in Google Maps &rarr;</a>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-brand-100 bg-white p-6 shadow-xl shadow-brand-900/10 md:p-9">
          <h2 className="font-display text-2xl font-extrabold">Send a message</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">Your name
              <input name="name" required type="text" className={`${input} mt-1.5 font-normal`} />
            </label>
            <label className="block text-sm font-semibold text-slate-700">Your email
              <input name="email" required type="email" className={`${input} mt-1.5 font-normal`} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">Subject
            <input name="subject" type="text" placeholder="Admissions enquiry" className={`${input} mt-1.5 font-normal`} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">Message
            <textarea name="message" required rows={6} className={`${input} mt-1.5 font-normal`} />
          </label>
          <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 font-bold text-white hover:bg-brand-700">
            <Send className="h-4 w-4" /> Send message
          </button>
          <p className="text-sm text-slate-500">This opens your email app with the message ready to send to the school.</p>
        </form>
      </div>
    </div>
  )
}
