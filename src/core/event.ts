// Events of the game as the beta server shows them first (data/events/<id>.json, see
// scripts/events.ts): quests, rival quests, prize lanes, and how the site shows them.

import type { LocalizedName } from "./game-item"

// A quest: its number in its line ("12", or "1a" and "1b" for a choice of branches), what to
// do, what it gives (as written by the source)
export type EventQuest = { n: string; text: string; reward: string }

// A rival quest line can hold milestone rewards between quests
export type RivalStep = EventQuest | { milestone: string }

export type GameEvent = {
  id: string
  // As the source writes it ("Halloween Event 2026"), and its family and year when known
  // (the site's own names: src/core/events.ts)
  name: string
  family?: string
  year?: number
  // The article it comes from
  source: string
  // When it ran on the beta server (ISO dates), when the article says so
  beta?: { start: string; end: string }
  quests: { main: EventQuest[]; daily: EventQuest[]; rival: RivalStep[] }
  // Prize lane: its columns (free lane, passes...) and, at each step, a prize per column
  prizes: { lanes: string[]; steps: { at: string; prizes: string[] }[] }
  // Event shops: what each sells and for how much of its currency (its icon's name,
  // "halloween event token common")
  shops?: EventShop[]
  // League tiers: the share of players reaching each, and what it gives
  leagues?: EventLeague[]
  // An advent calendar (Winter Event): what each day gives
  calendar?: { day: number; reward: string }[]
}

export type EventLeague = {
  name: string
  top: number
  rewards: { count: number; item: string }[]
}

// An offer may cap how many a player can buy (limit)
export type EventShop = {
  name: string
  offers: { item: string; price: number; currency: string; limit?: number }[]
}

// A prize as the site shows it: its text (in French too, scripts/event-texts.ts), and the
// building or item it is, when known
export type EventPrize = {
  text: LocalizedName
  link?: { kind: "building" | "item" | "ally"; id: string; name: LocalizedName; image?: string }
  // No page of its own (a currency, a consumable): its icon in public/reward-icons/
  icon?: string
}

// When it starts on the live servers (ISO date and time, data/event-live.json): a daily
// quest a day from then
export type EventLive = { start: string }

// A guide: sections of paragraphs, in French and English
export type EventGuide = { title: LocalizedName; paragraphs: LocalizedName[] }[]

// Event grid (public/data/events.json)
export type EventCard = Pick<GameEvent, "id" | "name" | "family" | "year" | "beta"> & {
  live?: EventLive
  image?: string
}

// A quest as the site shows it: its texts in English and French
export type EventPageQuest = { n: string; text: LocalizedName; reward: LocalizedName }
export type EventPageRivalStep = EventPageQuest | { milestone: LocalizedName }

// One event (public/data/events/<id>.json): texts translated, prizes linked to the site's pages
export type EventPage = Omit<GameEvent, "quests" | "prizes" | "shops" | "leagues" | "calendar"> & {
  calendar: { day: number; reward: EventPrize }[]
  leagues: {
    name: LocalizedName
    top: number
    rewards: { count: number; item: EventPrize }[]
  }[]
  live?: EventLive
  shops: {
    name: LocalizedName
    offers: { item: EventPrize; price: number; currency: LocalizedName; limit?: number }[]
  }[]
  // How the event works, written by hand (data/event-guides.json)
  guide?: EventGuide
  quests: { main: EventPageQuest[]; daily: EventPageQuest[]; rival: EventPageRivalStep[] }
  prizes: { lanes: LocalizedName[]; steps: { at: string; prizes: EventPrize[] }[] }
}
