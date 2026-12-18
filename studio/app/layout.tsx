import '@fontsource-variable/inter/index.css'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-500.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import 'katex/dist/katex.min.css'
import './style.css'
export const metadata = {
  title: 'LeanMath · Probability workspace',
  description: 'Design and check probability models in a local research workspace.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
