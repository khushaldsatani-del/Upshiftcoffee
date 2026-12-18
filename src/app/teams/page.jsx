import { pageMeta } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import TeamsHero from '@/components/sections/Teams/TeamsHero'
import TeamsForm from '@/components/sections/Teams/TeamsForm'
import TeamsQuotes from '@/components/sections/Teams/TeamsQuotes'

export const metadata = pageMeta({
  title: 'Office Cold Brew Delivery for Teams',
  description:
    'Upshift for teams: cases of performance cold brew delivered to your office, recurring and invoiced. Ask for a custom quote.',
  path: '/teams',
  image: '/og/teams.jpg',
})

export default function TeamsPage() {
  return (
    <>
      <Navbar />
      <main id="main">
        <TeamsHero />
        <TeamsForm />
        <TeamsQuotes />
      </main>
      <Footer />
    </>
  )
}
