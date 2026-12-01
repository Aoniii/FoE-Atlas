// Icons cut out of the game's icon sheet (shared/icons/icons_0-<hash>.png), whose frames a
// capture cleaned by scripts/har-extract.ts holds (assets_shared_icons_icons_0-*.json, and the
// sheet's address in icon-sheets.json). The sheet itself comes from the game's public image
// server. Used by scripts/gb-prestige.ts (bonus icons) and scripts/reward-icons.ts.

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { PNG } from "pngjs"

type Frame = [string, number, number, number, number, ...unknown[]]

// Writes <dir>/<name>.png for each name -> frame of the sheet; the folder is emptied first.
// Returns the names written (a frame missing from the sheet is reported and skipped)
export async function cutIcons(
  capture: string,
  wanted: Map<string, string>,
  dir: string,
): Promise<Set<string>> {
  const sheetJson = readdirSync(capture).find((f) =>
    /assets_shared_icons_icons_0-.*\.json$/.test(f),
  )
  const sheetUrl = (
    JSON.parse(readFileSync(`${capture}/icon-sheets.json`, "utf8")) as string[]
  ).find((url) => /\/shared\/icons\/icons_0-[^/]+\.png$/.test(url))
  if (!sheetJson || !sheetUrl) throw new Error(`No icon sheet in ${capture}: run pnpm har-extract`)
  const frames = new Map(
    (JSON.parse(readFileSync(`${capture}/${sheetJson}`, "utf8")).frames as Frame[]).map((f) => [
      f[0],
      f,
    ]),
  )
  const response = await fetch(sheetUrl)
  if (!response.ok) throw new Error(`${sheetUrl}: HTTP ${response.status}`)
  const sheet = PNG.sync.read(Buffer.from(await response.arrayBuffer()))
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const written = new Set<string>()
  for (const [name, frameName] of wanted) {
    const frame = frames.get(frameName)
    if (!frame) {
      console.log(`No icon ${frameName} for ${name}`)
      continue
    }
    const [, x, y, width, height] = frame
    const rotated = frame[9] === true
    // A rotated frame is stored a quarter turn clockwise: read it back counterclockwise
    const icon = new PNG({ width, height })
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const [sx, sy] = rotated ? [x + (height - 1 - row), y + col] : [x + col, y + row]
        const from = (sy * sheet.width + sx) * 4
        const to = (row * width + col) * 4
        sheet.data.copy(icon.data, to, from, from + 4)
      }
    }
    writeFileSync(`${dir}/${name}.png`, PNG.sync.write(icon))
    written.add(name)
  }
  return written
}
