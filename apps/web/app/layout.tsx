import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './styles.css'

export const metadata = {title:'SystemLab · Distributed systems playground',description:'Build a sharded store, run controlled experiments and trace failures.'}
export default function Layout({children}:{children:React.ReactNode}) {
 return <html lang="en" className={GeistSans.variable+' '+GeistMono.variable}><body>{children}</body></html>
}
