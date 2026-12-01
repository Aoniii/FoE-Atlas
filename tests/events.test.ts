import { describe, expect, it } from "vitest"
import { eventTranslator } from "../scripts/event-texts"
import { parseEvent } from "../scripts/events"

// Trimmed copy of a foebeta.com event article
const html = `<article>
<h1>Fall Event 2026: Missions, Rival, and Store</h1>
<p>The event begins on September 28, 2026 on the beta server, ending on October 19, 2026.</p>
<table><tr><th>Rush Quest</th><th>Task</th><th>Reward</th></tr>
<tr><td>1</td><td>Spend 1 Wooden Spoon</td><td>1 <img alt="reward_icon_folk"></td></tr>
<tr><td>2a</td><td>Collect 3 Jars</td><td>1 Spatula</td></tr></table>
<table><tr><th>Daily Quest</th><th>Task</th><th>Reward</th></tr>
<tr><td>1</td><td>Win 5 battles</td><td>2 Forks</td></tr></table>
<table><tr><th>Rival</th><th>Task</th><th>Reward</th></tr>
<tr><td>1</td><td>Pop 50 Desserts</td><td>2 Forks</td></tr>
<tr><td></td><td>Milestone Reward</td><td>3 Wooden Spoons</td></tr></table>
<table><tr><th colspan="3">Grand Prize Lane</th></tr>
<tr><td>#</td><td>Prize Lane</td><td>Gold Pass</td></tr>
<tr><td>6</td><td>Apple Mill</td><td>5 Valor Tokens (x5)</td></tr></table>
</article>`

describe("foebeta event parser", () => {
  const event = parseEvent(
    html,
    "https://foebeta.com/events/fall-event-2026-missions-rival-and-store/",
  )!

  it("reads the name, id, year and beta dates", () => {
    expect(event.id).toBe("fall-event-2026")
    expect(event.name).toBe("Fall Event 2026")
    expect(event.year).toBe(2026)
    expect(event.beta).toEqual({ start: "2026-09-28", end: "2026-10-19" })
  })

  it("reads quests, rival milestones and prize lanes", () => {
    expect(event.quests.main).toEqual([
      { n: "1", text: "Spend 1 Wooden Spoon", reward: "1 folk" },
      { n: "2a", text: "Collect 3 Jars", reward: "1 Spatula" },
    ])
    expect(event.quests.daily).toHaveLength(1)
    expect(event.quests.rival).toEqual([
      { n: "1", text: "Pop 50 Desserts", reward: "2 Forks" },
      { milestone: "3 Wooden Spoons" },
    ])
    expect(event.prizes.lanes).toEqual(["Prize Lane", "Gold Pass"])
    expect(event.prizes.steps).toEqual([{ at: "6", prizes: ["Apple Mill", "5 Valor Tokens (x5)"] }])
  })
})

describe("event texts in French", () => {
  const { translate, missing } = eventTranslator({
    "build {0} decorations": "Construire {0} décorations",
    "spend some forge points": "Dépenser des points de forge",
    "{0} tickets (x{1})": "{0} tickets",
  })

  it("translates a quest part by part, numbers kept", () => {
    expect(translate("Build 7 decorations AND Spend some Forge Points").fr).toBe(
      "Construire 7 décorations ET Dépenser des points de forge",
    )
    expect(translate("14 Tickets (x14)").fr).toBe("14 tickets")
  })

  it("keeps the English of unknown parts and lists them", () => {
    expect(translate("Spend some Forge Points OR Pay some coins").fr).toBe(
      "Dépenser des points de forge OU Pay some coins",
    )
    expect([...missing]).toEqual(["pay some coins"])
  })
})

describe("foebeta league tiers", () => {
  const li = (count: number, name: string) =>
    `<li><span>${count}x</span> <span>${name}</span><small>What it does</small></li>`
  const html = `<article><h1>Halloween Event 2026</h1>
<table><thead><tr><th>Hobby<br>Top 100% | Min. 0 pts</th><th>Silver<br>Top 5% | Min. 205 pts</th></tr></thead>
<tr><td><ul>${li(1, "Lost Castle Upgrade Kit")}</ul></td>
<td><ul><li><span>1x</span> <span>📦 Bronze League Reward</span>${li(1, "Lost Castle Upgrade Kit")}${li(1, "Thornhollow Woods")}</ul></td></tr></table>
</article>`
  const event = parseEvent(html, "https://foebeta.com/events/halloween-event-2026/")!

  it("reads each tier's rank and rewards", () => {
    expect(event.leagues).toEqual([
      { name: "Hobby", top: 100, rewards: [{ count: 1, item: "Lost Castle Upgrade Kit" }] },
      {
        name: "Silver",
        top: 5,
        rewards: [
          { count: 1, item: "Bronze League Reward" },
          { count: 1, item: "Lost Castle Upgrade Kit" },
          { count: 1, item: "Thornhollow Woods" },
        ],
      },
    ])
  })
})

describe("foebeta winter event: rival challenge, advent calendar, quest icons", () => {
  const html = `<article><h1>Winter Event 2026</h1>
<h2>Rival Challenge</h2>
<table><tr><th>#</th><th>Winter Event 2026 – Rival Challenge</th><th>Reward</th></tr>
<tr><td>1</td><td>Open a <img title="icon quest winter master key" alt=""> Master Key on the board 1 time</td><td>2 <img title="winter icon booster toy snowball blast"></td></tr>
<tr><td></td><td>Milestone</td><td>5 <img title="icon quest winter token rare"></td></tr></table>
<h2>The Winter Calendar</h2>
<table><tr><td>1</td><td>Finish all Special Production</td></tr>
<tr><td>2</td><td><img title="Didukh Lv. 1"></td></tr></table>
</article>`
  const event = parseEvent(html, "https://foebeta.com/events/winter-event-2026/")!

  it("reads a rival challenge whose header is in the second column", () => {
    expect(event.quests.rival).toEqual([
      {
        n: "1",
        text: "Open a Master Key on the board 1 time",
        reward: "2 winter icon booster toy snowball blast",
      },
      { milestone: "5 icon quest winter token rare" },
    ])
  })

  it("reads a reward per calendar day", () => {
    expect(event.calendar).toEqual([
      { day: 1, reward: "Finish all Special Production" },
      { day: 2, reward: "Didukh Lv. 1" },
    ])
  })

  it("gives an English entry the text's numbers", () => {
    const { translate } = eventTranslator(
      { "{0} icon quest winter token rare": "{0} pièces étincelantes" },
      { "{0} icon quest winter token rare": "{0} Starlight Coins" },
    )
    expect(translate("5 icon quest winter token rare")).toEqual({
      en: "5 Starlight Coins",
      fr: "5 pièces étincelantes",
    })
  })
})
