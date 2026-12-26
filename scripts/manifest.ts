import fs from 'fs-extra'

import { getManifest } from '../src/manifest.ts'
import { readPersonalEdgeKey } from './personalEdge.ts'
import { isFirefox, isSafari, log, r } from './utils.ts'

export async function writeManifest() {
  const key = await readPersonalEdgeKey()
  const manifest = await getManifest()
  await fs.writeJSON(
    r(
      isFirefox
        ? 'extension-firefox/manifest.json'
        : isSafari
          ? 'extension-safari/manifest.json'
          : 'extension/manifest.json',
    ),
    key ? { ...manifest, key } : manifest,
    { spaces: 2 },
  )
  log('pre', 'write manifest.json')
}

writeManifest()
