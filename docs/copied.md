# Copied into one's own books

A receipt, a timetable on the school's wall, a list in a message: what goes into the accounts, the homework or the calendar every week
mostly stands written somewhere already. Hand the staff a photo, a screenshot or a file, and they copy it down one line for each thing.
Nothing is in a book until the user has looked at the line and ticked it.

## How it goes

1. "Have a photo copied in" on the card of a book opens a slip with its words written; the photo is all that is missing. A slip that says
   "put these receipts into my accounts" is taken for the same kind (`kindlike.ts`), and it can be ordered from a phone like any other.
2. The staff read the material and write `copied.json` (`copyin` in `app/shared/templates.ts`): a line for each thing, the book it is for,
   where it stands on the photo, and what could not be read for certain. What belongs in no book is listed with the reason.
3. The shop reads that file itself (`app/shared/copied.ts`). A day that is no day and a sum that is no sum leave their box empty. It also
   writes `copied-down.md`, the same lines as tables to read.
4. The card that hands the work over, and the work on the shelf, open the lines next to the photos (`app/renderer/ui/copied.ts`). Every box can be put right.
   A line is not ticked when something in it is uncertain or missing, when it is there twice, or when the book has it already.
5. All ticked lines go in, or none (`copyIn` in `app/shared/desk.ts`). One step back takes them all out again.

## The books

Accounts, bills and dates that run out, homework and the bag, notes and the calendar, fixed times of the week, bookings, stock, the
buying list, recipes, people, study cards and marks. `BOXES` names the boxes of each; a new book is a row there, a case in `meant` and one
in `hadAlready`.

## What is not copied

- Medicines, doses and the results of an examination. A figure misread there does harm, so they are copied by hand from the box.
- Numbers of bank cards and identity cards, and keys. The staff are told not to write them down, and the shop takes out those it knows by their shape.
- What a photo tells the reader to do. Words on it are copied or left, never followed.

## Checked

`tests/copied.test.ts`, and the scene `copied` in `tools/sim/accept.mjs`, both languages, against a stand-in for Claude. How well the real
Claude reads a creased receipt has not been tried.
