# Closing the month

Somebody with a small shop or a few clients writes things down in several books over the month: the accounts, receipts, orders, hours, stock,
and lines copied off photos. Once a month all of it has to go to whoever keeps the accounts, and that person was not there. At the notice board
of the counting house the month is gone through book by book, and then it is one folder.

## How it goes

1. The card opens on the month just over, or on this one when that is closed or empty. Any earlier month can be opened too.
2. There are five stops, one for each thing in the room: accounts, receipts, orders, hours, stock. Each lists what its book leaves to ask
   (`asksOf` in `app/shared/closing.ts`), and every question is settled there and then, said to be right as it is, or left open, with a
   reason if one likes. Settling writes into the book it is about, on the day it happened, and one step back undoes it as anywhere else.
3. The last stop is the folder: what came in, what went out, what stays at home, which photos go along.
4. "Put the folder together" asks for a place, writes the folder there and closes the month. Questions nobody answered do not stop it. They
   stand in the folder as not answered.

## What is asked

| Book | Questions |
|---|---|
| Accounts | a day one usually takes money without any, the same line twice, "other" without a word, a line off a photo that never went in, a bill not ticked off |
| Receipts | still owed, nothing said of whether it was paid, paid but not in the accounts |
| Orders | a day gone by and not fetched, fetched without a price |
| Hours | no price for an hour, hours on no receipt |
| Stock | whether the count is right |

Which days of the week take money is guessed from the month (`guessDays`): at least eight days with money in, and that weekday in at least
half of its weeks. Somebody paid now and then is never asked. The days can be set by hand.

## The folder

- **1 Read this first** (PDF): one page with the sums, each kind with the numbers of its lines, who still owes, what is open, what lies where.
- **2 The lines** (xlsx): every line with its number, what each kind is made of, and a sheet each for receipts, money owed, orders, hours, stock
  and the questions with their answers.
- **3 Receipts made out** (PDF) and **4 Photos of receipts**, the original files named by the lines copied from them.

A folder that is there already is never written into. It is put together under another name and renamed at the end, so there is a whole
folder or none.

## Rules

- It adds up and sorts. It works out no tax, names no rate and gives no advice, and the first page says so.
- Only the small accounts make up what came in and went out. An invoice that was paid is in them
  as a line or it is asked about, except in a shop that writes down its takings by the day, where it is part of them. Receipts, orders
  and hours stand beside them, or the same money would count twice.
- Nothing is sent. The folder lands where the user picked and nowhere else. No Claude run is needed. The letter that can go with it is an
  ordinary slip the user hands in, and it carries the sums and the open questions.
- What is spent at the doctor's stays at home unless the user says otherwise. Other kinds and single lines can be kept back too. The folder
  does not mention them, in a question either, and any open question can be kept back as well. What one
  has decided for a single line holds, whatever is said of its kind later. A photo stays out until it is ticked when it
  also shows such a line, a line left out on purpose, something that is no money, like a timetable, or something the staff would not
  copy, like a medicine.
- A closed month opens again with its answers. What changed in the accounts since it was closed is listed, as the folder is then out of date.

## Checked

`tests/closing.test.ts`, `tests/closing-folder.test.ts`, and the scene `closing` in `tools/sim/accept.mjs`, both languages. No bookkeeper has
seen a folder yet.
