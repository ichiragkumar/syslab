import { GeistMono } from "geist/font/mono";
import "lenis/dist/lenis.css";
import "./figtree/font.css";
import "./styles.css";

export const metadata = {
  title: "SystemLab · Learn system design by doing",
  description: "Trace a request, split a database and measure what changes. A hands-on system design lab for developers.",
};
const initialTheme = `try{document.documentElement.dataset.theme=JSON.parse(localStorage.getItem('systemlab.theme'))==='dark'?'dark':'light'}catch{document.documentElement.dataset.theme='light'}`;
export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en" className={GeistMono.variable} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html:initialTheme}}/></head>
    <body>{children}</body>
  </html>;
}
