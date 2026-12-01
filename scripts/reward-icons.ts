// Icons of the event rewards that are not a building or an item of the site (currencies, Forge
// Points, goods, consumables), cut out of the game's icon sheet into public/reward-icons/.
// scripts/build-data.ts gives each such reward the icon of the first rule its English text
// matches. Needs a capture cleaned by scripts/har-extract.ts (default: fr).
//   pnpm reward-icons [capture]

import { cutIcons } from "./icon-sheet"

export const REWARD_ICONS_DIR = "public/reward-icons"

// Icon file (without .png) -> its frame in the game's sheet, and the rewards it pictures; a
// family limits a rule to one event family's rewards ("Tickets" are Halloween's)
export const REWARD_ICONS: { icon: string; frame: string; match: RegExp; family?: string }[] = [
  { icon: "wooden_bells", frame: "winter_wooden_bells", match: /\bwooden bells?\b/ },
  { icon: "lantern_coin", frame: "winter_event_token_common", match: /\blantern coins?\b/ },
  { icon: "starlight_coin", frame: "winter_event_token_rare", match: /\bstarlight coins?\b/ },
  { icon: "master_key_parts", frame: "winter_master_key_parts", match: /\bmaster key parts?\b/ },
  { icon: "cat_charm", frame: "halloween_event_token_rare", match: /\bcat charms?\b/ },
  { icon: "bat_token", frame: "halloween_event_token_common", match: /\bbat tokens?\b/ },
  {
    icon: "halloween_ticket",
    frame: "halloween_ticket",
    match: /^\d[\d,]* tickets?\b/,
    family: "halloween",
  },
  { icon: "forge_points", frame: "strategy_points", match: /\bforge points?\b/ },
  { icon: "goods_previous", frame: "all_goods_of_previous_age", match: /\bprevious age goods\b/ },
  { icon: "goods", frame: "all_goods_of_age", match: /^\d[\d,]* goods\b/ },
  { icon: "valor_token", frame: "historical_allies_valor_token", match: /\bvalor tokens?\b/ },
  { icon: "diamonds", frame: "premium", match: /^\d[\d,]* diamonds\b/ },
  { icon: "mass_self_aid_kit", frame: "motivate_all", match: /^mass self-aid kit$/ },
  { icon: "one_up_kit", frame: "one_up_kit", match: /^one up kit$/ },
  { icon: "one_down_kit", frame: "one_down_kit", match: /^one down kit$/ },
  { icon: "renovation_kit", frame: "renovation_kit", match: /^renovation kit$/ },
  { icon: "reversion_kit", frame: "reversion_kit", match: /^reversion kit$/ },
  { icon: "store_building", frame: "store_building", match: /^store building$/ },
  {
    icon: "finish_special_production",
    frame: "rush_single_event_building_instant",
    match: /^finish special production$/,
  },
  {
    icon: "attack_attacker",
    frame: "boost_attacker_attack_large",
    match: /attack for attacking army boost$/,
  },
]

// The icon of a reward's English text, if a rule pictures it
export function rewardIcon(text: string, family?: string): string | undefined {
  const lower = text.toLowerCase().trim()
  return REWARD_ICONS.find(
    (rule) => (!rule.family || rule.family === family) && rule.match.test(lower),
  )?.icon
}

async function main() {
  const capture = `scripts/.cache/har/${process.argv[2] ?? "fr"}`
  const wanted = new Map(REWARD_ICONS.map(({ icon, frame }) => [icon, frame]))
  const written = await cutIcons(capture, wanted, REWARD_ICONS_DIR)
  console.log(`${written.size}/${wanted.size} reward icons in ${REWARD_ICONS_DIR}`)
}

if (process.argv[1]?.endsWith("reward-icons.ts")) main()
