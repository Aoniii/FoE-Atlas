import { Link, getRouteApi } from "@tanstack/react-router"
import { ArrowLeft, ExternalLink } from "lucide-react"
import type { EventGuide, EventPage, EventPageRivalStep, EventPrize } from "@/core/event"
import { localized, useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { formatNumber } from "@/wiki/format"
import { rememberEventScroll, useRestoredEventScroll, type EventTab } from "./event-origin"
import { eventTime, eventTitle, questDay } from "./format"

const route = getRouteApi("/events/$id")

const backClass =
  "inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
const cellClass = "border-b px-3 py-2 align-top"
const headClass = "border-b px-3 py-2 text-left font-medium"

type Tab = "guide" | "main" | "daily" | "rival" | "prizes" | "calendar" | "shops" | "leagues"

// One event: its quests, its rival quests and its prize lane, each tab only when the event
// has some (Forge Friday is only shops)
export function EventPage() {
  const { t, locale } = useI18n()
  const { event } = route.useLoaderData()
  const tabs: Tab[] = [
    ...(event.guide ? (["guide"] as const) : []),
    ...(event.quests.main.length ? (["main"] as const) : []),
    ...(event.quests.daily.length ? (["daily"] as const) : []),
    ...(event.quests.rival.length ? (["rival"] as const) : []),
    ...(event.prizes.steps.length ? (["prizes"] as const) : []),
    ...(event.calendar.length ? (["calendar"] as const) : []),
    ...(event.shops.length ? (["shops"] as const) : []),
    ...(event.leagues.length ? (["leagues"] as const) : []),
  ]
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const tab: Tab = search.tab && tabs.includes(search.tab) ? search.tab : tabs[0]
  // Back from a prize or an offer: where the page was left
  useRestoredEventScroll(event.id, tab)
  const setTab = (value: Tab) =>
    navigate({ search: { tab: value }, replace: true, resetScroll: false })
  const site = new URL(event.source).hostname

  return (
    <div className="flex flex-col gap-6">
      <Link to="/events" className={backClass}>
        <ArrowLeft className="size-4" />
        {t.events.back}
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{eventTitle(event, locale)}</h1>
        {event.live && (
          <p className="font-medium">
            {t.events.live.replace("{start}", eventTime(event.live.start, locale))}
          </p>
        )}
        <a
          href={event.source}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          {t.events.source.replace("{site}", site)}
          <ExternalLink className="size-3.5" />
        </a>
      </header>

      <div className="flex flex-wrap gap-1 border-b">
        {tabs.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
              tab === value
                ? "border-primary font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.events[value]}
            {(value === "main" || value === "daily" || value === "rival") && (
              <span className="ml-1.5 text-xs text-muted-foreground">
                {questCount(value === "rival" ? event.quests.rival : event.quests[value])}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "main" && <QuestTable quests={event.quests.main} />}
      {tab === "daily" && <QuestTable quests={event.quests.daily} start={event.live?.start} />}
      {tab === "rival" && <QuestTable quests={event.quests.rival} />}
      {tab === "guide" && event.guide && <Guide guide={event.guide} />}
      {tab === "shops" && <Shops event={event.id} shops={event.shops} />}
      {tab === "leagues" && <Leagues event={event.id} leagues={event.leagues} />}
      {tab === "calendar" && (
        <Calendar event={event.id} days={event.calendar} start={event.live?.start} />
      )}
      {tab === "prizes" && (
        <PrizeTable event={event.id} lanes={event.prizes.lanes} steps={event.prizes.steps} />
      )}
    </div>
  )
}

const questCount = (steps: EventPageRivalStep[]) => steps.filter((s) => "n" in s).length

// A quest per row; daily quests with their day on the live servers, when known: the k-th
// daily quest on the k-th day, whatever its number (the Winter Event's go on from 39)
function QuestTable({ quests, start }: { quests: EventPageRivalStep[]; start?: string }) {
  const { t, locale } = useI18n()
  if (!quests.length) return <p className="text-muted-foreground">{t.events.none}</p>
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className={cn(headClass, "w-12")}>#</th>
            {start && <th className={cn(headClass, "w-28")}>{t.events.day}</th>}
            <th className={headClass}>{t.events.quest}</th>
            <th className={cn(headClass, "w-48")}>{t.events.reward}</th>
          </tr>
        </thead>
        <tbody>
          {quests.map((quest, k) =>
            "n" in quest ? (
              <tr key={k} className="last:[&>td]:border-0">
                <td className={cn(cellClass, "font-mono text-muted-foreground")}>{quest.n}</td>
                {start && (
                  <td className={cn(cellClass, "whitespace-nowrap")}>
                    {questDay(start, k + 1, locale)}
                  </td>
                )}
                <td className={cellClass}>{localized(quest.text, locale)}</td>
                <td className={cellClass}>{localized(quest.reward, locale)}</td>
              </tr>
            ) : (
              <tr key={k} className="bg-primary/5 last:[&>td]:border-0">
                <td className={cellClass} />
                {start && <td className={cellClass} />}
                <td className={cn(cellClass, "font-medium")}>{t.events.milestone}</td>
                <td className={cn(cellClass, "font-medium")}>
                  {localized(quest.milestone, locale)}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  )
}

function PrizeTable({
  event,
  lanes,
  steps,
}: {
  event: string
  lanes: EventPage["prizes"]["lanes"]
  steps: EventPage["prizes"]["steps"]
}) {
  const { t, locale } = useI18n()
  if (!steps.length) return <p className="text-muted-foreground">{t.events.none}</p>
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className={cn(headClass, "w-16")}>{t.events.step}</th>
            {lanes.map((lane) => (
              <th key={lane.en} className={headClass}>
                {localized(lane, locale)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {steps.map((step) => (
            <tr key={step.at} className="last:[&>td]:border-0">
              <td className={cn(cellClass, "font-mono text-muted-foreground")}>{step.at}</td>
              {step.prizes.map((prize, k) => (
                <td key={k} className={cellClass}>
                  <Prize prize={prize} event={event} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Advent calendar: a reward per day, with its date on the live servers when known
function Calendar({
  event,
  days,
  start,
}: {
  event: string
  days: EventPage["calendar"]
  start?: string
}) {
  const { t, locale } = useI18n()
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <th className={cn(headClass, "w-12")}>#</th>
            {start && <th className={cn(headClass, "w-28")}>{t.events.day}</th>}
            <th className={headClass}>{t.events.reward}</th>
          </tr>
        </thead>
        <tbody>
          {days.map(({ day, reward }) => (
            <tr key={day} className="last:[&>td]:border-0">
              <td className={cn(cellClass, "font-mono text-muted-foreground")}>{day}</td>
              {start && (
                <td className={cn(cellClass, "whitespace-nowrap")}>
                  {questDay(start, day, locale)}
                </td>
              )}
              <td className={cellClass}>
                <Prize prize={reward} event={event} tab="calendar" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// How the event works, section by section
function Guide({ guide }: { guide: EventGuide }) {
  const { locale } = useI18n()
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      {guide.map((section) => (
        <section key={section.title.en} className="flex flex-col gap-2">
          <h2 className="font-medium">{localized(section.title, locale)}</h2>
          {section.paragraphs.map((paragraph, k) => (
            <p key={k} className="text-sm leading-relaxed text-muted-foreground">
              {localized(paragraph, locale)}
            </p>
          ))}
        </section>
      ))}
    </div>
  )
}

// Event shops: each offer, its price in the shop's currency and, when capped, how many a
// player can buy
function Shops({ event, shops }: { event: string; shops: EventPage["shops"] }) {
  const { t, locale } = useI18n()
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {shops.map((shop) => {
        const capped = shop.offers.some((offer) => offer.limit)
        return (
          <section key={shop.name.en} className="flex flex-col gap-2">
            <h2 className="font-medium">{localized(shop.name, locale)}</h2>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className={headClass}>{t.events.offer}</th>
                    <th className={cn(headClass, "w-40 text-right")}>{t.events.price}</th>
                    {capped && (
                      <th className={cn(headClass, "w-20 text-right")}>{t.events.limit}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {shop.offers.map((offer, k) => (
                    <tr key={k} className="last:[&>td]:border-0">
                      <td className={cellClass}>
                        <Prize prize={offer.item} event={event} tab="shops" />
                      </td>
                      <td className={cn(cellClass, "text-right whitespace-nowrap")}>
                        {formatNumber(offer.price, locale)} {localized(offer.currency, locale)}
                      </td>
                      {capped && (
                        <td className={cn(cellClass, "text-right text-muted-foreground")}>
                          {offer.limit ? `×${formatNumber(offer.limit, locale)}` : "∞"}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}
    </div>
  )
}

// League tiers, lowest first: the share of players reaching each, then what it gives on top
// of the tier below
function Leagues({ event, leagues }: { event: string; leagues: EventPage["leagues"] }) {
  const { t, locale } = useI18n()
  const key = (reward: EventPage["leagues"][number]["rewards"][number]) =>
    `${reward.count}×${reward.item.text.en}`
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t.events.leaguesNote}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {leagues.map((league, index) => {
          const below = leagues[index - 1]
          const known = new Set(below?.rewards.map(key))
          const added = league.rewards.filter((reward) => !known.has(key(reward)))
          return (
            <section key={league.name.en} className="flex flex-col gap-2 rounded-lg border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-medium">{localized(league.name, locale)}</h2>
                <span className="text-xs text-muted-foreground">
                  {t.events.leagueRank.replace("{top}", formatNumber(league.top, locale))}
                </span>
              </div>
              <ul className="flex flex-col gap-2 text-sm">
                {added.map((reward, k) => (
                  <li key={k} className="flex items-center gap-2">
                    {reward.count > 1 && <span className="font-mono">{reward.count} ×</span>}
                    <Prize prize={reward.item} event={event} tab="leagues" />
                  </li>
                ))}
              </ul>
              {below && (
                <p className="text-xs text-muted-foreground">
                  {t.events.leagueBelow.replace("{league}", localized(below.name, locale))}
                </p>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

// A prize: its building or item (picture, name in the site's language, link to its page),
// else the source's text. Fragments keep their count ("50 ×")
function Prize({ prize, event, tab }: { prize: EventPrize; event: string; tab?: EventTab }) {
  const { locale } = useI18n()
  const { link } = prize
  if (!link)
    return (
      <span className="flex items-center gap-2">
        {prize.icon && (
          <img
            src={`${import.meta.env.BASE_URL}reward-icons/${prize.icon}`}
            alt=""
            loading="lazy"
            className="size-8 shrink-0 object-contain p-1"
          />
        )}
        <span>{localized(prize.text, locale)}</span>
      </span>
    )
  const fragments = prize.text.en.match(/^(\d+) Fragments of /i)?.[1]
  const name = localized(link.name, locale)
  const remember = () => rememberEventScroll(event, tab ?? "prizes")
  const content = (
    <span className="flex items-center gap-2">
      {link.image && (
        <img src={link.image} alt="" loading="lazy" className="size-8 shrink-0 object-contain" />
      )}
      <span className="underline decoration-dotted underline-offset-4">
        {fragments ? `${fragments} × ${name}` : name}
      </span>
    </span>
  )
  if (link.kind === "ally")
    return (
      <Link
        to="/allies/$id"
        params={{ id: link.id }}
        search={{ event, eventTab: tab }}
        onClick={remember}
        className="hover:text-primary"
      >
        {content}
      </Link>
    )
  return link.kind === "building" ? (
    <Link
      to="/buildings/$id"
      params={{ id: link.id }}
      search={{ event, eventTab: tab }}
      onClick={remember}
      className="hover:text-primary"
    >
      {content}
    </Link>
  ) : (
    <Link
      to="/items/$id"
      params={{ id: link.id }}
      search={{ event, eventTab: tab }}
      onClick={remember}
      className="hover:text-primary"
    >
      {content}
    </Link>
  )
}
