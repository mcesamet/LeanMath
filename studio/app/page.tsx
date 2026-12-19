import Studio from '../components/Studio'
import { read } from '../lib/store'
export const dynamic = 'force-dynamic'
export default function Page() {
  return <Studio initial={read()} demo={process.env.LEANMATH_DEMO === '1'} />
}
