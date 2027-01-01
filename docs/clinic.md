# The clinic, and words that cannot wait

Each small tool lives somewhere in town and is opened there; the clinic, the school and the counting
house are new places at the end of the river street, the bakery the first old one furnished this way.

## A place for each small tool

`app/shared/places.ts` says which thing in which room opens which tool. A thing with more than one tool in it opens as a drawer. The things
are drawn over the finished rooms by `scripts/art/places.py`, by hand, and `tests/places.test.ts` holds each to its room, its name in both
languages and one place only. The list of everything (H) has a row for each place. The finder, a star, Alt and a digit and a key of one's
own open a tool from anywhere, and what a tool keeps stays in the file it was always in.

| Place | Things to click | Commissions made there | Drawn by |
|---|---|---|---|
| Clinic | see `places.ts` | a question about health | `scripts/art/clinic.py` |
| School | long blackboard, card cabinet, book on the wall, desks, score board | study plan, timetable | `scripts/art/school.py` |
| Counting house | ledger cabinet, abacus and slips, goods and scale, order book, time cards | quote, costing, stock list, copying into one's own books | `scripts/art/counting.py` |

The home shop has its own too, the same in the cafe and the study: writing desk, cork board, calendar stand, timer shelf, games
table, a camera on its legs, and the chest of drawers that always stood there (`HOME` in `places.ts`). A pot plant, the goldfish and the
gramophone say their line first and open as a tool when clicked again, and so do the things by the river (`openedAgain` in
`game/riverside.ts`): the bench the clouds, or the night sky; the wildflowers the seeds; the bridge the paper boats; the dock the stones;
the river in winter the skates. They stand clear of all that is ever gathered there. No list sends anybody to them,
because those tools are at hand from the bar and the finder anyway.

The town's own tools have a thing as well: the newspaper rack at the print shop (the Street Weekly), the book of neighbours at the
bookshop, the portrait corner at the studio (a photo of everyone, a portfolio) and the lantern shelf at the flower shop. Baking, sorting
and the wireless open from the corner benches of the bakery, the post office and the workshop, clicked again. `tests/places.test.ts`
names the few tools with no thing of their own; a new one without a place fails there. In a quiet hour a keeper goes over to one of the
shop's things and says a word about it, by the hour, the weather and the season (`at:` in `lines/`).

Whoever goes over to a thing against the wall stands next to it and looks at it (`game/beside.ts`), never in front of it. A line in
`lines/` about such a thing names it (`by:`).

In a window under 720 by 480 the toolbar is drawn half as large (`tightBar` in `game/layout.ts`), so that it stays on the ceiling.

Whoever stands in these three is a stand-in in other colours: no name, no birthday, no story until one is written.

## Shown round on a first visit

The first time one goes into the clinic, the school or the counting house, a strip at the foot of the window offers to show one round
(`app/shared/showround.ts`, `app/renderer/ui/showround.ts`). Whoever keeps the shop goes from thing to thing and says in one line how to begin
with it; each can be opened on the spot, and the counter, where a slip is handed in, comes last. Nothing opens by itself and nothing is handed
to Claude. The offer waits without taking the keyboard, is made again if one leaves without an answer, and never after an answer, yes or no.
"Show me round" stands in that shop's row in the list of everything. With nobody in, the strip says the lines itself; with less motion asked
for, nobody walks. The lines are in `ui.showRound.says`; `tests/showround.test.ts` wants one for every thing with a tool in it, so a new thing
in these rooms cannot be left out. Another shop joins by getting its lines and a place in `SHOWN_IN`.

## The rounds

The route board in the home shop strings two to twelve tools together under a name (`app/shared/route.ts`, `desk.routes`; card and strip in
`app/renderer/ui/round.ts`). Setting out, the player's own figure leaves by the door, walks along the street and goes in at the next
shop, the keeper goes over to the thing, and it opens. The strip at the foot of the window has the way on. Left half way, a round goes on
the same day and begins anew the next. "Sort by the street" puts the stops in the order of the doors, so that no stretch is walked twice.
With less motion asked for, nobody walks: the next shop is simply there. Nothing is handed to Claude, and what the tools keep stays where
it was.

## A question about health

The kind `health` is done at the clinic. Its sheet has what was found, when to see a doctor, questions for the doctor and the sources, which
are checked as those of any research are. The prompt forbids a diagnosis, stopping a medicine and a dose; the card says so again in the
shop's own words. `app/shared/health.ts` tells such work by its kind or its words, and it goes nowhere but the shelf: not into what the
staff know, the town's paper, the shop's days, what neighbours and staff say, or a phone. The numbers written down each day reach a phone
only when its owner lets that phone see them.

## Words that cannot wait

`app/shared/urgent.ts` reads what is about to be handed over: the slip, a change, a talk before a slip, a question about a work, a word at
the meeting, an answer of one's own, and the same from a phone. Chest pain, no breath, the signs of a stroke, heavy bleeding, an overdose,
or somebody who wants to die: help is named first and nothing is handed on, acted out or paid for. "Nobody is in danger now" sends it on as
written. The rules are plain patterns, so they work with no network and no key, and they will miss wordings nobody thought of.

A number is named only when the region of Windows and its clock agree on the country, and the card says whose number it is. Otherwise it
says that no number is known. Looked up on 30 Dec 2026:

| Where | Ambulance | To talk to somebody | Source |
|---|---|---|---|
| Mainland China | 120 | 12356 | Xinhua, 8 May 2025, on the National Health Commission's line |
| Hong Kong | 999 | 18111 | studenthealth.gov.hk; info.gov.hk, 27 Dec 2023 and 4 Nov 2025 |
| Taiwan | 119 | 1925 | mohw.gov.tw (1925); 119 from general knowledge, no official page read |
| Singapore | 995 | 1771 | scdf.gov.sg; mindline.sg |
| Australia | 000 | 13 11 14 | healthdirect.gov.au; aihw.gov.au |
| New Zealand | 111 | 1737 | govt.nz; healthnz.govt.nz |
| United Kingdom | 999 | 116 123 | nhs.uk; Samaritans, from a directory |
| Ireland | 112 | 116 123 | hse.ie; Samaritans, from a directory |
| United States | 911 | 988 | usa.gov; fcc.gov |
| Canada | 911 | 988 | 988.ca, from a directory; 911 from general knowledge, no official page read |

Look at these again before a release: a wrong number here is worse than none.
