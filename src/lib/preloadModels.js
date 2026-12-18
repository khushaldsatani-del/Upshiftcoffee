import { Cache } from 'three'
import { useLoad } from '@/store/useLoad'

/**
 * Download the can models ourselves, so the loader can show real progress (bytes, not
 * just "1 of 3 files"). Each finished file goes into three.js's cache under the key its
 * GLTFLoader looks up, so useGLTF later reads it from memory instead of downloading it again.
 *
 * Content-Length is the size on the wire; if the server compressed the file, the stream
 * hands us more (decompressed) bytes than that, so each file's share is capped below 100%
 * until it has actually finished.
 */
let started = false

export function preloadModels(urls) {
  if (started || typeof window === 'undefined') return
  started = true
  Cache.enabled = true

  const files = urls.map(() => ({ got: 0, size: 0, done: false }))
  const report = () => {
    // files whose size isn't known yet count as an average-sized file
    const known = files.filter((f) => f.size > 0)
    const avg = known.length ? known.reduce((a, f) => a + f.size, 0) / known.length : 1
    let got = 0
    let total = 0
    for (const f of files) {
      const size = f.size || avg
      total += size
      got += f.done ? size : Math.min(f.got, size * 0.98)
    }
    useLoad.setState({ bytes: Math.min(1, got / total) })
  }

  urls.forEach(async (url, i) => {
    const file = files[i]
    try {
      const res = await fetch(url)
      if (!res.ok || !res.body) throw new Error(`${res.status}`)
      const encoded = res.headers.get('content-encoding')
      const length = Number(res.headers.get('content-length')) || 0
      // compressed on the wire: the decompressed file is bigger; ~2x is typical for these models
      file.size = encoded && encoded !== 'identity' ? length * 2 : length
      const reader = res.body.getReader()
      const chunks = []
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        file.got += value.byteLength
        report()
      }
      const data = new Uint8Array(file.got)
      let at = 0
      for (const c of chunks) {
        data.set(c, at)
        at += c.byteLength
      }
      Cache.add(`file:${url}`, data.buffer) // what GLTFLoader's FileLoader looks for
    } catch {
      // (the model still loads the normal way; the loader just stops waiting for this file)
    }
    file.done = true
    report()
  })
}
