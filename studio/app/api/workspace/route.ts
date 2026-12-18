import { save, valid } from '../../../lib/store'
export async function PUT(req: Request) {
  if (
    !req.headers.get('content-type')?.startsWith('application/json') ||
    req.headers.get('x-leanmath') !== 'studio' ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  )
    return new Response(null, { status: 403 })
  const text = await req.text()
  const data =
    text.length < 2000000
      ? await Promise.resolve()
          .then(() => JSON.parse(text))
          .catch(() => null)
      : null
  if (!data || !valid(data)) return new Response(null, { status: 400 })
  const rev = save(data)
  return Response.json({ rev }, { status: rev ? 200 : 409 })
}
