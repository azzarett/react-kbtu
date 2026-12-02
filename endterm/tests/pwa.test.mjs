import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('the installed app identity and launch URL belong to the Printroom Pages directory', async () => {
  const manifest = JSON.parse(await readFile(new URL('../public/manifest.webmanifest', import.meta.url)))
  const site = new URL('https://azzarett.github.io/react-kbtu/endterm/')
  const manifestUrl = new URL('manifest.webmanifest', site)
  const launchUrl = new URL(manifest.start_url, manifestUrl)
  // Chrome resolves the manifest ID from the launch origin, including for subdirectory installs.
  assert.equal(new URL(manifest.id, launchUrl.origin).href, site.href)
  assert.equal(launchUrl.href, site.href)
  assert.equal(new URL(manifest.scope, manifestUrl).href, site.href)
})
