// Great Buildings since the prestige rework, from the game's own data: the per-building
// metadata the client downloads, taken from a network capture of the live servers cleaned by
// scripts/har-extract.ts. Writes data/gb-prestige.json (breakpoint values and the first ten
// level costs, see src/core/gb-prestige.ts) and the bonus icons in public/bonus-icons/.
//   pnpm har-extract ~/Downloads/live.har live   (then delete the .har)
//   pnpm gb-prestige [live]

import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { cutIcons } from "./icon-sheet"
import { assetOfImage } from "./merge-game"
import {
  PrestigeSchema,
  COPPER_MAX_LEVEL,
  GOLD_MAX_LEVEL,
  type PrestigeColumn,
  type Prestige,
} from "../src/core/gb-prestige"

// Values that are amounts, not percentages
const AMOUNTS = new Set([
  "happiness",
  "population",
  "aid_goods",
  "plunder_goods",
  "military_ally_boost",
  "science_ally_boost",
])

type GameValue = { value?: number; amount?: number }
type GameBonus = {
  type: string
  targetedFeature?: string
  bonusCategory: { value: string }
  valuesMap: Record<string, GameValue>
}
type GameGreatBuilding = {
  __class__: string
  asset_id?: string
  id: string
  name: string
  maxTier: { value: "copper" | "gold" }
  strategy_points_for_upgrade: number[]
  bonuses: { tier: { value: "copper" | "gold" }; bonuses: GameBonus[] }[]
}

const ICONS = "public/bonus-icons"
// Icon names in the game's sheet: icon_great_building_bonus_<name>
const ICON_NAMES: Record<string, string> = {
  aid_boost: "aid_blueprints",
  clan_goods: "guild_goods",
  clan_goods_extended: "guild_goods_adjacent_era",
  double_collection: "double_collect",
  happiness: "happy",
  money: "coins",
  money_boost: "coins",
  previous_era_goods: "previous_era_good_production",
  quest_boost: "scroll",
  random_goods: "goods",
  strategy_points: "forgepoints",
  supplies_boost: "supplies",
  totem_drop: "relic_hunt",
}
const CONTEXT_ICONS: Record<string, string> = {
  battleground: "_gbg",
  guild_expedition: "_gex",
  guild_raids: "_gr",
}
// Army bonuses: which army, which value
const ARMY_ICONS: Record<string, string> = {
  military_boost: "attacking_all",
  fierce_resistance: "defending_all",
  advanced_tactics: "attacking_defending_all",
  attack_boost: "attacking_attack",
  attacker_defense_boost: "attacking_defense",
  defender_attack_boost: "defending_attack",
  defense_boost: "defending_defense",
}
const MULTIPLIED = new Set([
  "attack_boost",
  "attacker_defense_boost",
  "defender_attack_boost",
  "defense_boost",
])

function iconName(bonus: string, context: string): string {
  const army = ARMY_ICONS[bonus]
  if (!army) return ICON_NAMES[bonus] ?? bonus
  const multiplier = MULTIPLIED.has(bonus) || context !== "all" ? "_multiplier" : ""
  // Alcatraz's GBG attack and defense for both armies is the only plain one with a context
  const plain = bonus === "advanced_tactics" && context !== "all"
  return `${army}${CONTEXT_ICONS[context] ?? ""}${plain ? "" : multiplier}`
}

// [name, x, y, width, height, offset x, offset y, source width, source height, rotated]
// Cuts the bonus icons out of the game's sheet into public/bonus-icons/<name>.png
const writeIcons = (capture: string, names: Set<string>) =>
  cutIcons(
    capture,
    new Map([...names].map((name) => [name, `icon_great_building_bonus_${name}`])),
    ICONS,
  )

const normalize = (name: string) =>
  name
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z]/g, "")

function column(tier: "copper" | "gold", bonus: GameBonus): PrestigeColumn {
  const milestones = Object.entries(bonus.valuesMap)
    .map(([level, { value = 0, amount }]) => ({
      level: Number(level),
      value,
      // -1: no count for this bonus
      ...(amount !== undefined && amount >= 0 && { count: amount }),
    }))
    .sort((a, b) => a.level - b.level)
  return {
    bonus: bonus.type,
    context: bonus.targetedFeature ?? "all",
    tier,
    percent: bonus.bonusCategory.value !== "productionBonus" && !AMOUNTS.has(bonus.type),
    milestones,
  }
}

async function main() {
  const capture = `scripts/.cache/har/${process.argv[2] ?? "live"}`
  // Ours by the game id in their wiki picture (".../X_SS_IronAge_Landmark2-<hash>.png"), else
  // by English name (a capture of an English server)
  const wiki = readdirSync("data/great-buildings")
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(`data/great-buildings/${file}`, "utf8")))
  const ours = new Map<string, string>()
  for (const gb of wiki as { id: string; name: { en: string }; image?: string }[]) {
    const asset = assetOfImage(gb.image)
    if (asset) ours.set(asset, gb.id)
    ours.set(normalize(gb.name.en), gb.id)
  }

  const buildings: Record<string, Prestige> = {}
  for (const file of readdirSync(capture).filter((f) => f.includes("metadata"))) {
    const text = readFileSync(`${capture}/${file}`, "utf8")
    if (!text.includes('"CityEntityGreatBuilding"')) continue
    const json = JSON.parse(text)
    for (const gb of (Array.isArray(json) ? json : [json]) as GameGreatBuilding[]) {
      if (gb.__class__ !== "CityEntityGreatBuilding") continue
      const id = ours.get(gb.asset_id ?? gb.id) ?? ours.get(normalize(gb.name))
      if (!id) {
        console.log(
          `${gb.name} (${gb.id}): no Great Building with that name in data/great-buildings`,
        )
        continue
      }
      buildings[id] = PrestigeSchema.parse({
        gameId: gb.id,
        maxLevel: gb.maxTier.value === "gold" ? GOLD_MAX_LEVEL : COPPER_MAX_LEVEL,
        firstTenCosts: gb.strategy_points_for_upgrade,
        columns: gb.bonuses.flatMap((tier) => tier.bonuses.map((b) => column(tier.tier.value, b))),
      })
    }
  }
  const columns = Object.values(buildings).flatMap((gb) => gb.columns)
  const icons = await writeIcons(capture, new Set(columns.map((c) => iconName(c.bonus, c.context))))
  for (const c of columns) {
    const name = iconName(c.bonus, c.context)
    if (icons.has(name)) c.icon = `${name}.png`
  }
  console.log(`${icons.size} icons in ${ICONS}`)
  const gold = Object.values(buildings).filter((gb) => gb.maxLevel > COPPER_MAX_LEVEL).length
  const count = Object.keys(buildings).length
  if (!count)
    throw new Error(`No Great Building in ${capture}: was the city loaded in the capture?`)
  console.log(`${count} Great Buildings (${gold} with the Gold tier) from ${capture}`)
  writeFileSync(
    "data/gb-prestige.json",
    JSON.stringify({ source: "live servers", extractedAt: new Date().toISOString(), buildings }) +
      "\n",
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
