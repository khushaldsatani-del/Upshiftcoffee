import { pageMeta } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import Account from '@/components/sections/Account/Account'

export const metadata = pageMeta({
  title: 'Account',
  description: 'Sign in to your Upshift account.',
  path: '/account',
  noindex: true,
})

export default function AccountPage() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Account />
      </main>
      <Footer />
    </>
  )
}
