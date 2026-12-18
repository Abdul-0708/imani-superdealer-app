# Change Log & Release Notes

**Repo:** github.com/Abdul-0708/imani-superdealer-app · branch `main`
Versioning: semantic-ish (feature releases bump minor). Update this file with every release.

---

## v2.13.0 — 2026-12-18 · Activeness is a net, for the officer too

**A BDO was scored on the agents he woke and never on the ones that fell asleep on him.** The
BDO Performance Report has printed all three figures side by side for months — INACTIVE TO
ACTIVE, ACTIVE TO INACTIVE, NET ACTIVE — so the office could already *see* the loss. The SCORE
column beside them was the only thing in the room reading the first column and ignoring the
middle one. A man who woke 2 while 8 of his agents went silent scored as though he had gained
two.

The **office** has been scored on the net all along: waked minus slept, negative and all. This
is that same rule, applied to the officer.

- **Activeness now scores on NET ACTIVE** — what he woke and recruited, less what fell asleep
  on his round. One definition (`bdo_net_active()`), applied at every door into an officer's
  actuals, so his score panel, the OM's month-by-month grid, the report card and the workbook
  cannot report three different activeness figures for the same man.
- **His round, and nothing else.** An agent can only fall asleep on the officer who holds him:
  the branches he holds, or the base list he was given before the branch rules. An officer with
  neither — the activeness specialist works the whole office rather than a round — has nothing
  that can fall asleep on him, so nothing is taken off him.
- **Read exactly as the report reads it**: the performance file's own previous-month and
  this-month columns, the same two the ACTIVE TO INACTIVE column is drawn from, so the score and
  the column printed beside it cannot contradict each other on the same page. Where a file
  carries no activeness columns, the agent's own stored transition answers instead — and an
  agent the officer **woke** this month is never also counted as lost by the man who woke him.
- **Going backwards costs him.** The net is not floored at nought: a round that lost more than
  it woke scores below nothing and pulls his weighted average down, rather than merely failing
  to add to it. The screens have drawn that case as **GOING BACKWARDS** since v2.0; now there is
  something to draw.
- **Both halves are shown, never just the answer.** His KPI bar now reads `-6 / 20` with
  `2 woken − 8 slept` under it. A bare minus six is a number he cannot check, and the one he
  will argue about.
- On the report picture the activeness **weight moved onto the NET ACTIVE column**, because the
  net is what the score is made of; the two columns either side of it are labelled as its halves
  rather than as "not scored". The footer says in full what the SCORE column did with them.

---

## v2.12.0 — 2026-12-17 · The band was reading the wrong column

**The high-earner list was banding agents on the dealer's share of the commission instead of
the agent's own.** The office file carries both — `Total Commission`, what the agent earned,
and `SA commission`, roughly a fifth of it — and the upload read the fifth. On the November
file that put **nobody at all in LIST A, B or C** and only 338 agents on the whole list; read
from the agent's own figure the same file gives **2 · 24 · 95 · 675 · 355 across A–E, 1,151
agents**. A priority list whose top three bands are empty sends every BDO after the same
crowd of D and E, which is exactly what the office had been seeing.

- **The money column is now `Total Commission`**, with `SA Commission` still accepted for an
  older file that has nothing else. The column is chosen **once, from the headers** — never
  per row, or an agent with a blank cell would quietly be banded on a different measure from
  the man above him. A blank cell is nought, and nought is off the list.
- **The ladder is one definition** (`he_bands()`): A above 2M, B above 1M, C above 500K, D
  above 100K, E above 50K — always *above*, so 50,000 exactly is not on the list. The upload,
  the LIST pill on every agent row and the A–E filter on the agent list all read it from there
  instead of keeping three copies of five numbers.
- **The upload screen now says what the system is standing on**: how many agents, out of which
  column, who uploaded it and when, and the A–E spread. Nothing anywhere used to say when the
  list came in, which is how a September list could quietly drive December's round.
- Two warnings in words, not colour alone: **"Older than this month"** when the list predates
  the open month, and **"Check this — not one agent reached LIST A, B or C"**, which is the
  fingerprint of the wrong column being read.

### The picture PDFs run over as many pages as they need

The **CRDB daily till contribution** with every agent named is a very tall picture. It was
printed on one A4 — and it *fitted*, which is why nobody caught it: fitted at 0.23 of its drawn
size, with the agent names at **six point**. Legible is not the same as present.

- A picture now **says which way it belongs on the page** rather than it being guessed from the
  shape of the canvas. These are wide tables; a long agent list underneath made the same table
  "tall" and sent it down a portrait page 559 pt wide instead of across a landscape one at 806.
- Laid out at the width of the page and **run over as many pages as its height takes**. The
  December example: one page at 6 pt became **three landscape pages at 8.5 pt**, the type size
  it was drawn to be read at.
- **The letterhead is reprinted on every page**, and the column headings with it while the
  pages are still inside the table they belong to. Pages are numbered.
- **The cut is taken where the picture says it may be.** Each picture hands over the row
  boundaries it drew, and a page ends at the last one that fits — so no agent's name is ever
  sliced through the middle.
- A picture that fits on one page is still one page, unchanged.

---

## v2.11.3 — 2026-12-16 · Ring before you walk

Each row on **My Visits** now carries the agent's phone number as a tap-to-call chip.

- A `tel:` link, so reaching him is one tap instead of a trip to another screen with a pen. A
  chip, not a line of small print, because a thumb in the field needs a target it can actually
  hit — 107 × 26 px against the 12 px note it would otherwise have been.
- **'no phone' is said out loud.** A blank space reads as the app not showing the number; the
  words say nobody ever wrote one down, and that is something he can go and fix.
- The number stays on one line when the column is squeezed, and the **Tick visit** button is
  still inside a 375 px screen with no sideways scrolling — the primary action does not move off
  the edge to make room for the number.
- **Searchable by number**: the box now reads *name, account, phone, branch* and matches on all
  four. Typing the last four digits finds the man.

No server change — `my_visits` has always carried `phone`; it was simply never drawn. CI now
asserts it arrives.

---

## v2.11.2 — 2026-12-16 · The list stays where he left it

He ticked a visit and the list threw him back to the top. Four things, all from the same
afternoon's use of yesterday's release.

### The list does not rearrange itself under his thumb
The server hands the agents back visited-first, newest at the top — the right order for a
*record* and the wrong one for a man working down a list. He ticks the ninth row, it jumps to
the first, everything he has not done yet shifts up a line, and the next row he reaches for is
not the row he was looking at.

- The order of the **first load is kept** for as long as he stays on the page. A tick turns the
  row green where it stands. Agents the server did not have then go on the end.
- Leaving the page, or changing month, sorts it afresh — it is a record again.
- **His place comes back too**: the window's scroll *and* the table's own (`.tablewrap` caps at
  60vh, so on a desktop the list scrolls inside the box, not with the page). Both, or a tick
  still throws him to the top of a list of forty.
- **And his search.** He narrowed the list to find one man; redrawing must not hand him back all
  forty.

### Undo, for the row he tapped by mistake
- A **×** on his own ticks, the same cross the agent list has always used. No arming on it: it
  *is* the correction, and a confirm on the undo of a confirm is a door with two locks on the
  way out.
- The cross is drawn only where the server has already said yes (`canUndo`), computed by the
  same ladder `kpi_unmark` enforces: his own live tick, inside the **six-hour** correction
  window, not flagged, his own page, the open month. **The age is worked out in SQL**, like the
  server's own check, so a phone with a wrong clock cannot put a cross on a mark the server is
  about to refuse. A file's credit, or a colleague's, is not his to undo — the row says whose it
  is.
- The page says the rule once, in a line, rather than leaving him to discover that a cross
  present in the morning is gone by evening.

### What he is walking into
Each row now carries the agent's **activeness** and whether anybody has **served** him this
month — the two facts that decide what the visit is *for*, and both were a tab away on a screen
he had to leave this list to reach.

- A blank is **No status**, not Inactive (v1.95): the file never carried a cell for him, and
  calling that dormant sent officers to wake a man nobody said was asleep.
- Red is kept for the agent who really has stopped. *Not served* is work outstanding, not an
  alarm, so it stays quiet — on a page whose one action is the tick, a wall of red would bury
  it.

### A tick that was never green
The visited pill was `class="pill good"` — and no stylesheet has ever defined `.pill.good`. Since
v2.11.0 the tick has rendered grey on a page whose whole subject is that his visits are his.
It is `pill ok` now, and the date and its cross no longer break across two lines when the column
is squeezed.

### Checked
CI drives the new ground against a real MySQL: the row reads `"act":"INACTIVE"` and
`"served":false` before the visit; the fresh tick comes back `"canUndo":true`; `kpi_unmark`
empties the ledger row and the scored figure falls back to 0; and once the office has served him
the same row reads `"served":true`. In the browser, ticking the seventh row of eight leaves it
the seventh row — with the server's own order, it would have been the first — and the window
scroll, the table scroll and the search box all survive it.

---

## v2.11.1 — 2026-12-16 · Tick it where you see it

My Visits told the officer which agents were still to go, and then sent him to another screen to
do something about it. The page that says *twelve left* is the page the thirteenth should come
off.

### Tick visit, on the row that is still to go
- Every un-visited row on **My Visits** now carries a **Tick visit** button. Tap once to arm it
  (**Confirm?**), tap again within four seconds to record the visit — the same gate as the chips
  on My Agents, because a KPI mark is money at the end of the month and a phone lives in a
  pocket.
- It calls the **same endpoint** the agent list calls. One ledger, one route in: a visit is a
  visit wherever he recorded it, never a second record to reconcile. The page says so in a line,
  because an officer who thinks this is a different tick will go and do it twice.
- The page is **read back from the server** after a tick rather than the chip being swapped where
  it stands. That costs one request and is worth it: the promise of the page is the distance to
  100%, and that figure is the *scored* one — worked out from his branches, his flags and the
  month's weights. A chip that went green while the headline stayed on 4 / 6 would tell him the
  tick had not counted, which is the exact fear the page exists to answer.
- Ticking an agent **outside his branches** moves the list and not the tile, exactly as the
  scoring does, and the line explaining the gap is already there.

### Where the button is not offered
The server decides, not the page (`canMark`), because anyone can post straight to the endpoint:

- **Only his own record.** An OM reading an officer's page is reading it. Ticking on his behalf
  is an *award*, and an award goes through the OM's own screen where it is recorded as his
  decision.
- **Only the open month.** `kpi_mark` always writes to the open month, so a button offered while
  he looks back at November would quietly tick December — the one thing a page about trust must
  not do.
- **Only while visits are measured**, the same test the server applies when it accepts a mark, so
  a button can never offer what the server is about to refuse.

### Smaller
- The tap-and-confirm pattern was written out three times (KPI chips, acceleration claims, and
  now this). One `armThenDo()` helper, three callers: the confirm behaves the same everywhere,
  and will keep doing so.
- `my_visits` no longer returns `pct`. The tile works the percentage out from done and target the
  way every other tile in the app does — and honestly shows 117% for seven visits against a
  target of six, where the dropped field clamped it to 100. Two answers to one question is a
  wrong number waiting to be read.
- A `class="dim"` on the un-visited rows that no stylesheet has ever styled. The row he is meant
  to act on was never the row to fade.

### Checked
CI drives it against a real MySQL: a BDO signs in as himself, his page offers the tick
(`canMark`), the tick lands in the ledger as his own (`source='bdo'`), the scored figure moves
from 0 to 1, a second tap is refused, and the agent is **not** moved into his base — serving, and
only serving, puts an agent in a round. The OM reading that same record gets `canMark:false`.

---

## v2.11.0 — 2026-12-16 · A visit you tick is yours

An officer ticked his visits through the week. The weekly performance file went up, and his
visit count dropped — the ticks were gone from the agent rows, with nothing anywhere to say they
had ever been made. He could not even prove what he had lost.

### The file may add visits. It may never take one off.
A visit is an **event**, not a state. He stood in front of the agent and ticked it. The weekly
file is the office's paperwork about that month, and its not mentioning a visit is not evidence
the visit never happened — it is evidence the paperwork does not carry it.

- The upload's clearing sweep **no longer touches a visit an officer ticked himself.**
- Serving, APK and activeness are states the file genuinely re-states, so they still answer to
  it. Only visits change.
- A visit an **earlier file** credited is still the files' own business and is still cleared —
  otherwise a correction could never take back a credit a wrong file handed out.
- **No flag either.** A flag is an accusation built on exactly that absence. Leaving it would
  have said the same thing twice: the tick stands, but he answers for every one of them all
  month and his *scored* figure waits on the OM regardless — which is the number dropping after
  an upload all over again. A visit an officer ticked is no longer questioned by a file that
  does not carry visits.
- The upload result now reports `visitKept`, so the OM sees how many it left alone; My Visits
  names each one with where it came from, and an OM can open any officer's record.
- Adding was never the problem: the upload has always used `INSERT IGNORE`, so a file naming a
  visit he had already ticked has never double-counted it.

### Schema v43 — the ones already taken, given back
Every visit an officer ticked that a file had cleared is put back, **for months still open**.
A closed month has been scored, settled and paid on; moving its numbers now, quietly, from a
migration, would be worse than the thing it fixes. Those stay as they were settled — and are
still readable on the new page under what a file took off.

### My Visits — his own record
A new sub-tab under **My Branch**, beside My Agents and Daily Report. No new nav entry.

- **How far to 100%**: his visits against his target, with the bar and the figure still to go.
  The number is the one his SCORE uses (`bdo_scored_actuals`), not a second count made on the
  page, so this and the percentage he is paid on can never be two different figures. With no
  target set it says so rather than inventing a denominator.
- **Every agent in his branches**, visited first and most recent at the top, then the ones still
  to go. Chips for All / Visited / Still to visit, a search box, and a month picker back over
  the year.
- **Where each visit came from** — *You*, a colleague by name, or *the office file* with the
  file's own label. A visit the file credited him is not labelled "You": telling a man he did
  something he cannot remember doing is how he ends up defending work that was never his.
- **A visit outside his branches** is shown as his work and marked as not counting towards his
  target, with a line saying how many — an unexplained gap between "5 visited" and "4 / 6" reads
  as the app losing one of his visits, which is the complaint this page exists to end.
- **What a file took off**, with the day he ticked it and the day it went. Going forward this
  can only fill from file-given credits, but the record of removed work is the point.
- Swahili throughout: *Ziara Zangu*.

The round rule — which agents an officer is measured on — moved into one helper, `bdo_round()`,
which My Agents and My Visits both read. Two copies would have been two answers waiting to
drift, and then "100%" would mean different things on two screens of the same app.

CI drives the whole thing against a real MySQL: a ticked visit, a performance file that carries
visits but does not name his, and the tick still there afterwards — plus the file's own credit
still being judged, and `my_visits` returning the record.

APP_VERSION 2.11.0, assets v132, schema v43.

---

## v2.10.0 — 2026-12-11 · Who they served, by name, on the same picture

The till contribution picture said a till moved 2.4m yesterday. The question that always came
next was **who**, and answering it meant leaving the picture and reading the CRDB screen off a
phone. The names are on the picture now.

### WHO THEY SERVED
- Under the summary, **a band per till** - its code, its label, who holds it, and what the list
  below adds up to (*"6 agents · 4 new · 2,400,000 TZS"*) - then **every agent it served that
  day**, biggest first.
- Each agent carries his **name, account number, how many transactions** and **what he moved**.
  The account is there because two agents can share a name.
- **First-timers are marked NEW** and carry a green stripe down the left of the row, so the
  campaign can be read off the same sheet.
- **Three columns, read downwards**, so a till with thirty agents is still one screen rather than
  a scroll.
- A till that served nobody that day gets no band - only its red row in the summary above.

### Kept high quality, and kept drawable
- The picture is drawn at **2,460 px wide** with the same large type as before: agent names at
  26 px, accounts at 20 px. Nothing was shrunk to make room.
- **A day too big is refused, not drawn blank.** iOS Safari silently returns an EMPTY canvas
  above about 16.7 million pixels - the worst thing this could do is hand the office a blank PNG.
  The picture is refused above a safe budget with a message naming the count and the two ways
  out: *"Too many for one picture: 4,002 agents across 3 tills. Pick fewer tills, or turn the
  agent list off."*
- **A tick to turn the list off**, for when the summary alone is wanted.

### Not sent unless it is printed
`till_report` returns the names only for `&agents=1`. A row per agent is not a row per till, and
the month picture and the Excel have no use for them - they should not be pulled down a phone
line on mobile data for a screen that will not print them. The month picture is untouched.

Server: `till_report` gains the optional per-till `dayAgents`. No schema change. CI asserts the
names come back when asked and **stay absent when not**; the picture harness checks the section,
the NEW marks, the txn singular/plural, and that an impossible day is refused rather than blank -
67 assertions.

APP_VERSION 2.10.0, assets v131.

---

## v2.9.1 — 2026-12-11 · And how many of them were new

v2.9.0's till contribution picture said how many agents each till served on the day. It did not
say how many of those were being served for the **first time this month**, which is the figure
the campaign is actually run on.

- **A NEW column on the day picture**, headed **OF THEM NEW** - deliberately not "NEW AGENTS",
  because it is a *subset* of the column beside it and must never be read as 12 served plus 3
  new. The total line carries it too.
- **Green where there are any.** A till that brought somebody in for the first time this month is
  the whole point of the campaign, so the figure is not left looking like any other number.
- **The footer says what it means**: those of the day's agents who had not transacted at all this
  month before it.
- **The till picker says it too** - *"Juma Said · 2,400,000 TZS · 4 new"* - so the choice of which
  tills go on the picture is made with the figure in front of you.
- The month picture is untouched: "new this month" is a question about one day, and the month
  picture is not drawn for a day.

The count is not a new idea - it is `crdb_daily.new_month`, decided when the bank's file is read
by the same rule the officers' morning message already uses: everything that agent has done this
month, he did on this day. The till report simply never carried it.

Server: `crdb_tills_month()` now returns `yNew` per till and in the totals. CI asserts it against
a real MySQL. No schema change - the column has been there since v2.5.

APP_VERSION 2.9.1, assets v130.

---

## v2.9.0 — 2026-12-11 · Each till's contribution for the day, and only the tills you want

The till picture could only be drawn one way: every till, month to date. The bank's daily file
carries each till's own figures for its newest day too, and nothing in the app ever showed them.

- **Yesterday only.** The Till performance panel now has two chips - *The month so far* and
  *Yesterday only*. The day picture is headed **TILL CONTRIBUTION** and dated with the bank file's
  own day, and its columns are that day's: agents served, float moved, txns, and **each till's
  share of the day**.
- **Pick which tills go on it.** Every till in the month is listed with who holds it and what it
  moved, ticked on by default. Untick the ones that do not belong on this picture. *All* and
  *None* are there for a long list, and the count says how many are on.
- **A share means the same thing whichever tills are ticked.** It is always of the WHOLE day,
  every till included - measured against only the ticked ones, leaving tills off would quietly
  inflate everybody's percentage, and these pictures go to meetings. The total line then reads
  the chosen tills' share of the day (72%, not a fake 100%).
- **A picture of some of the tills says so on its face**: the total line reads *"2 of 3 tills"*,
  so it can never be read as the whole office.
- **Red means idle for the day being drawn.** A till busy all month that did nothing yesterday is
  red on the day picture and black on the month one. The count is worked out from the rows being
  drawn, so the total line can never contradict the colours above it.
- Tills are held by the ones switched **off**, so a till that first appears in tomorrow's file is
  on the picture rather than silently missing from it.
- PDF comes with it, as it always did for this panel. The file is named for its day:
  *Till contribution - 9 Dec 2026.png*.
- Ticking a till no longer redraws the list, which used to throw the keyboard's focus to the top
  of the page on every tick.

**No server change.** The bank's daily file already carried every figure this needed; nothing was
asked of it that it was not already answering. The month picture is unchanged.

Tested by the picture harness, which draws both versions against a stub canvas and checks the
arithmetic - 48 assertions, including that a share does not move when a till is left off.

No schema change. APP_VERSION 2.9.0, assets v129.

---

## v2.8.0 — 2026-12-11 · The bank's daily file counts on the office result too

v2.6.1 stopped a weekly performance file from DELETING the serves CRDB's daily file had
recorded. It did not make those serves COUNT on the office result, because that figure is read
from a different place: the snapshot each performance upload takes of its own rows. The bank's
file writes no snapshot, so the headline "Served" - **the number the commission is settled on** -
was the week's paperwork alone, and an agent only the bank saw transacting was invisible on it.

- **The office result is now the two files put together.** Every agent the bank's own daily file
  shows transacting this month is counted as served, on top of the agents the performance file
  lists. One agent, one serve: an agent in both files counts once.
- **Worked out at reading time, never written into the snapshot.** The performance file's
  photograph is left exactly as it was taken, so no upload, re-upload or erase can lose the
  bank's half, whichever order the two files arrive in.
- **The same for one region.** Picking an SA station adds that station's own bank serves, so a
  region's cards can never disagree with the office's. A blank station cell is the home station -
  the same rule the performance upload follows - and a station the office no longer works is read
  by neither file.
- **The screen says which file each serve came from.** The Served card carries "63 of them from
  the bank's own file", and the line under the title names every file the month's figures were
  built from, the bank's by its date: *"main KPIs from the uploaded performance file and the
  bank's daily file to 9 Dec 2026"*.
- **A month whose only upload is the bank's file no longer reads as empty.** It used to say "no
  performance file uploaded yet" and leave it there; it now says the figures come from the bank's
  daily file, and still notes that the performance file is outstanding.
- **The heading no longer says something untrue.** "FROM THE PERFORMANCE FILE" is now "FROM THE
  PERFORMANCE FILES", and the sentence under it names both.
- **Agents the bank served that are in no agent record are called out, not quietly dropped.** They
  have no station, so they can join no region's attainment and are counted nowhere - the office
  result now says how many there are, so somebody can add them to the list.
- This flows to **Target Attainment** and to the **suggested achievement on commission**, which read
  the same office figures.

### Swahili
- **"Served" was showing in English even in Swahili** - the word was listed twice in the
  translation table and the second entry was the untranslated one, which silently won. Sixteen
  duplicated keys are now one each, seven of which had two different translations; where they
  disagreed the better Swahili was kept.
- The office result's cards no longer read half in Swahili: **Performance for, target, weight,
  Float served, Net active, Txn acceleration, Total agents, woken, lost** and *agents at their
  withdraw target* are translated, along with every new line above.

No schema change. APP_VERSION 2.8.0, assets v128.

---

## v2.7.0 — 2026-12-10 · The office's own copy, and one doorway per question

A professional check of what this app actually carries: 12 nav entries opening 22 screens, 148
endpoints of which 7 nothing called, 23 downloads with three pairs that built the same file, and a
removed feature still sitting in the code. The answer was not "fewer features" - it was **one place
per question**, and the one thing that was missing outranked everything on the list.

### The office's own copy (new)
Two things in this app exist nowhere else: the **receipt photos** under `uploads/proofs`, which are
the evidence behind every tick an officer claimed, and the **database**. Neither is in the code
repository, so a deploy cannot restore them, and both sit on one hosting account. Nobody had ever
taken a copy.

- **Downloads → The office's own copy** (management only). It says what is there before you pull it:
  how many photos and what they weigh, how many tables and rows, and **when each was last taken** -
  "never taken" until somebody does.
- **Every receipt photo**, as a ZIP, whole or one month at a time. One folder per month, then per
  officer, each photo named `account - agent - served/waked.jpg`, with a `manifest.csv` of every one
  (date taken, branch, the officer's note) and a README. Photos on disk that no mark points at any
  more ride along under *not linked to a mark*: a backup that quietly leaves something behind is not
  a backup.
- **The whole database**, as plain SQL anybody can restore with `mysql -u user -p db < file`. It is
  the **MD's own** - a full copy carries every password hash and authenticator secret in the company,
  so the OM cannot take it, it asks before it starts, and every copy is written to the audit log.
- Both are **streamed from the server**, not built in the page: hundreds of megabytes of photographs
  assembled in a phone's memory is a crash and no backup. The ZIP is written by hand (this host has
  no zip extension) and stored, not compressed - photos are JPEG already - which means the length is
  known before the first byte, so the browser shows a real progress bar and cannot be handed a
  truncated file. The SQL dump runs inside one transaction, so every table is read from the same
  instant.

### One doorway per question
- **Txn Acceleration, Unserved Last Month and Agent Locations** are screens inside **Agents** now,
  not nav entries of their own. They are all lists of agents and three different places were
  answering "who has not been served". Same screens, same rights, one door: **12 nav entries → 9**.
- The sub-tab row **shows where it continues** and **keeps the chip you are on in sight**: six
  screens do not fit a 375px phone, the scrollbar is hidden there, and the row is redrawn on every
  tap - so without this the last two were a secret and tapping Locations jumped the row back to
  Agent List.
- **23 downloads → 18.** Four high-earner entries became two (the officer box now starts at *every
  officer*, which is what the all-officer pair was for), three monthly-weight entries became one with
  an arrangement to pick, and the two acceleration-tick entries became one with today/this-month.
  Nothing was lost - every file the window used to build, it still builds.

### Taken out
- **15 endpoints nothing could reach.** `inactive_agents`, `proof_verdicts` (the reader; the ruling
  itself is still recorded), `high_earners_get`, `place_delete`, `rank_get` - all superseded - plus
  the nine left behind when weekly fuel was removed in v1.89.0, plus `flag_respond`, which since
  v1.89.0 refused BDOs (*"flags are reviewed by the OM"*) and then refused managers (*"that flag is
  not yours"*): it could not succeed for anyone. Unreachable code on a public URL is attack surface,
  not a feature. `health` stays - it is used by hand.
- **~350 lines of the weekly-fuel screens** that v1.89.0 unhooked but left behind: the week panel,
  the officer's fuel strip (an empty `<div>` in the shell that nothing has filled since October),
  the printable fuel report, and the seven PHP helpers that only they used.
- **The BDO-answers-a-flag leftovers.** If officers should be able to answer flags again, say so and
  it gets built properly rather than re-wired from a two-month-old orphan.
- Tables are **untouched**: `weeks`, `weekly_targets` and `proof_verdicts` keep their history even
  though nothing reads them now.

No schema change. APP_VERSION 2.7.0, assets v127.

---

## v2.6.1 — 2026-12-10 · The bank's own file is not overruled by the week's paperwork

A weekly performance file "decides" the month: since v1.95 every tick it does not show is taken off.
That rule was written for a BDO's own ticks, and it was reaching the bank's evidence as well.

- **A SERVED tick is never cleared for an agent CRDB's own daily file shows transacting this month.**
  The bank's file is the record of money that actually moved; a weekly file is one week's paperwork
  and does not list everything the bank saw. Where they disagree about serving, the bank stands.
- **Nor is the officer accused over it.** No flag is raised against a serve the bank's own file backs -
  the reconciliation only ever looked in the performance files, so the bank's answer was invisible to
  it.
- **Marks the bank's file gave are now excluded from the clear by name** (`source = 'crdb'`), not by
  the side effect of carrying the uploader's name.
- **The two files are a union, whichever order they arrive in.** The bank's credit now also runs at the
  end of a performance upload, so an agent the performance file has just created, whom the bank shows
  transacting, is marked served at once instead of waiting for the next CRDB upload - and the credit
  lands on the officer this file just put him with. Before, if a later weekly file was silent about
  him, nothing was left to show he had been served at all.
- The upload summary now says it: how many served ticks the bank's file kept standing, and how many
  agents it added.

No schema change. APP_VERSION 2.6.1, assets v126.

---

## v2.6.0 — 2026-12-10 · The office's two workbooks, and one format for every Excel

### The two files the office used to build by hand
- **Agent withdraw progress, by BDO** (Downloads → Agents and lists): every agent the campaign has
  given a target - account, name, branch, the officer who holds his branch, TNX GIVEN, TNX ACHIEVED,
  TNX REMAINED, BONUS (TSHS) and % ACHIEVED - with a **bar down the last column**, so the sheet shows
  at a glance who is close and who has not started. TNX REMAINED and % ACHIEVED are **live formulas**:
  edit a figure in Excel and the sheet keeps up.
- **Inactive and at-risk agents, by BDO**: one sheet for the office, then **one sheet per officer**
  and UN-ALLOCATED, with SN, account, name, mobile, branch, BDO, last month's status, LAST TNX DATE,
  DAYS WITHOUT TNX, CATEGORY, SERVED and VISITED. Every row carries its category's colour -
  **STILL INACTIVE** red, **AT RISK** purple, **TURNED INACTIVE** green, **NO RECORD** grey - and
  NOT SERVED / NOT VISITED print in red.
- **AT RISK is the office's own rule**: an agent still active who, by the end of the month, will have
  gone **30 days without a transaction**. The line is drawn 30 days back from the last day of the
  month, so he appears while there is still time to go and see him.
- **STILL INACTIVE** was inactive last month and still is; **TURNED INACTIVE** was active and has
  gone; **NO RECORD** is an agent nobody has a status or a transaction date for. Where nothing is
  known the sheet prints a dash - never a zero.

### Two columns the files already had and the app was reading past
- **BONUS (TSHS)** is read off the performance or baseline file (`Bonus`, `BONUS (TSHS)`, `Expected
  Bonus`...) and kept per agent. A file without the column changes nothing and the report prints a
  dash.
- **LAST TNX DATE** is read off the file where it has it (`Last Transaction Date`, `LAST TNX DATE`...),
  and where it does not, the **bank's own daily files** answer instead - whichever day is the later
  one wins. Excel hands dates over as serial numbers; both shapes are understood, and `03-11-2026` is
  read as the third of November, the way it is written here.
- Schema **v42**: `service_history.bonus`, `agents.bonus_base`, `agents.last_txn`, `agents.last_txn_src`.

### One format for every Excel in the system
- The app now **writes its own workbooks** - navy wrapped headers, banded rows, thin borders, column
  widths set for print, a filter on the header, the header and first columns frozen, numbers with
  thousands, real dates, percentages as percentages - and no longer asks the spreadsheet library to
  write anything.
- **All 23** Excel downloads were moved onto it: the live board, unserved agents, the CRDB daily
  workbook and the per-BDO ZIP, acceleration ticks, follow-up, high earners (both reports), every
  agent, the activeness sweep, locations, the agent report, the **BDO performance report**, the
  recruitment pipeline, won't-return, the date-range report, the monthly weights (three of them),
  the combined board, the officer lists, and the flags workbook.
- Because nothing is written by the library any more, **a download no longer depends on reaching
  cdnjs**: the only thing the library is still needed for is reading an uploaded file.
- Where a sheet has a heading inside the table (the high-earner bands), the heading now spans the
  table instead of sitting in one cell; where a report has a block above its table (a score
  breakdown, a day's totals), the block is laid out as its own small table.

### The picker, fixed
- In the Downloads window, the item picker's tick box and weight box were each claiming 120px of a
  264px card and leaving the name none, so the words ran under the box. Every control in a card now
  states its own minimum width, and the cards are wider.

Schema **v42** (applied automatically). APP_VERSION 2.6.0, assets v125.

---

## v2.5.0 — 2026-12-10 · One window for every file, and the bank's day in Swahili

### Downloads: the only place anything leaves the app
- A new **Downloads** section (bottom bar: *Files*) holds **every** download in the system - 21 entries
  plus the prepared-report and date-range panels - in three tabs: **Reports to send** (the pictures),
  **Agents and lists**, **Officers and months**.
- Each entry says what the file is, what is in it, and asks for whatever it needs - month, officer,
  day, sweep - right there. One month box serves the whole tab, so nothing depends on which screen you
  opened first.
- Every download button elsewhere is gone: the live board, Unserved, CRDB Daily, Txn Acceleration,
  Agents, the sweep, Targets, Performance, the officer window, the flags board and Upload now show
  their table and nothing else. A man looking for a file has one place to look.
- Each entry is shown only to whoever the server would let have it, so nobody sees a button that
  answers 403.

### The BDO performance picture: two reports, and your own columns
- **The report as it stands** - the picture as before - or **What moved since the last bank file**:
  the newest CRDB upload against the one before it, every column with its movement (+11, -2, *no
  change*), green where it went the right way and red where it did not, with an office total.
- **What goes on the picture**: tick the columns you want (agents, served, float, visits, APK updated,
  acceleration, woken, lost, net active, score) - the picture is built to fit exactly what you chose.
- **A weight per item**: the boxes start at the month's own weights; change one and the SCORE column is
  recomputed **for that picture only**, with a line on the picture saying so. No real score and no
  month's official weights are touched.
- Every picture report now downloads as **PNG or PDF** (A4, turned the way the picture is), or shows
  itself in the window first.
- The comparison needs two CRDB uploads after this release: each upload now photographs the scorecard
  (schema **v41**, table `crdb_snap`, one small row per officer per upload).

### Till performance, any time
- **Till performance** (picture or PDF): every till in the bank's file - who holds it, where it sits,
  agents served, float and txns this month, the newest day and how many days it worked - with the
  tills that have gone quiet in red, and a total that counts them.

### The CRDB daily message, in Swahili and in bullets
- The message each BDO gets after an upload is now **Swahili, in bullets**, one line per fact:
  yesterday's served agents and value, the branches, the new agents this month, the month so far, and
  how many of his agents are still unserved.
- A second message goes to **every BDO** naming the agents served for the first time, branch by branch,
  with the officer who holds each branch - so an agent nobody had reached is known to the whole team.
- Messages keep their line breaks on screen now, so a bulleted message reads as bullets.

### CRDB Daily is the MD's too
- **CRDB Daily** is a module of its own in Access Control (MD and OM see it; the OM uploads), so the
  bank's daily file can be given to or taken from a role without touching anything else.

Schema **v41** (applied automatically). APP_VERSION 2.5.0, assets v124.

---

## v2.4.0 — 2026-12-07 · Every BDO's served and not-served workbooks, zipped

- Straight after each CRDB upload, the app downloads **CRDB BDO files <date>.zip**; the **BDO files
  (ZIP)** button on the CRDB tab makes it again at any time (office only).
- Inside, one numbered folder per BDO (agents in no BDO's branch under **Unallocated**), each with two
  workbooks:
  - **<BDO> - Served (n) <date>.xlsx** - every agent in his branches the bank served this month: branch,
    acc, name, phone, location, MTD float and txns, float out / back, yesterday's value, **NEW** for a
    first serve this month, tills, and who holds the served mark. Sorted by branch, then float.
  - **<BDO> - Not served (n) <date>.xlsx** - every agent in his branches the bank shows not served:
    branch, acc, name, phone, location, last day the bank served him, and any BDO tick the bank does
    not show. Sorted by branch, then name.
  - Each opens on the full list, with one more sheet per branch when he holds several; a title block
    on top, a filter on the header row, and set column widths.
- **00 Summary <date>.xlsx** on top: every BDO's agents, served, %, not served, MTD float, yesterday's
  value and new agents, with a total row that matches the bank's mail.
- Built in the browser; nothing new is stored on the server.

APP_VERSION 2.4.0, assets v123.

---

## v2.3.0 — 2026-12-07 · Float from the bank's file; served weighs 20%, float nothing

### A BDO's float is the CRDB total of his branches
- From this month, **Float served** for a BDO - on the BDO Performance Report (scorecard picture and
  workbook), his dashboard and his score - is the **month-to-date float in the latest CRDB daily file**
  for every agent in his branches. Each agent's float on the workbook's agent sheets comes from the same
  file, so the totals add up.
- A month with no CRDB file still reads float from its performance file, as before.
- The note under the scorecard says *Float: CRDB daily file of <date>*.

### Served 20%, float 0% (December)
- Applied once on deploy, for the open month, to the office weights and every BDO's weights:
  **served = 20%, float = 0%**, and the other KPIs keep the proportions they had, scaled to share the
  remaining 80% (so every row still totals 100%). A row with no weights, or with nothing else weighted,
  is left alone. Change any of it later in **Targets**.

Schema **v40** (applied automatically; changes weights only). APP_VERSION 2.3.0, assets v122.

---

## v2.2.0 — 2026-12-07 · Yesterday, branch by branch - and every BDO is told

### Yesterday by branch (CRDB Daily, the first view)
- From each day's CRDB file, every branch: agents the bank served yesterday, value and txns, and the
  agents served **for the first time this month** - listed by name with a green **New** tag (the file
  shows his whole month was yesterday). Beside it the month so far for **every agent in the branch**:
  served of all, %, value, and how many are still not served. Agents not in our agent list come last.
- A BDO sees his own branches. The tab label counts the new agents; the Served list tags them
  **New yesterday**; the Excel download gets a *Yesterday by branch* sheet.

### Every BDO gets yesterday's work in Messages
- Each upload of the current file sends every BDO with a branch one message, e.g. *"YESTERDAY Sun 6 Dec
  (CRDB): your branches served 21 agents, TZS 83,020,000 in 25 txns. NEW this month: 4 (...). Month so
  far: 239 of your 700 agents served (34%), TZS ...; 461 still not served."* - with a per-branch line
  when he holds more than one. Uploading the same day again replaces the message instead of adding
  another; filling in an old day sends nothing.

### Agent Locations
- The progress card now counts up as each location is saved.

Schema **v39** (applied automatically): `crdb_daily.new_month`. APP_VERSION 2.2.0, assets v121.

---

## v2.1.0 — 2026-12-07 · The bank's serves count, and every agent's location

### Served in the CRDB file = served for the month
- Every CRDB upload now gives the month's **served** mark to every agent the bank shows with a
  transaction this month, unless somebody already holds it (a BDO's own tick is never moved).
- The credit goes to the BDO who has the agent in **his round** this month; if nobody does, the BDO of
  **his branch**; if he has no branch BDO, the BDO **holding the till** that served him; otherwise
  *unassigned*. A branch officer's score counts every served agent in his branches, so the bank's
  serves reach his performance either way.
- These marks are the bank's record: no receipt is asked and no performance file flags them. A
  closed month is left alone. **Remove this month** on the CRDB tab takes the file's marks off too.
- The upload result says how many agents were newly marked served, and how many served agents are
  not in our agent list (they cannot be marked until they are added).
- The **Served** list on the CRDB tab shows who holds each agent's served mark and where it came
  from (bank file, his own tick, or the performance file).

### Agent Locations - a new sidebar window
- **BDO:** every agent in his branches (or his round, if he has no branch), **served or not**, with a
  box on each row to type where the agent is - Save or Enter, and the cursor moves to the next empty
  box. Filters: Missing, All, Served by the bank, Not served by the bank. A progress tile shows how
  many have a location.
- **Office:** each BDO's agents, how many have a location and how many are missing, plus the agents
  in no BDO's branch. **Open** shows that BDO's list.
- Every location saved here is stamped with the officer's name and kept in the location history,
  as everywhere else.

No schema change. APP_VERSION 2.1.0, assets bumped to v120.

---

## v2.0.0 — 2026-12-07 · CRDB Daily: the bank's own file, every morning

### A new sidebar window: CRDB Daily
- **OM:** every morning, upload the Excel attached to CRDB's *Daily SuperAgent Servicing* mail
  (sheets **Served Agents** and **Unserved Agents**). The app reads both sheets, proposes the day the
  float was served (the newest `Y_TRANSDATE`), and shows the headline figures to check against the
  bank's mail before **Save this day**. The same day again replaces it; an older day only fills its
  own day.
- **Where we stand** - the mail's figures as tiles: yesterday's float and txns, month-to-date float
  and txns, agents served yesterday, served this month of all mapped agents, not served this month
  (%), and agents idle yesterday. A bar per day shows the float served each day.
- **Tills** - every POS: who holds it and where (the OM sets this with **Edit**, or **Add a till**
  for one that has not shown up yet), yesterday's float, month-to-date float and its **share of the
  total**, txns, agents, float out / float back, days worked, and *Worked yesterday / Idle yesterday /
  Dead this month*.
- **BDOs** - each BDO: his tills' float (month and yesterday), the agents in **his branches** the bank
  shows served / not served, and how many of his *served* ticks this month the bank also shows.
- **Served** and **Not served** - the bank's two lists, with branch, BDO, phone and location from our
  agent list. Not served also shows the last day the bank served the agent (from earlier files), and
  marks in red any agent a BDO ticked as served that the bank shows nothing for.
- **BDO:** sees the team figures, his own tills and row, and the agents in his own branches.
- **Excel** downloads it all (days, tills, BDOs, served, not served).

Schema **v38** (applied automatically): `crdb_days`, `crdb_served`, `crdb_daily`, `crdb_unserved`,
`crdb_tills`. APP_VERSION 2.0.0, assets bumped to v119.

---

## v1.99.0 — 2026-12-01 · Edit any location, and last month's unserved

### Any BDO can edit any agent's location - and his name stays on it
- On the Agents list and My Branch, every location now has an **Edit** button (or **Add** when it
  is missing) for anyone who can work agents. The edit box opens with the current text filled in.
- Under each location: **by <name> · <date>** - the officer who entered or last edited it. A location
  changed by a performance file reads **by Performance file**.
- Every change is kept (old text, new text, who, when). The edit box shows the agent's
  **Location history**.
- Locations captured while serving, waking or recruiting are stamped the same way.

### Unserved Last Month - a new sidebar window
- **OM:** at the start of each month, upload the Excel of transacting agents nobody served last
  month. Columns: **Acc Number, Acc Name, Branch, Activation Status**. Pick the month they were
  unserved; uploading the same month again replaces its list. **Remove this month** takes it down.
- **BDO:** sees only the agents in **his own branches** (the OM's branch assignment), with acc number,
  acc name, branch, activation status, phone, location, and whether anyone has served the agent yet
  this month. Search and Excel download included.

Schema **v37** (applied automatically on first load): `agents.loc_by`, `agents.loc_at`, new tables
`agent_location_log` and `unserved_agents`. APP_VERSION 1.99.0, assets bumped to v118.

---

## v1.98.1 — 2026-10-27 · Say when the race is closed

- **The problem:** ticking starts closed, and only the OM opens it. While it was closed, the
  **Mark finished** button simply did not appear, and nothing said why. The only Open button was on
  the race panel lower down the OM's dashboard.
- **OM:** the agent list now opens with one line saying whether ticking is OPEN or CLOSED, with the
  **Open ticking / Close ticking** button beside it. Opening or closing redraws the screen, so every
  button and line updates at once.
- **BDO:** while ticking is open, My Branch and the agent list say so and explain the tick. The Txn
  Acceleration page always says which it is, so a BDO knows when the OM still has to open it.
- **No change to how ticking works.**

APP_VERSION 1.98.1, assets bumped to v117. No database change.

---

## v1.98.0 — 2026-10-27 · The race gets its own tab, and an Excel download

### A Txn Acceleration entry in the sidebar

- **Who sees it:** BDOs and the OM.
- **On a phone** it is one of the four bottom buttons ("Txn Acc"). Flags moves under More, which
  still carries the Flags badge.
- **The page:** the race board (today, this month, every BDO and the ticked agents). Below it, a BDO
  gets **My agents still short**: every agent in his branches below his withdraw target, fewest
  left first, each with its **Mark finished** tick. A search box appears when the list is long.
- **The dashboards keep the race panel** as before.

### Excel download of the ticked agents

- **Where:** a button beside **Today / This month** on the race board, on the dashboards and on the
  new page. It downloads whichever list is showing: today's by default, or the month's.
- **The workbook:**
  - **Summary:** every BDO with agents ticked, confirmed, still short, waiting for the file and not
    in the file, plus an ALL BDOs total.
  - **All BDOs:** every ticked agent with his BDO.
  - **One sheet per BDO** with his own agents: acc, name, phone, branch, time ticked, withdraw
    transactions, target, balance and status.
- **File name:** "Txn acceleration ticks - 27 Oct 2026.xlsx" or "... - October 2026.xlsx".
- **Server change:** the race board now also sends each agent's phone.

APP_VERSION 1.98.0, assets bumped to v116. No database change.

---

## v1.97.0 — 2026-10-27 · The transaction acceleration race (schema v36)

### The OM opens it

- **Where:** a new **Transaction acceleration race** panel on the OM dashboard, with an **Open
  ticking** / **Close ticking** button.
- **While it is open,** every BDO can tick agents. When it is closed, nobody can tick, and the board
  still shows the month's ticks and what the file said about them.

### BDOs tick agents they believe have finished

- **Where:** a **Mark finished** button appears beside the acceleration chip in My Branch, All Agents
  and Follow-up → Acceleration pending.
- **One tap, then "Confirm?"**, the same as the KPI chips.
- **Who can be ticked:**
  - only an agent with a withdraw target this month whom the file does not already show as
    finished;
  - a BDO who holds branches can tick only his own branch agents;
  - one tick per agent per month, and the first BDO to tick him has it.
- **After ticking,** the chip reads "Ticked finished · name". The BDO can remove his own tick while
  it waits for the file. The OM can remove any tick.

### Everyone sees the race on the main dashboard

- **Where:** on the OM and BDO dashboards, for every BDO.
- **The big number:** how many agents were ticked as finished today.
- **This month:** ticked, confirmed by the file, still short, waiting for the file, and achieved in
  the file out of all agents with a target.
- **A table of every BDO:** today, this month, confirmed, still short, waiting, and achieved in the
  file. It has a total row, and the viewer's own row is highlighted.
- **The agents themselves,** under **Today** or **This month**: agent, branch, BDO, time, txn and
  target, and status.

### The performance file checks every tick

- **When:** each performance upload that decides the month re-reads all the month's ticks.
  - **Confirmed:** the file shows his withdraw transactions at or above his target.
  - **Still short:** the file shows him below target. He can be ticked again once he gets there.
  - **Not in the file:** the file does not list him with a target.
- **The upload result** says how many ticks were confirmed and how many are still short.
- **Erasing an upload** puts the ticks it checked back to "waiting for the file".
- **Ticks do not change any score.** Acceleration in the score is still read from the file only.

New table `accel_claims` (schema v36), setting `accel_claims_open`, endpoints `accel_race`,
`accel_claim`, `accel_unclaim` and `accel_claims_toggle`. APP_VERSION 1.97.0, assets bumped to v115.

---

## v1.96.0 — 2026-10-23 · The new look, step 4: the forms, and the rest

This is the last screen-by-screen pass. Every remaining screen was checked on a phone (375px), a
tablet (800px) and a computer (1280px): Upload, Commission & Months, Monthly Scores, Monthly
Targets, Flags, Team, Settings & Data, Messages, Admin, Activeness, Follow-up, Daily Report, and the
Serve and Wake pop-ups. No screen shows low-contrast text or overflows sideways, for both OM and
BDO.

- **Target forms line up:** on Office targets, BDO targets and Week targets, the Target and Weight
  boxes now sit in the same place on every row. A long target, such as 25,000,000,000 float, is no
  longer cut off. On a phone, each KPI shows its name on one line and Target and Weight side by side
  below it.
- **File boxes:** the browser's grey "Choose File" button is now a dark rounded button on Upload,
  Commission and the KPI set-up test.
- **Tick boxes shown as chips are neutral until ticked:** "final file", the KPI on/off chips, the
  report KPI choices and the officers picked for erasing. Before, they used the orange "to do" style
  and read like warnings.
- **On/off switches use soft orange, not solid orange:** dashboard KPIs, working days and Access
  Control. A turned-on Delete permission shows in soft red.
- **Boxes on the bare page get a white fill and an edge:** for example the Month box on Flags and
  Team. Before, they almost disappeared against the grey page.
- **Readable labels:** a label inside a dark selected chip, such as "scores" on Weekly performance,
  is now readable.
- **Flags:** on a phone the claim filters fold behind one Filters button, as on the lists.
- **Screen tabs on a phone:** Upload / Commission, Scores / Targets / Flags and the others stay on
  one line and swipe sideways instead of wrapping.
- **The greeting is shown only on the two dashboards.** It was removed from Flags, Team, Messages
  and Daily Report.
- **Other fixes:**
  - Message Reply and Delete buttons are sized to their text.
  - Admin rows keep their three actions side by side.
  - Permission switches keep one column.
  - A toast is never hidden behind a pop-up.

APP_VERSION 1.96.0, assets bumped to v114. No server or database change.

---

## v1.95.0 — 2026-10-23 · The performance file decides every KPI (schema v35)

### Every tick must match the file

- **The problem:** a BDO's branch page and his score counted more than the Excel did. Ticks the
  file did not show kept counting under a flag, and so did credits from earlier files of the month.
  Visits were the clearest example.
- **Now:** each performance upload removes every served, visit, APK or woken tick that the file does
  not show. That covers a BDO's own ticks, the partner's, and credits from an earlier file. A BDO's
  served, visited, woken, his branch page and his score then add up to the Excel.
- **Kept, not deleted:** a removed tick moves to a new table, `kpi_cleared`, with the upload that
  removed it. **Erasing that upload puts every tick back,** including its photo, note and time.
  "Erase all Excel data" brings back the BDO ticks too.
- **Left alone:**
  - a KPI the file does not carry at all (not one YES in that column);
  - a mark the OM awarded himself;
  - a field recruit, because the bank's file cannot list him yet;
  - agents of a station no longer worked;
  - everything, when a file ticked as final is already in and the new file is not final.
- **Work after the upload:** ticks made after the upload count until the next file checks them.
- **The upload result says what it removed:** for example "12 ticks cleared: 9 visits, 3 woken. Erasing
  this upload puts them back."
- **A woken tick that is removed:** the agent goes back to what the file says about him. An agent the
  file does not list goes back to his status before the wake.

### Woken and lost the bank's way, everywhere

- **Where it applies:** when the performance file has last month's activeness column beside this
  month's, woken and lost now use the same reading as the report card (from v1.94).
- **The office dashboard's Net active and each BDO's activeness credit now use it too,** so all three
  give the bank's figure. A file without last month's column still uses the base file.

### No status is not inactive

- **On the chip:** an agent whose status the file left blank shows **No status**, not "Inactive -
  wake up". He can still be marked woken, with the same proof required.
- **New filters:** **Inactive** and **No status** are separate choices in the My Branch KPI filter
  and on All Agents.
- **On the dashboard:** the Active tile adds "· N no status".
- **In the report workbook:** a blank status reads "No status" instead of "-".
- **Reversing a wake:** the agent returns to his last known status. Before, he always became
  INACTIVE, even when he had no status.

### My Branch shows his branch only

- **The "NO BRANCH YET" list is gone for any BDO who holds a branch.** It showed agents from every
  unassigned branch. A BDO with no branch yet still sees it.

APP_VERSION 1.95.0, schema v35, assets bumped to v113. **Re-upload the current performance file once
after deploying**, so the clearing and the bank's woken/lost run against it.

---

## v1.94.0 — 2026-10-23 · The new look, step 3: lists; activeness the bank's way

### Branch report: activeness now matches the bank

- **What was wrong:** the 22 Oct report showed 28 woken and a net of −16. The bank's figures were 25
  woken and a net of −24 (2,175 active in October against 2,199 in September). The report counted
  agents woken through the month's wake credits, which include BDO ticks, and measured "lost" against
  the base file. The bank reads only the performance file's two columns.
- **Now the PNG and the Excel read the same two columns, agent by agent.**
  - Woken: not active last month, active this month.
  - Lost: active last month, not active this month. A blank status counts as not active.
  - Net is exactly "active now minus active then", which is the bank's figure.
- **Each performance-file row now keeps both columns** (schema v34: `service_history.act_prev` and
  `act_cur`).
- **Older files:** a file uploaded before this release kept no previous column, so the report uses
  the old reading until that file is uploaded again. **Re-upload the 22 Oct file once after
  deploying.**
- **The notes say where the numbers came from:** the PNG footnote reads "Float and activeness:
  performance file of …", and the Excel note adds the same.

### Lists: the filters fold away on a phone

- **All Agents and My Agent Base:** the search box stays. The other filters sit behind one
  **Filters** button, which shows how many filters are on. The first agent now appears on the first
  screen instead of below it.
- **A computer still shows every filter,** as before.
- **My Agent Base:** the "Month" card is gone, because the month already reads "October 2026" under
  the title.

### Fix: the false "App files do not match" warning

- **The cause:** the app's own version number (`app.js`) had stayed at 1.79.0 since v1.80, while the
  server moved on. The page compared the two and warned on every release.
- **The fix:** both numbers now say 1.94.0.

APP_VERSION 1.94.0 (server and app), schema v34, assets bumped to v112.

---

## v1.93.0 — 2026-10-23 · The new look, step 2: the dashboards

### OM dashboard: the office result first

- **The tiles open the page,** right under the month and station controls, ahead of Live work. Live
  work and the file-plus-field table follow.
- **One orange card: Office achievement.** It shows the weighted result the commission is settled on,
  what it releases ("40% of the variable commission is released", from the same ladder as
  `release_for()`), and a 50 / 60 / 70 / 80 / 90 strip.
- **Every KPI tile shows how far it has got:** Served, Float served, Visits, Net active (woken and
  lost), Txn acceleration, APK, any KPI the OM added, and Total agents. Each has a progress bar, an
  attainment chip (green 80%+, amber 50–79%, red below 50%), its target and its weight.
- **Simpler page:** the separate Target Attainment bars and the "My own KPIs" panel are gone, because
  the tiles carry the same information.
- **Long figures:** a tile with a long figure (float in TZS) spans two columns, or the full row on a
  phone, instead of overflowing. Later tiles fill any gap that leaves.

### BDO dashboard: his score first

- **A dark score card at the top:** a ring with his weighted score (flagged claims left out) and the
  three KPIs that weigh most in it, each with a bar.
- **His five numbers as tiles with progress:** Served, Visited, Active, Acceleration (each with what is
  left), and his branch base. On a phone they sit two to a row.
- **The rest is unchanged:** score detail, flags, where he stands, high earners and today's work stay
  below.

### Everywhere

- The greeting is a quiet line in sentence case ("Good morning, Neema") with no emoji.
- Months in headings read "October 2026" instead of "2026-10".

APP_VERSION 1.93.0, assets bumped to v111.

---

## v1.92.1 — 2026-10-23 · A long week label no longer sinks the upload (schema v33)

Uploading the 22 October file with **Week** set to "Week 4 - 22nd" failed with "Database error. Check
config.local.php and that the database exists." The file was fine. The week columns
(`uploads.week`, `service_history.week`) held only **12 characters**, the label was 13, and MySQL
refused the row.

- **Schema v33** widens both columns to 40 characters. Widening a short VARCHAR is a metadata change
  on InnoDB, so it is quick even on `service_history`. The fresh-install table definitions match.
- The upload cuts the week to 40 characters, and the Week box stops at 40.
- **Error message:** a value too long for its column now says which box to shorten (SQLSTATE 22001)
  instead of the generic database error. Every database error's real message is written to the
  server's error log (`error_log`), so the next one can be read rather than guessed.

**To finish the upload: deploy, then upload the 22 October file again.** The week label can stay as
"Week 4 - 22nd".

APP_VERSION 1.92.1, assets bumped to v110.

---

## v1.92.0 — 2026-10-23 · The new look, step 1: sign-in and the main frame

The first step of the redesign agreed from the preview: light, calm, and orange only where it matters.
Login and the frame come first. The dashboards and the lists follow in their own releases.

### Light is now the default

`applyTheme()` treats everyone as light unless they chose **dark**, which is still kept on the
device. The phone's status-bar colour follows the theme.

### Sign-in

- **Wide screens:** an orange brand panel sits beside the form (*Every agent in your branch, in one
  place.*). The form has *Welcome back*, large 52px fields and a full-width Sign in button.
- **Phones:** the orange panel becomes a short band above the form.
- **2FA:** the two-step code screen uses the same frame.
- **Other details:** the Swahili switch is a pill under the form, and the new words have Swahili
  translations.
- **Dark mode:** the new login works in dark too. Everything except the orange panel comes from the
  theme.

### The frame (light theme)

The new-look layer is added at the end of `styles.css`. Dark mode and the colour palettes underneath
are unchanged.

- **Colours:** a warm grey page, white cards with soft shadows and 20px corners, near-black text, and
  a calmer grey for secondary text (5.5:1 on white).
- **Two oranges:**
  - Bright `#F25C14` for large brand areas.
  - Deeper `#C9480C` wherever there is small white text: buttons, badges and "mine" chips. White on
    it is 4.8:1; on the bright orange it would only be 3.3:1.
  - Orange text uses `#B5410B` (4.9:1).
- **Fonts:** Manrope for headings and numbers, Plus Jakarta Sans for text. They load in the
  background (`media="print"` and then swapped on), so a network that cannot reach Google keeps the
  phone's own font and the app never waits for it.
- **Sidebar:** white, with the orange **I** mark (the same letter as the browser tab), and the
  active item is a near-black pill.
- **Controls:** inputs are soft grey and turn white with an orange edge when focused. Buttons are
  solid deeper orange, ghost buttons are white, and chips are rounded.
- **Tables and dialogs:** tables are calmer, and dialogs and toasts are white.
- **Phones:**
  - The top bar is two short rows: the brand on one line with the avatar on the right, then Theme /
    language / Password / Sign out as small pills. It used to take five rows.
  - The bottom menu floats as a white bar with the active tab in orange.
  - Agent rows become white cards.

APP_VERSION 1.92.0, assets bumped to v109.

---

## v1.91.0 — 2026-10-20 · Acceleration is read from the current performance file only

The 16 October performance file has **2** agents whose withdraw transactions reached their withdraw
target: Sophia Isaya Kasubi (TFA ARUSHA, 30 of 30) and Veillah Harold Moshy (SAKINA, 40 of 36). The BDO
performance report showed **4**.

**Why:** the extra agents came from earlier October files. Before v1.90.0 the report mixed the highest
target and the highest transactions across every file in the month. v1.90.0 read each agent's latest
row *that carried a target*. An agent whose target is blank in the 16 October file (224 rows are blank)
therefore fell back to an older week, and still counted if he had reached it there.

**Now** acceleration is read only from the month's **current performance file**, the same file float
comes from (`latest_perf_upload()`). An agent is achieved when **that file's** withdraw transactions are
at least **that file's** withdraw target. An agent the current file gives no target is not achieved,
whatever an earlier week said. This applies to `accel_map()` (which feeds My Agent Base, All Agents,
Follow-up, the report and branch scores), the All Agents "what is left" filter, the office fallback
count and `accel_count()`. The office card already came from the current file's own row-by-row count.

Against the 16 October file, every count now reads 2. Both agents appear under the BDO holding TFA
ARUSHA and SAKINA, or under Unallocated branches if nobody holds them.

APP_VERSION 1.91.0, assets bumped to v108.

---

## v1.90.0 — 2026-10-20 · Achieved acceleration means transactions ≥ target, on one row

An agent counts as having **achieved** transaction acceleration only when **his withdraw transactions
are at least his withdraw target**. Both numbers are read from **the same row**: his latest
performance-file row this month that carries a withdraw target.

### What was wrong

- **Mixed weeks:** `accel_map()` took the **highest** target and the **highest** transactions
  separately across every file in the month. One week's transactions could be set against another
  week's target and read as achieved when no file ever said so. The All Agents "what is left"
  filter did the same. `accel_map()` feeds My Agent Base, All Agents, Follow-up, the branch
  scorecard and every branch BDO's score.
- **"Any file":** the office fallback and the per-officer count (`accel_count()`) counted an agent as
  achieved if **any** file that month showed it, even when a later file said otherwise.
- **Office card at zero:** the office figure from the uploaded file was never passed through
  (`month_actuals()` left `accel` out). With all stations selected, the dashboard's Transaction
  Acceleration card and its attainment always read **0**.

### Now

- Every one of those places reads the agent's latest row with a target and compares that row's own
  transactions with that row's own target.
- The office figure is the count the upload makes row by row when the file is read.
- An agent with only a base-file target has nothing done against it until a performance file reports
  his transactions.

APP_VERSION 1.90.0, assets bumped to v107.

---

## v1.89.0 — 2026-10-17 · Stations no longer worked are not named; fuel removed; flags are the OM's

### Stations no longer worked are not named anywhere

v1.83.0 stopped counting the stations in `excluded_stations`. Now nothing names them either:

- **Reports:** the report picture and workbook no longer carry an "… excluded" note.
- **Uploads:** the result no longer reports skipped rows from that station. A file with nothing else in
  it is refused with a neutral message.
- **Station pickers:** they are no longer offered on the dashboard, Monthly Targets, high earners,
  combined performance and commission screens.
- **High earners:** they are left out of the list.
- **Commission:** commission rows for them are not taken in.
- **Viewed station:** it can no longer be one of them. `station_scope()` falls back to the home
  station.
- **Branch assignments:** a branch whose agents are all in such a station is taken off whichever BDO
  held it (`sync_branch_base()`, logged in the audit as `branch_unassign`), so its name stops appearing
  beside him. October is re-synced once on the first request after deploy. Agent records are kept;
  they are simply not shown.
- **Demo data:** the fresh-install demo user no longer belongs to that station.

### Fuel removed

- **For the OM:** the weekly fuel targets, fuel awards and the "Print all months" fuel report are gone
  from the screen. It is now called **Monthly Scores** and keeps the all-BDO monthly score grid and the
  one-month KPI breakdown.
- **For a BDO:** the fuel alarm across the top of every screen and the *My week, and the fuel it earns*
  panel are gone.

### A BDO does not change anything about a flag

- **Answering:** `flag_respond` is refused for a BDO, and his Flags page is read-only. Each flag shows
  its status, and **With the OM** where nobody has answered yet. There are no True / Not true buttons
  and no "need your answer" badge.
- **Reversing marks:** a BDO cannot reverse a mark that carries a flag, so he cannot make a flag
  disappear by removing the claim. On the server `kpi_unmark` refuses it, and in the lists the × is
  hidden.
- **Dashboard:** the score panel now says the OM reviews flagged claims, with a **See my flags** link,
  instead of asking him to answer them.

APP_VERSION 1.89.0, assets bumped to v106.

---

## v1.88.0 — 2026-10-17 · The report's scores use the office monthly target weights

The weighted score on the BDO performance report (picture and workbook) now weighs each KPI the way
the **office monthly targets** weigh it: Served, Float, Visits, APK, Activeness and Txn Acceleration.
These are the same percentages the office itself is scored by. Each BDO is still measured against
his own targets, counted off his branch list by the base file. Only the weights changed.

- The weights are found the way the dashboard finds them (`office_weights()`): the OM's chosen
  station's row if it has one, otherwise the office-wide row.
- Base growth is not an office KPI, so it is not in the report score.
- Each BDO's sheet shows the office weights in its KPI / Target / Achieved / Weight / Score table.
  Under the Summary, the workbook lists the weights used, for example "Score weights (office monthly
  targets): Served 30%, Float 20%, …". If the office has no weights for the month, it says so and
  shows no scores.

The BDO's own dashboard and the OM's Monthly Targets screen still use each BDO's individual weights.

APP_VERSION 1.88.0, assets bumped to v105.

---

## v1.87.0 — 2026-10-17 · Float from the current performance file, and a "final file" tick (schema v32)

### Float is the current performance file, summed for his branch agents

v1.86.0 used BDOs' own entries for float until the final file, and the figures did not look real. Now
a BDO's float (October onwards) is the sum of the **float served** that the month's **current
performance file** reports for the agents in his branches. Nothing typed is used, and nothing is added
up across weekly files.

- The **current file** is the performance upload ticked final if there is one, otherwise the most
  recent performance upload for the month (`latest_perf_upload()`). Erase it and the previous one
  takes over.
- The **report card, the workbook and his weighted score** all read that one file agent by agent. A
  BDO's float on the picture, his line in the Summary, and the total of his agents' **Float Served**
  column are the same number. TOTAL is the sum of the BDOs' figures. Unallocated branches are read from
  the same file.
- The picture shows the **full figure** (e.g. 1,248,350,000, not 1.25B) so it reads exactly as the
  workbook does. The whole column is set in one size, the largest that fits its widest figure. The
  footer names the file, for example "Float: performance file of 14 Oct 2026". The workbook adds the
  same line under the Summary.
- `float_is_final()` and `bdo_typed_float()` are gone. Typed float no longer counts anywhere in a
  branch-holding BDO's score.

### "This is the final file" (schema v32)

On **Database Upload**, a weekly performance file has a tick: **This is the final file for the month**.
It asks once to confirm. It marks the upload as final (new `uploads.final` column), and that file then
stays the month's current file for float even if another weekly file is uploaded later. The upload
result shows **FINAL FILE**, the uploads list (Settings & Data) tags it **FINAL**, and the default
label is *Final performance - YYYY-MM file*. Erasing it removes the mark.

APP_VERSION 1.87.0, assets bumped to v104.

---

## v1.86.0 — 2026-10-17 · Float is what the BDO enters until the final file; typed APK does not score

Both apply to a BDO who holds branches, from October 2026.

### Float: the BDO's own entries during the month, the final file at the end

While the month runs, a BDO's float is what he enters in the app as he serves, from his daily
reports. The weekly performance files are partial and late. Once the **final performance file** is in,
float becomes what that file says his branch agents served.

The month counts as final once it is **CLOSED**, or once a performance file for it has been
**uploaded after the month ended** (`float_is_final()`). That is the final file the office sends in
while the month sits AWAITING.

The same rule feeds his weighted score and the BDO performance report, so they never disagree:

- **Picture:** the footer says which float it shows, either "Float: as entered by BDOs" or "Float:
  final performance file". Unallocated branches show "-" until the final file, because nobody enters
  float for them.
- **Workbook:** the Summary heading reads *Float Served (Entered by BDO)* or *Float Served (Final
  File)*. The per-agent column is labelled *Float (File)*, because it is always the file's figure for
  that agent.

### Typed APK no longer scores

APK in his score is now only his branch agents' APK updates. The APK count he types in his daily report
is no longer used.

APP_VERSION 1.86.0, assets bumped to v103.

---

## v1.85.0 — 2026-10-14 · Follow-up: who slipped since the base file, and who is nearly there

### A new screen: Agents → Follow-up

It has two lists, worked per branch:

- **Turned inactive:** agents in his branches that this month's base file had **ACTIVE** and the latest
  performance file has **INACTIVE**. Highest earners come first. Each row shows whether the agent has
  been visited or served this month, a missing location, and anyone marked *not coming back*.
- **Acceleration pending:** agents in his branches with a Withdraw Target they have not reached,
  **fewest transactions left first**, with the target, transactions done and what is left. The heading
  says how many of the branch's targets are already achieved.

A **BDO** sees his own branches only. The **OM** chooses **All BDOs** (which adds a BDO column), one
BDO, or **Unallocated branches**. Both lists download as one Excel workbook, with the office letterhead
and one sheet per list. If the base file or a performance file for the month is missing, the empty list
says so rather than looking like good news. Manyara is excluded, as everywhere. New endpoint `followup`.

### Float on the report card is the agents' float only

Float for a BDO who holds branches (October onwards) is now the float his branch agents served, as
the performance files report it. What he types into his daily report is no longer added, both on the
report card and in his weighted score, so the two always agree. The workbook's Summary has one
**Float Served** column instead of three. His typed APK count still counts as before.

APP_VERSION 1.85.0, assets bumped to v102.

---

## v1.84.0 — 2026-10-09 · Manyara off the agent lists, and reports that read like the office made them

### Manyara is not on the agent lists either

v1.83.0 took Manyara out of every performance number. These lists still showed its agents when the OM
viewed all stations, and now they don't:

- **All Agents:** the list, its counts and its filters.
- **All agents download:** each agent now goes on the sheet of the BDO who holds his branch, rather than
  whoever last served him. Agents nobody holds go on **Unallocated branches**.
- **Locations download.**
- **Prepared agent report** (overall / one officer / every officer). Its separate **VACANT** and
  **UNALLOCATED** groups are now one group, **UNALLOCATED BRANCHES**.

### The BDO performance report reads like an office report

The scorecard picture and workbook were full of explanation sentences. They now look like something
prepared in the office:

- **Picture:** a letterhead (*Hardware Supermarkets – CRDB Super Agent*, **BDO PERFORMANCE REPORT**, the
  month and "As at" date). Plain column names: Served, Float (TZS), Visits, Txn Acceleration, Inactive to
  Active, Active to Inactive, Net Active, Score. Only the % and how many are left under Served and Visits.
  Rows are TOTAL (6 BDOs, average score) and UNALLOCATED BRANCHES. The explanation sentences are gone;
  instead there is a colour key (80% and above / 50% – 79% / Below 50%) and "Manyara excluded".
- **Workbook:** the same letterhead and a "Date:" line. Title-case headings (Served %, Not Served,
  Accel Pending, Total Float, …), whole-number percentages, a TOTAL row, and "Note: Manyara excluded."
  Each BDO's sheet has his name, branch and month, then **KPI / Target / Achieved / Weight / Score** with
  an **Overall Score** line, then his agents. Agent values read Woken / Lost, Achieved / Pending, and
  Active / Inactive. The column formerly called Left is now Balance.
- **Files** are named `BDO Performance Report - October 2026.png` / `.xlsx`, and the button is
  *BDO performance report (PNG + Excel)*.

APP_VERSION 1.84.0, assets bumped to v101.

---

## v1.83.0 — 2026-10-09 · Measured by branch: the scorecard, scores, fixed targets, and no Manyara

Four changes that belong together, because all four follow from the same rule — **every BDO is measured
on his branches.** The scoring and target rules start in **October 2026** (`PERF_RULES_FROM`), so
September and earlier keep the numbers they were scored with.

### 1. Manyara is not read for performance

Stations listed in the `excluded_stations` setting (default `MANYARA`) are left out of everything that
counts:

- **Uploads:** their rows are skipped entirely — no office totals, no credits, no flags, no activeness,
  no service history. The upload result says how many were skipped.
- **Office totals:** "all stations" is rebuilt from the per-station breakdown without them. The ledger
  fallback and the BDO, high-earner and combined reports leave them out too.
- **Rounds:** no BDO's round holds them. The branch list for assignment, *Agents no branch holds*, *Still
  asleep* and the sleeping-agent sweep leave them out. October's rounds are re-synced once on the first
  request after deploy.

### 2. A BDO's score counts every agent in his branches, whoever ticked it

For an officer who holds branches, `bdo_actuals()` and `bdo_actuals_unflagged()` now read off his
branches (`branch_actuals()`): served, visits, APK and wakes count every agent in his branches with that
KPI done this month — by the performance file, by him, by a colleague or by the partner. Float is the
file float of his branch agents plus his own typed daily reports. Acceleration counts his branch agents
who reached their Withdraw Target. A claim under an open flag still does not count. An officer with no
branch keeps the old personal-credit rule.

### 3. Targets come from the base file; the OM sets the weights

When the month's base (fixed) file is uploaded, `fix_bdo_targets_from_base()` sets each branch-holding
BDO's targets from his branch list at that moment, and they stay the same for the month:

| Target | Set to |
|---|---|
| Serving | every agent in his branches |
| Visits | every agent in his branches |
| Activeness | agents the base file has INACTIVE (to wake) |
| APK | agents not on the required APK version |
| Acceleration | agents the base file gave a Withdraw Target |
| Base growth counts from | the size of his list |

On the Targets screen those five show read-only, labelled with where they came from. The OM sets the
weights, plus float and the base-growth ceiling, which are amounts rather than agent counts. Saving one
BDO, or "Apply to ALL BDOs", never overwrites the fixed counts. The upload result lists what each BDO
was given.

### 4. The branch scorecard (PNG + Excel)

**Reports → Database Upload → Prepared reports → Branch scorecard (PNG + Excel)**, for the month chosen there.

**The picture** (`BDO_branch_scorecard_YYYY-MM.png`) is 2400 px wide with large bold type, so it can be
read across a room or in a WhatsApp group. It has one row per BDO, **highest weighted score first**, then
an **ALL BDOs** total (its score is the average of the officers'), then a grey **UNALLOCATED BRANCHES**
row for every branch no BDO holds.

| Column | What it counts |
|---|---|
| Agents | every agent in his branches |
| Unique served | agents served this month (by anybody), with % and how many are left |
| Float served | file float for his branch agents + his typed daily reports (TZS, shortened) |
| Visits | agents visited, with % and how many are left |
| Txn acceleration | achieved / agents with a Withdraw Target, with % |
| Inactive → Active | wake credits this month — the same count his score uses |
| Active → Inactive | ACTIVE at the start of the month (base file, else last month), INACTIVE now |
| Net active | woken − lost |
| Weighted score | his score from the same function as his own dashboard |

Served, visits, acceleration and score are tinted green (80%+), amber (50–79%) or red (under 50%). A
claim under an open flag is not counted. The picture also appears on the page.

**The workbook** (`BDO_branch_scorecard_YYYY-MM.xlsx`):

- **Summary:** the same table with full numbers and the weighted score. Float is split into from-files
  and typed. It also has APK updated, active now, inactive now, and the Unallocated branches row.
- **One sheet per BDO:** his score, then how it is made (each KPI's target, done, weight and % achieved),
  then every agent in his branches. Each agent row has served (YES / NO / FLAGGED and by whom), visited,
  APK, float, activeness at start / now / change, withdraw target, transactions, left, and achieved/short.
  The heading row has a filter.
- **Unallocated branches:** every agent whose branch no BDO holds.

New endpoint `branch_scorecard` (management only, rate-limited). `accel_map()` accepts `null` for every
agent.

**To apply to October: deploy, then upload the October base (fixed) file again** — that sets the
targets — and set the weights on the Targets screen.

APP_VERSION 1.83.0, assets bumped to v100.

---

## v1.82.0 — 2026-10-06 · The base file is the month's activeness — nothing carried survives it

The October base file was uploaded and the app's active/inactive numbers did not match the file's.

### Why they differed

1. **Carried statuses stayed.** When the month rolls, every agent keeps last month's status until a
   file says otherwise. The base file only overwrote agents it listed, so any agent the app knew who
   was not in the file still counted with September's status.
2. **Blank or unrecognised cells kept the carried status.** A row whose status was empty, or written
   as *Not Active* / *Non-active* / *In-active*, was read as blank and left last month's value in place.
3. **The *Still asleep* count stopped at 600**, because it counted the list and the list is capped.
4. **A file with only this month's column blanked last month's status** (`act_prev`) for every agent.
   That hid the *was active* tags and the slept/lost counts.

### What changes

- **A base file with an activeness column is the authority on it.** Every agent in the file gets
  exactly the file's status, including blank. Every agent **not** in the file has the carried status
  cleared. Left alone: agents created this month, agents a BDO woke this month, and agents a
  performance file already read this month, because their information is newer than the base file.
  A base file with no activeness column changes nothing about activeness.
- `act_norm()` reads letters only, and also understands *not active*, *non active* and *in-active*
  as INACTIVE.
- `act_prev` is replaced only when the file has a previous-month column.
- The upload result shows the file's active / inactive / blank counts beside the app's totals, how
  many carried statuses were cleared, repeated account rows, and any status values it could not read.
- *Still asleep* shows the true total, with "showing the first 600 of N" when the list is cut.
- A status from this month's base file no longer carries the *carried* tag.

**To apply to October: re-upload the October base file after deploying.**

APP_VERSION 1.82.0, assets bumped to v99.

---

## v1.81.0 — 2026-10-06 · Transaction acceleration on every agent (schema v31)

Every agent with a Withdraw Target now shows, on **My Agent Base** and on **All Agents**, what he is
asked to do, what he has done, and what is left: `Withdraw Target − Withdraw transactions`.

- **Where the numbers come from.** The performance file is the authority: its Withdraw Target and
  Withdraw transactions, highest reading of the month. Until a performance file has given an agent a
  target, the **fixed (monthly database) file's** target is shown with nothing done against it, so
  the whole target reads as left. That file was already reading the target and throwing it away;
  schema v31 keeps it on the agent (`wd_target_base`, `wd_target_month`).
- **The chip.** Red `12 left · 23/35` while short; green `Accel achieved · 35/35` once done.
- **Green row.** An agent who has achieved his full target has his whole row (or card, on a phone)
  marked green.
- **Least left first.** My Agent Base gets an *Acceleration* filter (still short / achieved / has a
  target) and a sort *Acceleration – least left first*: still-short agents ascending by what is left,
  then the achieved ones, then those with no target. Picking the filter switches to that sort. All
  Agents gets the same filter; *Still short* comes back least left first across all pages.
- **One reading everywhere.** The dashboard's Acceleration card now counts from the same per-agent
  figures as the list (`accel_map()`), so it includes targets from the fixed file too.

APP_VERSION 1.81.0, assets bumped to v98.

---

## v1.80.0 — 2026-10-05 · His branch agents are his, whoever served them

A BDO's base is every agent in the branches assigned to him. It does not matter who served the
agent, and it does not matter whether a physical location has been captured.

### The gap this closes

His agent list already read his branches directly, but the stored `base` table did not always agree.
That table allows one owner per agent per month. If last month's carry or a serving credit had left an
Arusha agent under another BDO (one holding no branch, or the partners/unassigned rows),
`sync_branch_base()` did not remove that row, so its `INSERT IGNORE` could not give the agent to the
Arusha officer. He saw the agent on his list, but his weekly serving target, base count, coverage
ranking and the team reports did not count him, and the other BDO's numbers did.

- `sync_branch_base()` now also removes any row where the agent's branch has an officer and the row
  belongs to someone else. Agents in unassigned branches are untouched, as before.
- `base_start_default()` (the base-growth floor) no longer drops agents with no location for an
  officer who holds a branch, so it counts the same way his base does. Officers with no branch keep
  the old rule.
- A month that was already open when this shipped is re-synced once, on the first request after
  deploy, so the fix does not wait for the next upload or branch assignment.

APP_VERSION 1.80.0, assets bumped to v97.

---

## v1.79.0 — 2026-09-27 · The branch is the round, and nine numbers say where he is

### His base is his branches — exactly

`sync_branch_base()` already pushed every agent of his branches into his base, and pulled out any agent
whose branch belonged to **another** officer. What it never pulled out: an agent with **no branch at
all**, an agent in a branch **nobody holds**, and — added separately — **every agent he served this
month** that had a location captured.

So a round was "his branches **plus** strays", and the strays counted in his denominator: his coverage,
his weekly serving target, the base he is measured on.

Membership is now one thing: **the agent's branch is assigned to him.** Nothing else adds to it and
nothing else takes away from it.

- **Each agent keeps his own physical location.** Nothing here reads, writes or clears it. A branch agent
  whose location nobody has captured is still his — he is a door to go and find, which is the whole point
  of the list.
- An officer who **holds no branch yet** keeps the old composition, or the screen would go blank on him
  before the OM has assigned anything.
- Only officers who **do** hold a branch have strays removed, for the same reason: with no branches
  assigned anywhere, the strict rule would empty every round in the office.

### A recruit can no longer walk out of his own round

The branch decides whose round an agent is in — so an officer who typed a branch that was not his would
add the man to the system and **never see him again**. Three field paths could do it: the direct recruit,
the agent-recruit form and the pipeline form.

All three go through one rule now: **blank means his own first branch, and a branch he does not hold is
refused, naming the ones he does.** Where the app knows his branches it offers them as a list, so in the
normal case there is nothing to type.

### "New agents to claim" was promising something it can no longer do

That list is agents no base row holds — which, now that every branch agent is in one, means **agents
whose branch is assigned to nobody**. It used to say *"serve one and he joins your round"*. That is no
longer true: the work still counts for whoever does it, but the agent only joins a round when the OM
gives his branch to an officer. The list says that now, and is headed **Agents no branch holds**.

### Nine numbers, on top of his dashboard

*Priority / Total Base / My Served / Month* gave him two counts of the same round, his own tally, and a
month already printed in the line above. Replaced with the five cards that carry nine numbers — each one
**done and still to go**:

| | |
|---|---|
| **My branch base** | the agents his branches hold, and which branches they are |
| **Active** | and how many are inactive, as the last performance file read them |
| **Served** | and how many are still to serve, with the share done |
| **Visited** | and how many are still to visit, with the share done |
| **Acceleration** | done, and how many of those in play are still short |

**Served and visited count work by anybody** — him, a colleague, or the partner. What he needs from a
counter is the work left on his streets, not his own tally: an agent the partner already served is not a
door he needs to walk to. **His weighted score is unchanged** — that still counts only his own marks, in
the panel directly underneath.

**Acceleration counts only the agents the file gave a withdraw target.** It is all-or-nothing per agent,
and an agent the file says nothing about is in neither number — otherwise the card would read *3 of 400*
in a month where only twelve agents were ever asked for anything.

---

## v1.78.0 — 2026-09-27 · The rest of the screens

The same treatment as v1.77.0, applied outwards. Along the way the screens gave up four defects that no
syntax check could see, so this release ends with a checker that finds them.

### Three things that were broken and silent

**Waking a sleeping agent did nothing.** The Activeness button called `markKpi()`. The function is
called `kpiMark()`. Nothing is named `markKpi` anywhere, so every tap threw a `ReferenceError` in the
officer's phone and the wake was never recorded — the comment above it says *"waking reuses the chip's
own path, receipt rule and all"*, which is exactly what the correct name does.

**"Load his data" on Settings & Data threw too.** Its button said `data-action="bdLoad"`, and so does
the Team screen's month picker. `onClick` answered the Team one first, looked for a `#bdMonth` field
this screen does not have, and died. The inspector has its own name now.

**A BDO's own report-day grid was headed in management's words.** There were *two* functions called
`reportDaysPanel` — his and the office's — and because they are declarations the second silently won
for both call sites. One definition now, and `mine` decides what it says.

### Working days came back

`working_days_save` has been live on the server all along, and **every MISS mark on every report-day
grid is decided by it.** The panel that set it was removed in an earlier release: the endpoint, the
per-officer column and the office setting all survived, but nothing rendered its fields any more — so
the office had been stuck on the Mon–Sat default with no way to say otherwise, and no error to show for
it.

It is a grid now, not a form: the office week on the top row, every officer under it, seven days across.
The real question is *who works Sundays*, and that is a column. An officer whose row matches the office
week keeps no override, so changing the office week still changes him.

### Fewer things, screen by screen

| Screen | Was | Now |
|---|---|---|
| **Daily Report** | Send report · route plan · performance trend · my reports · my report days | **route plan · float report · my report days** |
| **Dashboard (OM)** | 9 panels, 9 cards, six KPIs shown three times each | **4 panels, 4 cards** |
| **Settings & Data** | rules · filing · uploads · one BDO · erase members | **rules (+ working days) · filing · uploads · erasing** |
| **Messages** | announcement · market feedback · your box | **write · your box** |
| **Admin** | 2FA · members · access · activity | **members · access · activity** (2FA is a footnote once it is on) |

- **The officer's KPI bars were on two screens.** His score panel on the dashboard and "Performance
  trend" on Daily Report were the same `perfBars()` of the same numbers. Where he writes the report he
  now gets one line — his score, and the way to the bars — because that is the only question the report
  answers.
- **His float table and his report-day grid said the same thing.** The table existed to show the float
  per day; the grid showed OK/LATE/MISS for the same days with the float hidden in a tooltip, which on a
  phone is nowhere. The float is in the cell now and the table is gone.
- **Six KPIs, three times over.** On the OM's dashboard each of Served, Float, Visits, APK, Activeness
  and Acceleration had a card, a bar under it, and a row in the combined table under that. The table is
  the only one carrying the target, the field half and the attainment, so the cards keep what it does
  not say: how many agents there are, and the headline the commission is settled on. With no combined
  figures (that endpoint is allowed to fail) the full cards and bars stay — then they are all there is.
- **A filter row is not a panel.** Six screens wrapped a month picker and a Load button in panel chrome,
  so the controls read as the first content on the page. One `.toolbar` now.
- **Progressive disclosure, once.** A `reveal` action for the whole app: Admin's five-field add-member
  form and the 2FA switch-off wait until they are asked for.

### Dead code removed

`heStationsFill()`, `heLoad()` and `heUpload()` served a high-earner panel replaced long ago — nothing
had rendered `#heStation`, `#heBox` or `#heFile` since, and two dispatch branches pointed at them. High
earners come from the officer's own band filter and the Upload screen's "high earners" kind.

### A checker for what `node --check` cannot see

`verify.py` cross-checks every call against every declaration, every `data-action` against its handler
(both ways), every `data-change`, every deep link against the real tab list, and every `elById` id
against what is actually rendered. All four bugs above would have been caught the day they were written.

### Still to do

The OM's Team drill-down still shows **high earners served and not served as two panels**, and his
score beside his month-by-month, and **Base coverage beside Per BDO** — two per-officer tables that want
to be one.

---

## v1.77.0 — 2026-09-27 · Fewer things, said once

### A panel that was comparing a number with itself

v1.72.0 made the headline score the honest one (flagged claims do not count) and renamed the second
figure to `performanceIfCleared`. **The officer's score panel was never updated.** It still read
`performanceClean`, which the server had stopped sending, so it fell back to the same object and
showed **the same number twice** with a permanent `0%` between them — a panel whose entire job is to
compare two figures had been comparing one figure with itself, and its labels still described the old
meaning.

Fixed, and the labels now say what the numbers are: **This month** (flagged claims already taken off)
and **If my flags were cleared**. The gap between them is what answering the flags is *worth* — a gain
to go and get, not a cost already paid.

### The officer's dashboard: eight panels down to five

| Was | Now |
|---|---|
| My day so far **+** Live work today — whole team | **My day so far**, with the team as a section inside it |
| My weighted score vs target **+** My score, month by month | **My score**, with the last three months inside it |
| Fuel alarm strip **+** My week, and the fuel it earns | the **week panel** here; the strip on every other screen |

His day and the team's day were the same question asked twice, an inch apart, both headed with
today's date. His score and its trend were two panels showing the same number under different
headings. The fuel figure appeared in a banner and again in a panel directly below it.

The always-visible fuel strip still does its job everywhere else — which is what *always visible* was
actually for.

### The design pass

Measured problems, not a restyle. Appended as a layer rather than merged into 880 lines of live CSS,
because rewriting all of it to change spacing would risk every screen at once.

- **Touch targets.** Buttons were about **31px** tall. On a phone, in the field, that is a miss
  waiting to happen. Everything interactive is now at least **44px**; `.mini` stays smaller because it
  only ever sits inside a row that is already comfortably tappable.
- **No zoom-on-focus.** Inputs under 16px make iOS zoom the whole page on focus, and the officer then
  pinches back out to read what he typed. Fields are 16px on phones.
- **One spacing scale.** Panel padding was `18px`, which belongs to no scale and made every gap on
  the page slightly arbitrary. Everything is on a 4/8 rhythm now, with wider padding only where the
  screen can afford it.
- **One surface at a time.** Every panel was a gradient with a shadow, so nothing sat above anything
  else and the eye had no route through the page. Flat surface, hairline top-light, nested panels drop
  back instead of competing.
- **One motion.** A single duration and easing for every micro-interaction, and a press that answers
  the finger — transform and opacity only, so nothing reflows while it moves.
- **Quieter accents.** The brand mark pulsed for ever in the corner of every screen. A thing that
  moves without meaning is a thing the eye keeps checking.

### Still to do

This pass fixed the worst screen and the global layer. **Daily Report (5 panels), Settings & Data (4)
and Admin (4)** have not had the same treatment yet.

---

## v1.76.0 — 2026-09-27 · Six tabs

Thirteen tabs was a filing cabinet, not a tool. Half were one screen each, and a man looking for Flags
had to remember whether it lived beside Targets or beside Messages.

Seven nav entries exist; **no role sees more than six**, and nothing was removed — screens that belong
to one job now sit together behind sub-tabs.

| | Sees |
|---|---|
| **OM** | Dashboard · Agents · Performance · Reports · Team · Settings |
| **BDO** | Dashboard · My Branch · Agents · Flags · Messages |
| **MD** | Dashboard · Agent List · Monthly Targets · Commission & Months · Team · Messages |

- **My Branch** — his agents, daily report
- **Agents** — the agent list, activeness
- **Performance** — fuel & weights, monthly targets, flags
- **Reports** — upload, commission & months
- **Settings** — settings & data, messages, admin

**Activeness sits with the agent list**, not in My Branch: waking an agent is work on the agent
database, and putting it in My Branch would have forced a "My Branch" tab onto the OM, for whom it
means nothing.

### A group with one screen is named after that screen

An officer who may see nothing under Performance but Flags is shown a tab that says **Flags**. A tab
called *Performance* that turns out to hold one unrelated-sounding page is how people decide an app is
confusing. The OM, with three screens under it, still sees *Performance*. Same rule gives the BDO a
**Messages** tab rather than a *Settings* tab containing only his inbox.

### Three things that would have broken quietly

**The permissions matrix was drawn from the navigation.** Folding tabs together would have removed
Daily Report, Upload, Targets, Commission, Flags, Messages, Data and Admin from the only screen where
their permissions are set — while the server went on enforcing rules the OM could no longer see or
change. The matrix now draws the **server's** module list, which has not changed; a nav group is not
something you can grant.

**The unread-message and flag badges were keyed to tabs that no longer exist.** They now sit on the
group — and on the sub-tab chip inside it, so a count is never hidden one level down.

**Deep links pointed at removed tabs.** *Work on my flags*, *Set this month's targets*, *Go to Weekly
Upload* and *Open the Flags panel* now name the group **and** the screen inside it, so they land where
they always did rather than on whatever that group was last showing.

The super admin still lands on Admin — which means naming both the group and the screen, or he would
open Settings & Data every morning.

---

## v1.75.0 — 2026-09-27 · The prepared reports, and the week counts what is left

### The weekly serving target counts what is left, not the whole round

The serving KPI was a share of his round, and the round did not start again on Monday — but the
denominator did. A man who served 100 of his 300 agents in week one was asked for a share of 300
again in week two, which is partly asking him to serve people he has already served. Worse, it made
the target harder every week: the men still unserved are the ones he could not reach the first time.

The denominator is now **the agents in his round still unserved when the week opened**. Served means
served by anybody this month — a second call on an agent already served is not the work the target is
asking for. The screens say so plainly now: *left to serve*, not *round*.

### The prepared reports

Built to the shape of the workbook the office was assembling by hand — **Database Upload → Prepared
reports**, where the performance file goes in:

- **Overall (all BDOs)** — grouped by officer, with VACANT for branches nobody holds and UNALLOCATED
  for agents with no branch on record.
- **That officer** — one officer, grouped by his branches.
- **Every officer, one file each** — fetched one after another, about a second apart, so a shared host
  is not hit with six heavy reports at once.

Each file carries the header block (agents, served, visited, active, with the fractions formatted as
percentages), how those sit **against the whole network**, the breakdown by branch or by officer, the
PRIORITY line, and then every agent: `No. | Agent Acc | Agent Name | Phone | Branch | Serving |
Visiting | Activeness`.

### Ordered by commission, with no commission in it

The agent list is sorted **highest commission first**. The order is the instruction — an officer works
down a list — but what each agent earns the company is **not printed anywhere in the file**. Printing
it would turn a work list into a ranking of who is worth calling. The **No.** column carries the
priority instead.

### One honest difference from your sample

Your sample stacks two lines inside a single cell (*"96 served · 43.0%"* above *"127 not served"*).
The free SheetJS build writes number formats but not wrap-text, and a stacked cell without wrap shows
only its first line in Excel — which would silently drop half the summary. Those became **two rows**
instead: same numbers, same columns, nothing lost. If you want the stacked look exactly, say so and I
will generate it as a styled HTML workbook, which Excel opens natively and which can carry wrap and
colour.

---

## v1.74.0 — 2026-09-27 · The branch is the round (schema v30)

**The business change:** officers are assigned to branches. Everything follows from that — who is in a
man's round, and whose serving, visits, activeness, float and transaction acceleration count.

Until now a round was assembled from what an officer had served and whose name a file put beside an
agent, and the office spent months asking why the number never matched what it had actually given the
man. The office assigns branches, so the branch is what the app holds now.

### One officer per branch

Enforced by the key. A branch with two officers cannot answer *whose KPI is this*, and the whole point
is that it can. An officer may hold as many branches as the office gives him.

**Agents → Branches and who holds them.** The list is built from the agents themselves, so a branch
that appears in a file appears here the same day — there is no second list to maintain, and no way to
have a branch full of agents the assignment screen has never heard of. It shows how many branches are
assigned and how many agents that covers.

### It can be rolled out one branch at a time

**A branch nobody is assigned to keeps behaving exactly as it did.** Serving still wins there, the
file's *Assigned BDO* column still applies there. Assign one branch, watch it, assign the next. Nothing
has to happen in a single night.

### What changes for an assigned branch

| | Before | Now |
|---|---|---|
| Who is in his round | served + whoever a file named | **every agent in his branches** |
| Who gets the KPI credit | the file's *Assigned BDO* column | **the branch's officer**, whatever the column says |
| Another officer serves his agent | the agent moved to that officer | **the agent stays** — a visit does not move a shop to another branch |

Rounds follow an assignment **immediately** — an OM who had to wait until next month to see it would
assume it had not worked. They are rebuilt again after every performance upload, so agents arriving in
a file land with the right officer.

### The priority base is ordered by money

His round now comes back **highest commission first**, with the agents carrying nothing at the bottom.
An officer works down a list, so the order of the list decides what actually gets done.

### His branch's share of the commission

When the commission file is uploaded, each officer sees at the top of his dashboard **what percentage
of the super-agent commission his branches brought in** — his branches' agents against the whole
commission file, because the question he is asking is how much of the money the office earned came off
his own streets.

It appears **only once the office itself has cleared 50%** for the month, as asked. Below that the
server sends nothing at all: a share handed out in a bad month reads as the app telling him the month
went well when it did not.

### One rule this reverses, on purpose

An agent with **no physical location** used to be in nobody's round. Inside an assigned branch he now
is in one — you asked for *all* his branch agents, and the officer is responsible for the whole branch
whether or not somebody has captured the shop's location yet. Outside an assigned branch the old rule
still stands.

### Not in this release

The **prepared reports** wait on your sample's header row. The **six-tab layout** is deliberately a
separate release, so that if navigation breaks it is obviously the cause.

---

## v1.73.0 — 2026-09-24 · All BDO monthly weights on one screen; three months for the officer

**Asked for:** one window showing every BDO's monthly weights, downloadable as all months, one month,
or month by month — and an officer able to see his own monthly achievement for three months only.

### The grid — Fuel & Performance

`bdo_performance` answered *how is everyone doing this month* and `bdo_score_history` answered *how has
this man travelled*. Neither answered the question an OM opens the app with — **who is drifting** — and
he was reading it by loading one month, writing the numbers down, and loading the next.

Officers down, months across, the average at the end. It arrives sorted by that average, because that
is the column he sorts on anyway, and an officer nobody has set targets for sits at the bottom rather
than mixed in among the low scores. Show the last 3, 6, 12 or 24 months.

A month an officer had no targets in reads as **–**, never 0. Nobody scored zero; the OM simply never
set a target, and a zero would drag his average down for a month that was never measured.

Same maths as everywhere else — flagged claims do not count (v1.72.0), and a KPI switched off in a
given month is not scored in that month.

### Three downloads, because they are three different documents

| Download | What it is |
|---|---|
| **All months** | the whole grid as one sheet, plus average and months-scored |
| **Month by month** | one sheet per month — for handing a single month to one person without cutting the workbook up |
| **One month, in full** | the month on the picker below, **KPI by KPI**: each KPI's percentage and its done/target |

### Three months for the officer

His panel asked *am I getting better*, and answered it with two years he cannot change and did not ask
for. It now shows his **last three months** — the ones he can still do something about.

The limit is enforced on the **server**, not by what the screen asks for: what a man may see is not a
thing the caller gets to choose. Management still gets the long view, because it is asking a different
question, about direction of travel over a career.

### Housekeeping

`APP_VERSION` moves to 1.73.0 in both files, as promised last release — that is what keeps the
partial-upload warning able to fire.

---

## v1.72.0 — 2026-09-24 · A flagged claim does not count towards the score

**Asked for:** when the month's performance file is inserted, a BDO's flags must not count in his
performance weight total.

A flag is the office file saying it cannot see the work a claim describes. Until that is settled the
claim is unproven — and an unproven claim was still being weighed into the month's score. A man who
marked a hundred agents the file had never heard of scored as though he had served them. **The flags
sat beside the score, contradicting it, and the score was the number anybody actually read.**

The monthly weighted score is now built from **unflagged claims only**, everywhere it is shown:

- the OM's monthly performance table
- an officer's month-by-month history
- the printed Fuel & Performance report
- the public BDO ranking
- the officer window and one-officer detail
- the officer's own dashboard

### Nothing is deleted, and nothing is final

The claim still stands and the officer can still answer it. The moment the OM **clears** the flag, the
credit returns to the score by itself — clearing removes the very row the score reads. A flag the
officer has *answered* but the OM has not yet cleared still does not count: an answer is a case, not a
ruling.

### No month-status test, on purpose

Before a performance file is uploaded there are no flags, so the scored figure equals the raw one.
After it, the flagged claims drop out. That is exactly the behaviour asked for, with nothing to switch
on and nothing to remember.

### On the officer's own screen the two numbers swapped places

He was shown his score, and beside it what it would be *if every flag were upheld*. Now he is shown
the real score — flags already excluded — and beside it **what it would become if every flag were
cleared**: the size of the prize for answering them, which is the only reason to show a second number
at all.

### What this does not change

**Commission is untouched.** It settles on the *office* achievement, computed from office KPIs against
office targets, not from any officer's weighted score. **Weekly fuel is untouched too** — it scores a
date range of its own, and flags are a monthly reconciliation. Say the word if fuel should ignore
flagged claims as well.

### Found on the way: the partial-upload guard had stopped guarding

`APP_VERSION` is compared browser-against-server to catch a half-finished upload — "browser files are
version X, the server is Y". Both files have read **1.55.0** since that release, so they agreed no
matter which of them was stale, and the guard has been unable to catch anything for seventeen
releases. Both are now bumped to 1.72.0, and bumping them is part of a release from here on.

---

## v1.71.0 — 2026-09-22 · Unserved high earners, in any commission band

**Asked for:** let the OM pick a commission range for unserved agents — "from some to some", any values
— print it in Excel, and show whether each agent is owned by a BDO and where he is.

**High earners NOT served** now asks for the band first. Two boxes, *commission from* and *to*; either
may be left empty for no limit on that side. The fixed lists A to E sit underneath as one-tap shortcuts,
but the question an OM actually asks is often *who between half a million and a million has nobody been
to*, which is not one of the lists.

The two numbers are put in order whichever way round they were typed. "1,000,000 to 500,000" is a band,
not an empty result, and refusing it would only make a man retype what he plainly meant. The range he
chose is remembered for the next time the box opens.

The sheet now says **Owned by a BDO: YES / NO** in its own column, beside the BDO's name — so a blank
name cell cannot be mistaken for a missing value — and keeps the **physical location** next to it,
since the two together are what the OM acts on: who should go, and where to.

It prints properly. Column widths are set for paper, so the sheet does not come off the printer as a
row of truncated slivers, and a second sheet, **About**, carries the month, the band, and how many are
owned, unowned, and without a location — so a printed copy still says what it is a list of. The file
name carries the band too.

---

## v1.70.0 — 2026-09-19 · Why the rounds are this size, and the money nobody owns

**Reported:** an officer has been serving agents for months and his round is still small, and getting
smaller.

### The gates, counted

Four rules decide whether an agent is in anybody's round. Each is defensible on its own; together
they can empty one, and **every one of them is invisible once it has done its work** — which is why no
screen could answer the question.

| Rule | Effect |
|---|---|
| No **physical location** | cannot be in any round, ever, until somebody captures where he is |
| No officer **named in the file** | nothing to hand out — only agents he personally served can join |
| Marked **won't return** | deliberately excluded |
| Never served, never named | never in any round |

**Agents → Why the rounds are this size → Check now** counts all of them for the month: how many
agents exist, how many are in a round now and were last month, how many dropped, how many are held
out by each rule, whether the month-start carry and the all-months join ran, and the size of each
officer's round.

The number that usually explains it is **"named by this month's files"**. Since v1.68.0 an agent joins
a round when a file names an officer beside him — but if that *Assigned BDO* column is empty, there is
no portfolio to hand out, and a round can still only hold what that officer personally served. When
that count is zero the panel says so outright, in red.

### High earners nobody has served

`he_report` answers nearly the same question, but it reads **from the rounds**: an agent in nobody's
round is in nobody's report. Those are exactly the ones worth finding — real money sitting in the list
with no officer's name against it, invisible *because* it belongs to no one.

The new **High earners NOT served** download starts from the high-earner list itself and hangs the
round off it, so an unowned agent still appears with the **BDO column left blank** — the OM's cue to
give him to somebody. One sheet: list band, agent, account, commission, BDO, phone, branch, physical
location, station, agent status, and whether the account exists in the agent list at all.

An account on the high-earner list that the office has never created as an agent has no station of its
own, so the station filter deliberately keeps it in: money the office has no record for is the worst
kind to drop out of a report.

---

## v1.69.0 — 2026-09-14 · Fuel & Performance: a screen for the OM, and an alarm for the officer (schema v29)

**Asked for:** a dedicated OM tab to manage and track weekly fuel targets and monthly performance,
printable across all months; four weekly KPIs with weights totalling 100; a banded fuel award; and a
very alarming message telling each officer what he is entitled to as of today.

### Four weekly KPIs

| KPI | Measured as |
|---|---|
| **Percentage of base served** | share of his own round served in the week |
| **Unique serving** *(new)* | count of different agents served in the week |
| **Agent visits** | count |
| **Activeness** | count |

Unique serving is new because a percentage alone flatters a small round: a man holding 20 agents who
serves 10 has done 50%, and so has the man holding 300 who serves 150. The count keeps a floor under
it, and the OM weighs the two against each other. Weeks saved before this release score as before —
their unique weight is 0 — until the OM gives it one.

### Fuel is banded now, not proportional

The first version paid the score straight across: 64% of target bought 64% of fuel. The office runs
fuel in three steps, and a number that does not match what the officer is handed at the pump is a
number he learns to ignore:

| Weekly score | Fuel |
|---|---|
| 70% and above | **FULL** |
| 40% to 69% | **HALF** |
| below 40% | **NOTHING** |

### The Fuel & Performance tab

OM only. Weekly targets moved here from the bottom of Monthly Targets — they used to be set panels
away from anything to do with fuel; they now sit next to the result they produce. Below them, monthly
weighted performance for every officer, month by month.

**Print all months** produces one report: every month's weighted score for every officer as a grid,
then every week's fuel award, coloured full / half / none. It is computed by the same functions as the
screens, because a printed sheet that disagrees with the screen is worse than no sheet. The print
window opens inside the click and fills once the data arrives — a window opened after a network call is
no longer the user's own action, and browsers block it as a pop-up.

### The alarm

Above every screen a field officer opens: his score as of today, what it buys him in large type — red
for nothing, amber for half, green only for full — and **how many points stand between him and the next
tank**, because the useful thing to tell a man on a Wednesday is not his score but how far he is from
the next step. It reads the running week and is scored by the same function as the OM's table, so the
officer and the office never see two different numbers for the same man.

### A correction to v1.66.0

v1.66.0 said the office notice *rides on the badge poll everyone already runs, so it reaches a man
mid-shift*. **It did not.** That poll ran exactly once, at sign-in; a notice posted at ten reached a man
who signed in at eight only when he next reloaded the app. The badges, the notice and the fuel alarm are
now re-read on every screen change and every five minutes.

### And one found on the way

The Admin permissions screen lists every tab, but the server's save skips modules it does not know —
so the Activeness tab added in v1.66.0 showed toggles there that looked saved and changed nothing. Tabs
whose visibility is decided by role (Activeness, Fuel & Performance) are left out of that matrix.

---

## v1.68.0 — 2026-09-10 · The round is the portfolio the file assigns

**Reported:** after v1.67.0 went live, bases still looked small.

Joining the months was the wrong layer. v1.67.0 carried every agent to his last owner across all
months — but an agent could only ever *have* an owner through two filters, and neither let most
agents through:

1. **Only a SERVED agent entered a round.** The performance file names an officer beside every agent
   in its *Assigned BDO* column, and the app ignored that column unless the same row said SERVED.
2. **The base file handed out nothing at all.** It is the one file that lists every agent with his
   officer, and it stopped just before assigning anybody:

   > *A DATABASE SEED HANDS OUT NO ROUNDS … Who holds an agent is decided by who serves him, not by
   > whose name a spreadsheet put beside him.*

So there was no history to join. An agent assigned to a man and never served by him was never in any
base row in any month.

That rule had a real reason — it stopped officers opening a month "holding" hundreds of agents they
had never visited. It was paid for with every round shrinking to whatever the officer happened to
serve: the file named hundreds beside him, the app counted a handful, and a man measured on a round he
does not recognise stops trusting the number.

### Now

**The name beside the agent puts him in that officer's round** — from the base file and from the
performance file alike. `base_assign()` keeps the two guards that still matter:

- an agent with **no physical location** is in nobody's round until somebody captures where he is
  (unchanged, as asked);
- an agent another officer has **served** this month stays with the man who served him — a spreadsheet
  does not take a door away from the officer who walked through it.

**This takes effect at the next upload, not at deploy.** Rounds are written when a file is imported,
so September fills in when its base file is uploaded again.

### Adding a recruit, from the Activeness screen

A form now sits at the top of the Activeness tab: account number, name, phone, branch, location. The
agent is created **in the main agent list**, placed in the officer's round and counted in his
activeness, in one step. The five-stage pipeline stays for prospects who do not yet have an account.

The account number is the only thing about an agent that cannot be spelt two ways, so it is the test
for *we already have him* — against every agent in the system **and** every recruit in anybody's
pipeline. A match is refused, naming where the match is.

It is not taken on trust. The activeness credit is an ordinary officer's mark, so the month-wide
reconciliation checks it against the performance file, and an account the file has never heard of
raises a flag for the OM.

Field officers only: the credit goes to whoever adds the agent, and an OM adding one would be crediting
himself for another man's recruit.

---

## v1.67.0 — 2026-09-10 · The round is everything he holds, joined across all months

**Asked:** why is a BDO's base counted only from the previous month, and not from all months joined?

Because `ensure_base_carry()` carried forward **only the agents an officer served last month** — not
last month's base. On its own that made the base a rolling one-month window, rebuilt from scratch on
every 1st:

| | July | August | September |
|---|---|---|---|
| his base | 300 | served 150 of them | **opened on 150** |

The other 150 did not go to anybody else. They simply stopped being counted as his. A man who spent
half a year building a round was measured each month as if he held only what he had happened to
serve in the previous thirty days.

It mattered beyond the number, because the round feeds two things:

- the **weekly serving percentage** that sets fuel — a round that shrank made that percentage easier
  than the work behind it;
- the **base-growth** floor — "where he ended" dropped every month, so a man could "grow" simply by
  recovering agents he already had.

### Now

Every agent carries to his **most recent owner across all months**. The round is every agent the
officer has ever held, joined up. It runs after the served carry with `INSERT IGNORE`, so where
somebody served an agent last month that officer keeps him — **serving still decides who owns a
door.** Two ways out, and only two:

- **another officer serves him** — the live serve path already moves him on the spot;
- **he is marked won't-return** — a man who said "delete me" is not a door anybody should be sent to,
  and carrying him for ever would inflate every round with people who have gone.

It has its own once-a-month lock, separate from the served carry, so it runs for a month whose served
carry already happened. That is how **September gets repaired on the first load after deploy** rather
than waiting for October.

### The floor had to change with it

Base growth measured its floor from last month's base table directly. Once the round is counted by the
new rule, last month's table and this month's round are counted by two different rules — and in the
month this ships, a man whose August table said 150 and whose joined September round said 300 would
have scored **150 agents of growth for recruiting nobody at all**.

The floor now asks exactly the question the join asks — how many agents, as of the end of last month,
were last held by him, with the same won't-return and location rules. Growth is then precisely the
agents he added since, and nothing he already had.

**One thing for the OM to do:** a base-growth floor is stored when targets are saved. Any September
base target saved *before* this deploy holds the old, smaller floor — re-save those targets once and
the floor recomputes.

---

## v1.66.0 — 2026-09-09 · Activeness gets its own screen, and somebody looks at the photo (schema v28)

Four things, and the first three are really one: waking an agent was spread over four screens and so
it lived on none of them.

### 1. The Activeness tab

The sleeping list was under My Agent Base, the wake chip on the agent card, the recruits in their own
pipeline, the sweep on the dashboard. An officer had to remember where each piece was in order to do
one job. **It is one job, so it is one screen**, with three lists:

- **Still asleep** — every sleeping agent, two answers per row and nothing else to learn: *wake him*,
  or *not coming back* **with the reason**. The reason is now compulsory: marking a man gone is a
  deletion in all but name, and a deletion with nothing beside it cannot be reviewed, argued with, or
  learned from. What he actually said is worth more to the office than the tick.
- **Woken this month** — with the receipt flag.
- **Brought in** — recruits, because activeness is *waked plus recruited*; showing them apart was
  showing half a score.

The sweep panel and the OM's sweep controls moved here too. The old sleeping list is gone from My
Agent Base entirely — two homes meant an officer could work one copy and be told off from the other —
and the dead loader behind it was deleted rather than left to rot. The wake chip **stays** on the
agent list, as asked.

### 2. One acc, one agent, anywhere

A recruit already had to be a new account number; that check only looked at the `agents` table. An acc
can also be sitting in **another officer's pipeline**, finished a minute earlier — and the loser of
that race was told nothing and credited for a recruit the office already had. Both are checked now,
and the message names where the clash is, because "already exists" with no owner sends a man to the OM
to ask a question the app could have answered.

### 3. The receipt photo is management's

It used to be the officer's own too. That sounds fair and is not: **a receipt is evidence about him,
and evidence a man can open, check and re-take is evidence he can tune.** He now sees *that* a proof
is attached — a dot on the chip, a pill in the list — and never the photo. Management opens it.

### 4. Somebody rules on it

A photo was demanded, stored, and then believed: the app checked that one existed and never that it
showed anything. The OM now rules **on the same screen as the evidence**, while he is actually looking
at it — a separate review queue is a queue nobody opens. *Receipt is good*, or *reject as false*, and a
rejection takes the credit back by the same route `kpi_unmark` uses, so a rejected claim leaves the
month exactly as a claim never made.

The verdict is kept in its own table, because rejecting a claim **deletes the mark** — and a judgement
that disappears with the thing it judged is no record at all. **The photo is never deleted**: it is
what the ruling rests on.

### The office notice

Naming a man to the whole team is a heavy thing, so it is a **separate, deliberate act** and not a
side effect of a verdict — one false receipt might be a bad photo, and the second might be
carelessness. After a rejection the OM is *asked* whether to post one. It sits at the top of every
dashboard, carries who posted it and when — a warning nobody can trace back to a person is a rumour —
and stays until he takes it down. It rides on the badge poll everyone already runs, so it reaches a
man mid-shift instead of waiting for him to reload.

---

## v1.65.0 — 2026-09-08 · The sleeping-agent sweep (schema v27)

**Asked for:** share every inactive agent out equally between the BDOs, one week at a time, and make
each officer come back with an answer on each agent — awake, never coming back, or blocked. Photos
for the wakes. A panel that makes it easy on his phone. A daily report for the OM, and an Excel
download with the officers' details in it.

The inactive list has always been a list. Everyone could see it, nobody owned any part of it, so it
was worked at the edges — the easy agents, the near ones — while the rest slept on for months. **A
list nobody owns is a list nobody finishes.**

A sweep cuts it into equal shares, puts one officer's name on each, and asks for an answer on every
agent in it. Three answers exist and there is no fourth:

| Answer | What it needs | Why |
|---|---|---|
| **He is awake** | a receipt photo, compulsory | the only outcome that flatters the officer, and the only one the office would otherwise take on trust |
| **Not coming back** | the agent's own words | *"I have closed the shop and moved, delete me"* is a decision the office can act on, and it can only come from the man who stood in front of him |
| **Blocked** | what is in the way, and what would clear it | worth more than the visit that found it — it is a job for the OM |

Words are demanded for the two answers that cost the officer nothing to report honestly; a photo is
demanded for the one that does not. Asking for a photo of an agent who refused to come back would
only teach him to stop asking.

### Equal shares, and an end

Agents are dealt round-robin down a list already sorted by station, so each officer's share is equal
in number **and** comparable in travel — nobody gets handed every agent in one far region.

Each new sweep leaves out the agents an earlier one already **settled**, so every round is shorter
than the last and the programme finishes instead of asking the same questions about the same people
for ever. *Blocked* is deliberately not settled: the obstacle was reported, not cleared, so he comes
back round. Only one sweep runs at a time — two would hand the same agent to two officers.

### On his phone, in the row

The officer's panel appears on his own dashboard and hides itself entirely when he has no share, so
it never reads as a job he has failed to do. Tapping *awake* opens the camera and saves as soon as
the photo is taken — nothing between the photo and it being stored, because that gap is how photos
get lost. The other two open a text box **in the row itself**, not a browser prompt: a prompt is
cramped on a phone, loses what he typed if he taps away, and cannot show him which agent he is
answering for. Any answer can be changed — a report he cannot correct is one he will hesitate to
make honestly the first time.

### What the office sees

Per officer: answered out of given, split by the three outcomes, and how many he did **today** — so
a week of nothing is visible on Tuesday rather than on Friday when it is too late to say anything.
Plus a per-day tally across the sweep.

The Excel download carries every agent, his full answer, the receipt flag and the timestamp, with the
officer's username, name and station beside each row — one sheet for everything and one sheet per
officer, so the OM can hand a man his own page without cutting the file up.

---

## v1.64.0 — 2026-09-04 · The OM can trust one officer with partner work (schema v26)

**Asked for:** let the OM give an individual BDO the right to overturn partner work and serve the
agent himself.

Since v1.56.0 an agent the file credits to the partner has been the OM's to award and nobody else's.
That is right for an officer the OM does not yet know. It is heavy-handed for the man who works a
partner area every week and has to ask permission agent by agent — and an approval nobody has time
to give becomes a phone call, and then becomes nothing at all.

So the default is unchanged and the OM can now lift it **for one named officer**, in *Proof rules for
this BDO*, beside the receipt rules that already live there:

| Setting | Meaning |
|---|---|
| *Ask the OM — he awards them* | the default, unchanged |
| *He may take them himself* | this officer alone may claim partner-served agents |

**Per man, never office-wide.** A blanket switch would be the old free-for-all with extra steps, and
harder to notice. It is a grant, it is revocable, and it is written to the audit trail twice over:
once when the OM gives it, and again every time the officer uses it — so the trust can be checked
rather than assumed.

The PARTNER pill now states the fact and stops there. It used to read *"only the OM can award him to
a BDO"*, which is no longer true for a trusted officer, and the card cannot tell which officer is
reading it. A man who may not take the agent is still told so plainly the moment he taps; a man who
may just takes him.

---

## v1.63.0 — 2026-09-04 · Waking is measured from the base file (schema v25)

**Asked for:** count activeness from the base month file. Inactive in the base and active in the new
performance file is a **wake**; active in the base and inactive now **takes one away**; anything else
stays constant.

That is now the rule, and the old one deserved replacing on its own merits. A wake was decided by
two columns sitting side by side in the **performance** file — its own *activeness* and its own
*previous activeness*. The file being judged was also supplying the standard it was judged against,
and every weekly file re-stated that standard. An agent woken in week 1 could stop counting as woken
at all because week 3's file happened to carry him as active-and-previously-active. Nothing was
wrong with the officer's work; the ruler moved.

The base file is the month's standing photograph, taken before the work started, and it is the only
fair thing to measure a month against.

| Base file | Performance file | Result |
|---|---|---|
| INACTIVE | ACTIVE | **woken** — counts |
| ACTIVE | INACTIVE | **lost** — taken back off |
| same either way | | constant, worth nothing |

Lost agents were already carried by `net_active = waked − lost`; what changed is that both sides are
now judged against the baseline rather than against whatever the newest file happened to say.

### Details that matter

**Only the base file writes the baseline** (`act_base`, stamped with `act_base_month` so a stale one
cannot be mistaken for this month's). A performance file never touches it — if it did, the standard
would move every time the work was measured, which is the fault being fixed.

**The baseline is written from the file's own reading, never from the adjusted one.** The app already
carries a BDO's wake forward so a file cut before the wake cannot push the agent back onto the
wake-up list. Letting that adjustment leak into the baseline would quietly erase the very wake it
exists to protect.

**A month with no base file still works.** It falls back to the performance file's previous-activeness
column — the old behaviour — rather than scoring every officer at zero for a file the OM has not sent
in. The upload screen now says which standard was used, so an OM who uploads performance first is
told at the moment it happens instead of wondering later.

---

## v1.62.0 — 2026-09-04 · The office is set an acceleration target, not a volume one (schema v24)

**Asked for:** remove the Withdraw Volume target and put Transaction Acceleration in its place.

Volume answered *how much was withdrawn*, which is not what the campaign asks. A shilling total
cannot tell you whether anybody finished — one large agent could carry a month in which not a single
agent completed his target. The office is now set the same all-or-nothing count the officers are
set: **how many agents reached 100% of their own withdraw target.**

Swapped everywhere it was a target: the office KPI set, the targets screen and its weight total, the
saved-targets history column, and the dashboard card. The acceleration card's sub-line says *agents*
on purpose — a card reading `4` beside one reading `12,400,000` has to say which it is.

### Two things that would have made this look broken

**The saved dashboard setting.** `dashboard_kpis` is stored, and it still said `withdraw`. A card the
office never ticked is a card the office never sees, so the new target would have been invisible
until somebody went and found the toggle. v24 moves the tick across, and the default now reads
`accel` for anyone who never saved one.

**The office count is computed live**, from the file rows, rather than read from the upload
snapshot. Snapshots written before this release have no acceleration in them, and reading from one
would have shown a confident zero. `DISTINCT` by agent, because a weekly file lands several times a
month and the same agent is in each one.

### What was deliberately not done

`withdraw_target` and `withdraw_w` are **left in the table**, not dropped. Months that were genuinely
scored on volume were scored on volume, and a report run over last quarter should still say so —
dropping the columns would rewrite that history into zeros. They are simply no longer part of the
KPI set. Withdraw volume is also still parsed from the file; it just is not something anyone is
measured against.

---

## v1.61.0 — 2026-09-04 · Transaction acceleration: all or nothing (schema v23)

**Asked for:** a campaign KPI. Each agent is given a withdraw target; *an agent is counted only if he
achieves 100%.* Anything short counts for nothing.

Read straight from the performance file — the agent's own **Withdraw Target** and his **Withdraw
transactions** — and the BDO's score is the number of agents who got there. It joins the monthly
weighted average like any other KPI, with its own target and weight.

The numbers are compared, not the file's *Withdraw Status* label. That column reads `1 - 20%` or
`0%`, which is a band: it cannot tell 34 of 35 from 1 of 35, and under an all-or-nothing rule those
two are only the same because neither finished — not because the band says so. A future 100% band
would work, but the arithmetic is the thing that is actually true.

**All or nothing is the point, and it is deliberate.** An agent on 3 of 35 and an agent on 0 of 30
have both failed the campaign. Scoring them 8% and 0% would pay a little for work the campaign does
not recognise, and would let a round full of near-misses out-score a round where agents genuinely
finished. From your own sheet — 1/67, 6/87, 0/30, 0/30, 0/30, 3/35 — **nobody counts yet.** That is
the correct reading, not a bug.

Stored per agent (`wd_target`, `wd_txn`, `campaign` on `service_history`) rather than as a running
total, so it is **recomputed and never remembered**: a corrected file corrects the score. Counted
`DISTINCT` by agent, because a weekly file lands several times a month and an agent appears in each
one — he is one agent who finished, not four.

Column names go through `kpi_cols_for()` like every other KPI, so a renamed header is a typing job
in the month's set-up and not a release. Default weight is **0**: a weight that appeared by itself
would silently take a slice off every other KPI.

Per-BDO only, like base growth — deliberately kept out of `OFFICE_DEFS`, whose weights the server
validates against its own office KPI list.

---

## v1.60.0 — 2026-09-04 · The app must start without the internet libraries

**Reported:** BDOs on one mobile network could not open the app. Others, on a different SIM, were
fine. What they saw was the splash screen, forever.

That screenshot was the diagnosis. It is the installed PWA's own splash, not a browser error — so
the app was launching and then never finishing. Nothing in the app can do this on purpose: it never
reads the client IP, never rate-limits a login, and locks out by account, not by network.

The cause was two lines of `index.html`:

```html
<script src="https://cdnjs.cloudflare.com/.../xlsx.full.min.js"></script>
<script src="https://cdnjs.cloudflare.com/.../qrcode.min.js"></script>
<script src="app.js"></script>
```

Ordinary blocking scripts, ahead of `app.js`. A blocking script must be fetched and run before the
parser moves on, so on a carrier that could not reach `cdnjs.cloudflare.com` the browser sat waiting
on a connection that never completed. `app.js` never ran. Nothing rendered. **The app made cdnjs's
reachability a condition of showing a man his login screen** — and neither library is touched at
start-up. XLSX is for spreadsheets, QRCode for the 2FA square; both are management jobs.

`app.js` now loads first and alone, and the two libraries follow with `async`.

### The service worker made it permanent

`fetch()` has no timeout. On a dead connection it rejects quickly; on the connection that actually
hurts — packets out, nothing back — it neither resolves nor rejects. The `catch()` that falls back
to the cache therefore never ran, and the app hung with a perfectly good copy of itself sitting on
the phone.

The network now gets **4 seconds** to beat the cache. If it does not, the cache answers and the
officer gets on with his round; the fetch is left running and still refreshes the cache if it lands.
When there is no cached copy the behaviour is unchanged — the network is the only hope, so it is
given as long as it wants.

### And a button that fails out loud

With the library arriving in its own time, a spreadsheet button pressed too early would have thrown
into an empty console. `xlsxReady()` now says so in the words of the person pressing it, and the 29
places that build a workbook check it first.

---

## v1.59.0 — 2026-09-03 · Served is served, whoever the file credits

Following v1.58.0, the second half of the same complaint: a BDO marking an agent the file put down
to the **partner** was flagged for it.

A flag says *the work was not done*. But the file is agreeing that it **was** — the agent was
served. Who earns the credit for serving him is a different question, and it is already settled
somewhere else: since v1.56.0 a BDO cannot take a partner-served agent at all without his OM
awarding him. He was refused the credit and then accused of lying about a visit that really
happened.

So `f_served` no longer requires the file to name an officer:

```sql
-- before: ... AND s.served_status = 'SERVED' AND s.bdo <> 'partners'
-- now:    ... AND s.served_status = 'SERVED'
```

The partner-specific accusation — *"the performance file credits the PARTNER with serving this
agent"* — is now unreachable and has been removed rather than left to rot.

Visits, APK and activeness never carried this restriction; only serving did. All four now read the
same way: **if the file says it happened, it happened.**

This also settles a contradiction on the Flags screen itself. Its `matched` query counted
partner-served rows as matched while the flag rule counted them as flagged, so one claim could
appear as *both* — the two halves of that screen disagreed with each other. They now agree.

What still flags, and should: a claim the file shows nothing for at all, and an agent who is in no
performance file that month.

---

## v1.58.0 — 2026-09-03 · A file that says nothing is not a file that says no

**Reported:** the Flags screen showed 1,735 flags for one month — *"it is not true all these are
flags"*. It was not true. Most of them were manufactured by the app.

`yesno()` has two outcomes and needs three. A column the file does not have, and a cell somebody
left blank, both come back `'NO'` — identical to a real, deliberate refusal:

```php
return in_array($s, array('yes','y','true','1','served'), true) ? 'YES' : 'NO';
```

The month-wide reconciliation then read that manufactured `'NO'` as the office file **contradicting**
the officer, and raised a flag against him for every claim it "disagreed" with. So a performance
file with no *Agent visit* column accused every BDO of inventing every visit he had marked all
month.

The evidence was sitting in the grid the whole time. Per BDO, APK flagged 16, 20, 15, 16 — the
column is there and filled in. Visits flagged 245, 317, 135, 114 — the column is not. A KPI that
flags almost every claim while its neighbours flag almost none is not a dishonest officer; it is an
empty column. One man showed 89 visits matched against 245 flagged, and nothing about him was wrong.

**Silence is not denial.** A KPI the month's file never affirms even once is a KPI that file is not
tracking, and a file that does not track something cannot be used to call a man a liar about it. The
check is per month and self-correcting: the moment a file carries one real `YES`, judgement on that
KPI resumes by itself, with no setting to remember.

Two narrower corrections alongside it:

- a KPI the OM **switched off** for the month no longer flags either — it did not exist that month,
  which is already the rule the chips and the weighted score follow;
- the *agent is in NO performance file this month* flag is deliberately **not** gated on any of
  this. That one is about the agent being absent from the file altogether, which is a fact about
  the file's rows and not about any column in it.

Flags are recomputed from scratch on every performance upload, so the corrected count appears at the
next upload of the affected month. Answers officers have already given are preserved across that
recompute, as they always were.

---

## v1.57.0 — 2026-09-02 · The week, growing the round, and one clock

**Reported:** three things — weekly targets that decide fuel, a base-growth target counted from
where a man ended, and "the time used is not Dar es Salaam".

### The clock, first, because the other two are counted with it

PHP was already on `Africa/Dar_es_Salaam`. **MySQL was never told anything.** It ran in the hosting
server's zone — UTC on most cPanel boxes — and 17 columns `DEFAULT CURRENT_TIMESTAMP` while every
`NOW()` reads the same clock. So one action wrote two different times: `service_history` took the
EAT date from PHP, `agent_month_kpi.at` took the UTC stamp from MySQL, three hours behind.

Work done after 21:00 was filed on the previous day. The 6-hour correction window in `kpi_unmark`
measured against the wrong *now*. The session is now pinned to `+03:00` — an **offset**, not a named
zone, because shared hosting rarely has MySQL's timezone tables loaded, and EAT has no daylight
saving so the offset *is* the zone, permanently. `health` reports both clocks and whether they
agree, so drift can be seen rather than deduced from odd timestamps weeks later.

This had to land before the weekly system: a week is a span of dates, and dates that were three
hours out put Friday evening's work into the wrong week.

### The week (schema v22)

Fuel is issued weekly, so it has to be earned weekly — and every target in the app was month-shaped.
Nothing could say what a man had to do by Friday.

A week is **whatever span of dates the OM gives it**, not a calendar week, because the office does
not always run Monday to Sunday and a rule that pretends otherwise gets worked around rather than
followed. Three KPIs:

- **visits** — a count;
- **serving** — a **percentage of his own round**, not a count. A man holding 40 agents and a man
  holding 300 cannot be asked for the same number, but *a quarter of your round* is the same work
  for both, which is also why one figure can fairly be given to everybody at once;
- **activeness** — a count.

Weights total 100 and the weighted average **is** the fuel percentage for the week that follows —
82% earns 82% of the fuel. The OM sets a week per officer or gives one week to everybody in a click;
each officer sees his own line, and his fuel, on his own dashboard while there is still time in the
week to change it.

### Growing the round

Every other KPI starts each month at nothing. The round does not — he begins with the agents he
ended on. Scoring "reach 350" as `actual / target` would pay a man for 279 agents he already had,
and hand whoever holds the biggest round 80% for doing nothing at all.

So the floor moves to where he ended. **279 → 350 is a target of 71**, the 280th agent is the first
that counts, and the man who ended on 40 and the man who ended on 300 are both scored on what they
actually added. The floor is filled in automatically from where he finished last month; the OM can
overrule it for a man who transferred in mid-month holding somebody else's round.

Setting targets for everyone at once shares the **ceiling** but never the floor — they did not all
end the month in the same place, and a shared floor would score them on rounds they never had.

Base growth is a **person's** KPI, never an office one: the office does not gain agents, officers
do. It joins `TARGET_DEFS` and is deliberately kept out of `OFFICE_DEFS`, because the office screen
validates its weights against the server's own office KPI list and a sixth row there would push that
total past 100 and refuse every save. Its default weight is 0 — a weight that appeared by itself
would silently take a slice off every other KPI the first time the screen was opened.

---

## v1.56.0 — 2026-09-01 · A partner-served agent is the OM's to give, and a score you can see a year of

**Reported:** a BDO could overturn an agent the performance file had put down to the partner.

He could, and the app was built to let him: he tapped SERVE, was made to attach a receipt photo,
kept the credit, and a flag went up so the OM could rule on it **afterwards** — while the credit was
already counting towards his month and the commission settled on it.

That is the wrong way round. The office record says the partner served that agent, and overturning
the office record is a management decision, not a field one. Judging it after the money has started
moving means the OM is always arguing backwards.

**Now:** `kpi_mark` refuses a partner-served agent to anyone who is not management, and `kpi_unmark`
no longer lets a BDO reverse a `partners` **serving** mark to free the agent up first — that
two-step was the actual route, and closing only the front door would have left it open. Visits, APK
and activeness are untouched: none of them moves an agent between rounds or feeds the serving
figure the commission is settled on.

The BDO is not left at a wall. He is told the credit is not his to take and that his OM can award
it to him, and it counts in his month exactly the same.

**The OM's side.** A PARTNER agent now carries an **Award to a BDO** button on the agents list. It
takes the credit off the partner and gives it to the officer the OM names, in one click — behind
which it is still the honest two steps, reverse then re-write.

Three things had to move for that to work at all:

- `kpi_mark` required the `mybase` permission, which the OM **does not have** — he has no base of
  his own. Management now passes that gate on its own authority.
- the compulsory-receipt rule is the **field officer's** rule. Holding the OM to another man's
  compulsory photo would have blocked every award and told him it was "compulsory for you", which
  it is not. Management is exempt; his ruling is the evidence, and the audit trail records it.
- `agent_month_kpi.awarded_by` (**schema v21**) records who authorised the claim. Without it the
  next performance upload would raise the partner flag all over again against a credit the OM had
  just granted, and he would spend the month clearing his own decision.

**Also: a BDO's weighted score, month by month.** The app only ever showed the month it was standing
in, so "is this man getting better or worse" — the question an appraisal actually turns on — was
being argued from memory. `bdo_score_history` reads the same maths (`bdo_score`, so a KPI switched
off in a given month is still not scored in that month) back over every month the office has run.

It appears twice: on the BDO's own dashboard under his score, and on the OM's per-officer page. Both
show the average he has actually achieved, his best and lowest months, and the change from one month
to the next — the direction matters more than any single month.

A month with **no targets set** shows no score rather than 0, and is left out of the average. Nobody
scored zero; the OM simply never set a target, and a zero would punish a man for a month that was
never measured.

**On flags outnumbering serving.** Asked and answered rather than changed, because it is arithmetic,
not a bug. A flag is raised per **KPI**, and there are four; serving is one agent, once. An agent in
no performance file at all flags every KPI claimed on him in one go — and those are exactly the
agents contributing nothing to serving. The two numbers count different things over different
populations, so flags exceeding serving is expected. One real reduction did come out of this
release: an OM-awarded partner claim is no longer re-flagged at every upload.

---

## v1.55.0 — 2026-08-18 · Switching a KPI off now means everywhere

**Reported:** a KPI removed from this month's targets still appeared on the BDO's agent list.
Correct — and the fix in v1.45.0 was only half done.

That release taught the **office dashboard** to skip a KPI the OM had switched off, and stopped
there. Everything closer to the actual work carried on as though nothing had changed:

- the BDO still saw the chip on **every agent in his round**, and could still tap it;
- the **Agents** list drew it too;
- his **weighted score** still counted it — so a KPI nobody was asked to do could sit at 0% and drag
  his average down;
- his **score panel** still drew a bar for it;
- and the **API still accepted the mark**, which is the part hiding a button never fixes.

Switching a KPI off has to mean it did not exist that month — everywhere, not only on the board the
OM happens to be looking at. The month's set-up is written in office terms (*serving, visits, apk,
activeness*) while the ledger and the chips speak per-agent terms (*served, visit, apk, active*), so
the two are mapped in one place, `kpi_marks_active()`, and everything reads from that.

**Enforced on the server first.** `kpi_mark` refuses a KPI the month is not measuring —
*"That KPI is not being measured this month"* — because anyone can post straight to the endpoint;
the chip disappearing is presentation, not protection.

Verified by switching **Agent Visits** off for the month:

| | Before | After |
|---|---|---|
| KPIs in play | served, visit, apk, active | **served, apk, active** |
| Visit chips in My Agent Base | present | **0** |
| Visit chips on the Agents list | present | **0** |
| His score bars | serving, float, visits, apk, activeness | **serving, float, apk, activeness** |
| A visit mark posted directly to the API | accepted | **refused** |
| Other KPIs | — | still accepted |

And fully reversible: switching it back on restored the chips, the bar and the mark in one step.

- Assets `?v=72`, SW `imani-v72`. Schema unchanged.

---

## v1.54.0 — 2026-08-18 · One word for one person

The app called the same man a **BDO** 243 times and an **"officer"** 44 times. The second set was
newer — the officer window and everything built around it — so it was the odd one out. Everything
the user reads now says **BDO**.

**The reason this was flagged rather than done in Phase 10:** those strings are translation keys.
Renaming the English silently breaks the Swahili lookup — the UI keeps working, in English, and
nobody notices. So the check came first: extract every `t('…')` call site, extract every dictionary
entry, and count the keys with no Swahili.

That baseline turned up something larger. **170 of 666 keys already had no Swahili entry** — about a
quarter of the interface falls back to English for a Swahili user, mostly strings added in recent
releases. Not caused by this change, but now measured. This rename took it to **165**: every renamed
key kept its translation, and five that were missing gained one.

Changed together, key and translation in lockstep: the *BDOs* table header and heading, *All BDOs*,
*Every BDO's round…*, *Ordered by … the BDO at the top…*, *No BDOs with a round this month*, *across
every BDO*, *Open the BDO first*, *Proof rules for this BDO*, the spreadsheet's **BDO** column and
sheet name, and three server messages (*belongs to another BDO*, *Which BDO?*, *No such BDO*).

Verified: **zero occurrences of "officer" across all nine screens** in English; the drill-down, the
back button, the rules panel and the Excel export all read BDO; and in Swahili the renamed sentence
resolves properly — *"Imepangwa kwa wanaolipa zaidi ambao hawajafikiwa - BDO wa juu ndiye wa
kuzungumza naye leo"* — rather than falling back.

**Left deliberately:** the internal identifiers — the `officers` field in the `he_report` response
and the `officerRulesPanel` / `officerRulesSave` functions. Renaming an API field is a contract
change with no user-visible benefit, and code identifiers are not the terminology the business
reads.

- Assets `?v=71`, SW `imani-v71`. Schema unchanged.

---

## v1.53.0 — 2026-08-18 · Phase 10: final review — the dashboard promised a structure it did not have

Measured every screen's density rather than judging it by eye. The dashboard carries **10 panels,
15 cards, 6 tables and 423 words** — three to five times any other screen (flags: 3 panels, 67
words; commission: 2 panels, 86 words).

Reading the page top to bottom exposed the real fault, and it was mine: **"SECTION 1" appeared in
the middle of the page.** The month filter, the awaiting-file banner and the live board all sit
above it, so the numbering announced a structure the page did not actually have — a reader met
greeting → filters → live work → *"Section 1"*, which reads like a merge that was never finished.
(It was: I introduced it in v1.40.0.)

Fixed by naming the two answers instead of numbering the page — **"THE OFFICE RESULT — FROM THE
PERFORMANCE FILE"** and **"THE SAME MONTH — FILE PLUS FIELD"**. No functionality moved: the panels
above are page controls and live activity, and they no longer sit under a broken promise.

- Assets `?v=70`, SW `imani-v70`. Schema unchanged.

---

## v1.52.0 — 2026-08-18 · Phase 9: security regression — and one hole the first audit missed

Every original attack re-run against current code, under the **same preconditions** that made them
work — including handing the OM role `Admin: Edit`, the delegation that opened the whole C-1 chain.

| # | Finding | Original risk | Re-tested outcome |
|---|---|---|---|
| C-1a | Self-promote to super admin | 🔴 Full takeover | blocked |
| C-1b | Reset the super admin's password | 🔴 Account takeover | blocked — **and the hash still verifies** |
| C-1c | Grant every BDO the admin module | 🔴 Mass escalation | blocked |
| C-1d | Create a new super admin | 🔴 Escalation | blocked |
| C-1e/f | Delete or demote the super admin | 🔴 Lockout | blocked |
| C-1g | Deactivate own account | 🔵 Self-lockout | blocked |
| H-1 | Setup password still usable | 🟠 Impersonation | gated: agents, round, marking and the officer window all refused; only `change_password` allowed; unblocked immediately after |
| H-1b | Set the setup password back | 🟠 Bypass | blocked for a user **and** for an admin |
| H-2 | Cross-station data | 🟠 Exposure | Arusha officer: **14 Arusha / 0 Manyara**. Manyara officer: **4 Manyara / 0 Arusha** |
| M-1 | Another officer's receipts | 🟡 Disclosure | own proof served, colleague's refused, OM sees both |
| M-2 | No throttle | 🟡 Abuse | 12 allowed / 4 blocked |
| M-3 | Username oracle | 🟡 Enumeration | identical message for a real and an invented user |

**The surface added during this audit was attacked too.** As a plain BDO, all seven new endpoints
refuse: `bdos`, `bdo_detail`, `he_report`, `bdo_rules_save`, `kpi_config_save`, `flags_clear`,
`view_station_set`. The session `must_change` flag is not forgeable from a cookie. CSRF still dies
without the header. **SQL injection through the new KPI column mapping** leaves every table intact,
and **an XSS payload stored as a custom KPI label does not execute** — it comes back raw from the
database and is escaped on render, which is the right way round.

### 🟠 NEW — found by the regression, not by the original audit

**An agent with a blank activeness status could be "waked" with no evidence at all.** The proof gate
tested for `act_current === 'INACTIVE'` exactly. An agent whose activeness cell the performance file
has never carried — status blank, which is common and documented behaviour — fell through it: **no
photo, no note, no location, and the activeness credit was granted.** That credit feeds the
officer's weighted score and the office achievement the commission is settled on, so it was
evidence-free money.

The gate now covers anyone **not already ACTIVE**. Verified across all three states:

| Agent state | Result |
|---|---|
| Blank status, no proof | refused |
| Blank status, typed note only | refused (office rule is photo-only) |
| Blank status, real photo | **accepted** |
| Already ACTIVE, with or without proof | *"already Active this month - nothing to wake"* |

This is what a regression pass is for: the first audit read the code and judged the gate correct;
re-running it against a state the code did not anticipate is what exposed it.

- Assets `?v=69`, SW `imani-v69`. Schema unchanged.

---

## v1.51.0 — 2026-08-18 · Phase 8: performance — a bcrypt on every request

Measured against **realistic volume**, not the test fixtures: 3,000 agents, 36k base rows, 48k
ledger rows, 18k service rows, 12 months, 6 officers.

**Every endpoint was paying 134ms to answer a question that cannot change mid-session.** Splitting
the request path showed where the time went — a static file served in 4ms, `health` (database +
schema check) in 50ms, but `me` in **196ms**. The 146ms gap was not queries: it was the forced
password-change gate added in v1.47.0 calling `password_is_default()` on **every request**, and that
is a bcrypt comparison — deliberately slow by design. **Two thirds of every API call in the app was
one hash comparison.**

The answer is now decided **once at sign-in**, while the hash is already in hand, and carried in the
server-side session. Same protection, no weaker: the session is server-side, so the flag is no more
forgeable than the session itself. Changing the password clears it, and **the setup password can no
longer be set** — not by the user, not by an admin — so it cannot come back behind the flag.

| endpoint | before | after |
|---|---|---|
| `me` | 196 ms | **51 ms** |
| dashboard | 197 ms | **85 ms** |
| agents list (50) | 181 ms | **68 ms** |
| agents search | 187 ms | **75 ms** |
| officer window | 225 ms | **113 ms** |
| officer detail | 184 ms | **77 ms** |
| high-earner team report | 289 ms | **141 ms** |
| flags | 203 ms | **101 ms** |
| a BDO's round | 238 ms | **128 ms** |
| live board | 190 ms | **74 ms** |

**Roughly half the latency, on every screen, for every user.** Query counts are unchanged — this
was never a database problem, which is exactly why it needed measuring rather than guessing.

**The optimisation silently switched the protection off, and the verification caught it.** The new
check read `$_SESSION` *before* `current_user()` — and `current_user()` is what starts the session,
so the flag was always empty and the gate never fired. An account on the setup password sailed
straight through. Re-ordered, re-tested: blocked on the round, the agent list and marking a KPI;
allowed to change its password; unblocked immediately afterwards; other users unaffected.

**Nothing else was over threshold** (>400ms or >40 queries). `combined_performance` is now the
slowest screen at 250ms / 30 queries — the heaviest analytical page in the app, and still fine. The
per-officer N+1 in the officer window measures at 21 queries and 113ms; rewriting it as one
aggregate would add real complexity to save a few milliseconds, so it stays.

- Assets `?v=68`, SW `imani-v68`. Schema unchanged.

---

## v1.50.0 — 2026-08-18 · Phase 7: responsive & accessibility

**The touch-target fix had a hole.** v1.49.0 keyed on `pointer: coarse` — but a tablet, and any
touch laptop, can report a **fine** pointer and still be tapped. Measured at 768px: **ten controls
back under size**. The rule now fires on a coarse pointer **or** a screen ≤860px, so the device no
longer has to declare itself correctly to get thumb-sized controls. **10 → 0** at 768px.

**A header cell now says what it heads.** This app is mostly tables — the round, the officer window,
the flags — and **0 of 38 `<th>` carried a `scope`**. Without it a screen reader reads a cell as a
bare value with no column name, which in a table of numbers is no information at all. Added by the
same observer that links the labels, so it covers panels rendered later too. **38 of 38.**

**The dialog had no name.** It already had `role="dialog"`, `aria-modal`, focus moved into the first
field and Escape closed it — genuinely good. But it announced itself as just *"dialog"*. It now
takes its name from its own heading (*"Change password"*). **And Tab no longer walks out of it** —
focus could previously leave an open dialog for the page behind, where a keyboard user was typing
into a screen he could not see.

**`aria-current="page"` on the active tab** — the active state was a colour only, so a screen reader
had no way to tell which section was open. Now set on both the sidebar and the phone bar.

**A skip link.** Without one, a keyboard user tabs through the entire navigation on every page
change before reaching what he came for. Invisible until focused, then lands top-left.

**Verified at 375px and 768px, across all nine OM screens:** no horizontal scrolling anywhere, zero
undersized controls, all headers scoped, `aria-current` present. Desktop density unchanged.

*Two limits worth stating.* An automation window never matches `:focus`, so the skip link's reveal
was verified structurally (the rule is in the stylesheet) and geometrically (applying the same
declaration puts it at `left: 0`, 156px wide) rather than by tabbing. And genuine screen-reader and
keyboard-order testing needs assistive tech I cannot drive — what is claimed here is what was
measured.

- Assets `?v=67`, SW `imani-v67`. Schema unchanged.

---

## v1.49.0 — 2026-08-18 · Phase 6: thumbs, not cursors

Audited by **measuring** the running app at 375px and 1280px rather than looking at it. Three things
were true and two were not.

**Touch targets — the real finding.** A BDO works this app one-handed, standing in front of an
agent, often in sunlight. Measured on a phone, **twelve controls came in under the 44px WCAG/HIG
minimum** — the compact *mini* and *tiny* buttons were 24px tall, about half a fingertip. Worse, the
**KPI marking chips** — the single most-tapped control in the whole app — were **30px**.

Raised only where the pointer is **coarse**, so a mouse keeps the dense layout that lets an OM read
a whole table at once. Same markup, same classes; the device decides.

| | Before | After |
|---|---|---|
| Undersized controls, OM dashboard (375px) | 12 | **0** |
| Undersized controls, all six BDO screens | 148 | **0** |
| Button heights on desktop (1280px) | 24–32px | **24–32px, unchanged** |

*A trap worth recording:* the first attempt placed the rule near the top of the stylesheet, where
the later `.kchip.todo{min-height:30px}` beat it on equal specificity — the fix measured as working
on the OM's screens and did nothing at all for the BDO's chips. It only counts once it is measured
where it matters.

**Labels a screen reader can also see.** Every field is written as `.field > label + input`, which
looks labelled and reads correctly to a sighted user — but the label was never *tied* to its
control, so a screen reader announced nine of them on the dashboard alone as bare "edit text".
Rather than hand-editing a hundred render sites and every future one, the pairs are now tied
together wherever they appear — views, modals, panels loaded later — by a small observer.
**9 unlinked → 0**, and **11 linked inside a modal** that renders long after load.

**Two things I expected to find and did not.**

- **Contrast passes.** A first pass flagged 27 failing text nodes; every one was a measurement
  artifact — the script was not compositing `rgba` pill backgrounds, so orange-on-orange read as a
  ratio of 1.00. Composited properly: **27 → 3**, and those three are gradient backgrounds that
  `backgroundColor` cannot report (dark text on orange, high contrast). No contrast fix was needed
  and none was made.
- **Keyboard focus is already handled.** A programmatic `.focus()` showed no ring, but that is
  correct browser behaviour — `:focus-visible` is styled and only fires for keyboard users.

**No horizontal scrolling anywhere**, at either size, on any screen: wide tables already scroll
inside their own wrappers.

- Assets `?v=66`, SW `imani-v66`. Schema unchanged.

---

## v1.48.0 — 2026-08-17 · Phase 5: API & database architecture — schema v20

**🟡 M-1 — a receipt now belongs to the officer who took it.** Any signed-in officer could walk
`wake_proof?agent=1,2,3…` and pull **every receipt photo in the company, in any station** — the one
place the app handed out another officer's evidence. Management still sees everything, because
judging a claim is the entire point of the flag panel; an officer now sees only what he took.
Verified: an officer read **her own** proof (`image/jpeg` served) and was refused a colleague's
(*"That proof belongs to another officer"*); the OM read **both**.

**🟡 M-2 — a throttle for everything that is not the login.** The login has had a lockout for a long
time; nothing else had anything, so a signed-in account could call imports, whole-team reports and
exports in a loop and flatten a shared-hosting database for everyone. `rate_limit()` is a fixed
window per user per action — one upsert and one read, no cache server to install, forgets by itself.
Applied to the heavy endpoints: imports 12 / 5 min, team reports and KPI dry-runs 40 / 5 min.
Verified by scripting 18 uploads back to back: **12 allowed, blocked from the 13th**.
It is a brake, not a wall — the limits sit far above anything a person working normally reaches.

**🟡 M-3 — the login no longer says whether a username exists.** A failed sign-in returned
*"Invalid username or password (4 attempts left)"* — but only for an account that **existed**, which
turned the login into a free "is this a real account?" oracle. Both branches now return the same
sentence. Verified: identical message for a real and an invented username. The **brute-force lockout
is untouched** — five wrong attempts still block the account, and the correct password is refused
after that.

**Schema v20 — an index for the app's most common question.** *"What is in this officer's round?"*
runs on almost every screen, but the only key on `base` was `(month, agent_id)` — which answers
*"who holds this agent"*, the opposite question. Measured at realistic scale (50,405 rows, 12 months
× 6 officers):

| | rows examined | time per query |
|---|---|---|
| Before (fell back to the `month` prefix) | 4,200 | 6.20 ms |
| After `idx_base_owner_round (month, bdo)` | **700** | **1.47 ms** |

**4.2× faster, 6× fewer rows read.** (The audit called this a full table scan; it was actually a
month-prefix scan — still every agent in the month, but not the whole table.)

- Schema **v20**. Assets `?v=65`, SW `imani-v65`

---

## v1.47.0 — 2026-08-17 · SECURITY: the setup password, and real station segregation

**🟠 HIGH — fixed: auto-created officer accounts shared one password written into the source.**
A performance file naming an unknown officer created his login *for* him — **active**, with
`password_hash('imani123')`, a constant anyone reading the code could see. That account could mark
KPIs, claim agents and answer flags as him.

- **New accounts are born locked** — `active = 0` and a 24-byte random password nobody holds, not
  even the server operator. The OM activates the officer and sets his credentials from Admin.
  Verified: an upload naming *"Brand New Officer"* created `brandnewofficer` with `active=0`, and
  signing in with the old default was refused.
- **Accounts already carrying the default are not locked out** — that would strand the field team
  mid-month. They may do **exactly one thing**: set a new password. Every other request, by any
  route, is refused with *"Set your own password before using the app."*
  Verified on an account still holding `imani123`: the agent list, his round and marking a KPI were
  all refused; `change_password` was allowed; after setting his own password the app unblocked
  immediately, and the old shared password stopped working.
- The dialog offers **no Cancel** when it is forced — a way out would only produce a dead app.

**🟠 HIGH — fixed: field users had no station segregation at all.**
`station_scope()` returned the single **global** `home_station` for every officer, so the station on
his account was decoration: a Manyara officer read Arusha's agent list — names, phones, physical
locations, high-earner bands — and Arusha read his.

Now a field user is pinned to **his own** station. Uppercased on the way out, because agent stations
are stored uppercase while the account column is typed by hand (*"Arusha"*), and comparing the two
raw matched nothing — the fix would have silently emptied every officer's list.
Verified with two officers on the same data: the Arusha officer saw **14 Arusha agents, 0 Manyara**;
the Manyara officer saw **4 Manyara, 0 Arusha**. An officer with no station set still falls back to
the office default rather than being shown an empty app.

*Note:* agents whose SA STATION cell is blank (15 in the test data) stay visible to everyone. That
is the existing deliberate rule — a missing cell must not hide an agent from the man who has to
serve him — and is unchanged here.

- Assets `?v=64`, SW `imani-v64`. Schema unchanged.

---

## v1.46.0 — 2026-08-17 · SECURITY: the privilege boundary

**🔴 CRITICAL — fixed: one delegated permission was a path to total takeover.**

A permission says *what* you may do. It must never say *who* you may do it to — and until now the
two were the same thing. `admin_user_add` refused to CREATE a super admin unless you already were
one, but `admin_user_update` had no equivalent guard. The super-admin protection blocked demoting
and disabling that account and said nothing about its **password**.

Verified by running the attack, not by reading the code. Precondition: an admin ticks
*Admin: Edit* for the OM role — which the Access Control matrix exists to allow. Signed in as `om`,
three API calls, no UI involved:

| Attack | Before |
|---|---|
| `admin_user_update {id:self, role:"superadmin"}` | **role became `superadmin`, every permission true** |
| `admin_user_update {id:1, password:"…"}` | **logged in as the real super admin** |
| `admin_perms_save {bdo:{admin:{v,e,d}}}` | **every BDO gained admin rights** |

**The rule now lives in one place** (`require_can_manage_user`, `require_can_grant_role`,
`require_not_self_privilege`) and is applied at every door — create, update, delete and the
permission matrix:

- You may not act on an account **above your own level**, and that covers the password.
- You may not **grant a level you do not hold**.
- **Nobody edits their own role or active flag** — not even a super admin, who would otherwise be
  one request away from locking himself out.
- Only a super admin may change **who holds Admin access**. The screen posts the whole matrix on
  every save, so an unchanged Admin cell passes quietly; a cell that actually differs is refused
  **out loud** — silently dropping it would tell the admin his change was saved when it was not.

**Re-verified after the fix, same scenario, same requests:**

| Attack | After |
|---|---|
| Self-promote to super admin | *You cannot change your own role* |
| Reset the super admin's password | *Only a Super Admin can change a Super Admin account* |
| Grant BDO the admin module | *Only a Super Admin can change who holds Admin access* |
| Create a new super admin | *Only a Super Admin can grant the Super Admin role* |
| Delete / demote the super admin | *Only a Super Admin can change a Super Admin account* |
| Deactivate myself | *You cannot deactivate your own account* |

Database state confirms nothing was written: roles unchanged, super-admin password untouched, no
admin rows created. **And a real super admin still has full control** — granting Admin, creating
super admins, resetting passwords and changing roles all still work; only self-demotion is refused.
A normal permission save by a non-super-admin is unaffected.

- Assets `?v=63`, SW `imani-v63`. Schema unchanged.

---

## v1.45.0 — 2026-08-17 · "The month sets up its own KPIs"

**The performance file is not the same file every month** — a column gets renamed, a KPI stops being
measured, a new one arrives — and until now every one of those was a code change. The OM would
upload a perfectly good file and watch a KPI read zero with nothing to tell him why.

**Monthly Targets gained "What this month measures".** For each KPI the OM now controls:

- **Whether it counts this month.** A KPI switched off is not read, not scored and not shown — it
  did not exist that month, rather than sitting on the board reading 0%.
- **Which column it is read from** — a list of names tried in order, so the new header can go first
  and the old one stay behind it: the file that arrives before the rename still reads, and so does
  the one after. The app's own built-in names always remain as a safety net.
- **How to read it** — a number to sum, a YES/NO flag to count, a word to match, a version to
  compare against the minimum, or the SERVED status column.

**And KPIs the OM adds himself.** Name it, point it at a column, say how to read it, give it a
target and a weight, and **it joins the weighted average like any other** — read from the file into
the office snapshot, shown as a dashboard card and an attainment bar. (Custom target and weight are
office-wide, not per station.)

**Test it before you trust a month to it.** *Read it and show me* takes the real Excel file and
reports, per KPI, which column it matched, how many rows carried a value, an example cell and the
figure this file would produce — so a mapping that reads nothing is visible before it becomes a
month's score, not after.

**The set-up carries forward** like the targets do: a new month inherits the last one rather than
starting blank, and is saved against its own month — changing September never rewrites what August
was scored on. A closed month cannot be changed at all.

Verified end to end on a file whose visit column had been renamed to *ODK Visit Done* and which
carried a brand-new *Deposit Volume*: the dry run first reported **Agent Visits: matched 0/3** — the
exact diagnosis — then after remapping, switching APK and Withdraw off and adding the new KPI, the
same upload produced **visits 2**, no APK or Withdraw on the board at all, and **Deposit Volume
875,000 / 1,000,000 = 88%** weighted into the achievement. September then inherited the whole set-up.

**Also fixed:** switching a KPI off exposed dashboard cards that assumed every KPI was always
present — `att[k].actual` threw and blanked the page. Cards are now built only for KPIs actually in
play.

- Assets `?v=62`, SW `imani-v62`

---

## v1.44.0 — 2026-08-17 · "Three lists, three downloads"

**Each of an officer's three lists downloads on its own, from its own panel.** They are three
different jobs — the untouched list is a route to walk, the served list is a month to check, the
whole round is his territory — so each panel heading in the BDOs window now carries its own
**Excel** button:

- **High earners NOT served** → `<bdo>_not_served_<month>.xlsx`
- **High earners served** → `<bdo>_served_<month>.xlsx`
- **His whole round** → `<bdo>_round_<month>.xlsx`

**Laid out, not dumped.** Each sheet opens with a title block — the officer, the month and station,
what the list is for, the generation time — then a count with the band tally
(*LIST A: 2  LIST B: 2  LIST C: 1  LIST D: 1  LIST E: 1  not listed: 3*), then the agents **grouped
under a heading per band, LIST A through E** (and *NOT ON THE HIGH-EARNER LIST* for the whole
round), **alphabetical by name inside each band**, with a running number so a printed page can be
ticked off door by door. Column widths are set and the title rows are merged across the table.

Columns: **# · LIST · Agent name · Account · Phone · Branch · Physical location · SA station**, and
a last column that reads *SERVED* (with the timestamp) on the served and whole-round sheets, or
*Agent status* on the untouched sheet — where what matters is whether he is active, not when he was
served. The officer detail endpoint now carries the agent's **phone**, because these sheets are call
lists.

Verified across a full A–F round: ordering came out *Amina, Zainabu* under LIST A, *Baraka, Yusuf*
under B, and *Orphan, Salma, Tatu* under the unlisted block — alphabetical within every band, bands
in order, running numbers 1–10 unbroken.

- Assets `?v=61`, SW `imani-v61`

---

## v1.43.0 — 2026-08-13 · "No location, not his agent" — schema v19

**An agent nobody has pinned to a place is in nobody's round.** A round is the list of doors an
officer can walk to; an agent with no physical location is a name on a spreadsheet, not a call he
can make. Counting him inflated every round, every coverage percentage and every high-earner total
with agents no one could actually go and serve.

The rule is enforced in three places at once, because there were three ways in:

- **`base_assign()`** refuses an agent whose location is blank, so no file can place him.
- **The month carry** brings forward only served agents whose location is known.
- **The round list itself** no longer counts a bare served credit — a file can credit a serve
  without anybody ever capturing where the man is.

**Schema v19 clears the ones already sitting there** — but only in the **open and future** months.
Closed and awaiting months are left exactly as they were: their numbers have been reported and, in
the awaiting case, are about to settle a commission, so rewriting history under a new rule would
change figures somebody has already been paid against. Every removal is audited.

**Nothing disappears.** An agent dropped this way lands in **NEW — not yet mine**, where any officer
can see him — including the case that would otherwise have made him invisible: served by a file yet
never located, so in no round *and* previously excluded from the unclaimed list. He is listed until
somebody goes out, finds him and pins the place.
Verified end to end: a round of six (three located, three not, one of the three credited SERVED by a
file) → migration left the three located ones → all three dropped agents appeared under *NEW*, none
in both lists → an officer served one with his location and he came straight back into her round.

- Schema **v19**. Assets `?v=60`, SW `imani-v60`

---

## v1.42.0 — 2026-08-13 · "Serving is the only way into a round" — schema v18

**Fix: ticking a visit, an APK or an activeness wake used to claim the agent.** Every live mark
quietly wrote the agent into the ticker's round, so an officer ended up "holding" agents he had
never served — just visited, or upgraded, or woken. **Only serving, with the physical location
captured, puts an agent in a round now.** A visit or an APK tick is work done on somebody else's
agent, not a claim on him.
Verified: one officer ticked a visit, an APK and an activeness wake on three different agents — all
three marks recorded, her round stayed at **zero**. She then served a fourth with his location and
he appeared, alone.

The same rule reaches the uploaded file. A row that merely names an officer beside an agent no
longer hands the agent over — **only `Served Status = SERVED` does**. Verified with a file naming one
officer against four agents, one SERVED: his round grew by exactly one. And a file row claiming an
agent another officer had **served in the field failed to take him** — the field serve is the
strongest claim there is.

**The database seed hands out no rounds at all.** A monthly baseline refreshes the agent record and
stops; who holds an agent is decided by who serves him, not by whose name a spreadsheet put beside
him — otherwise an officer opens the month already holding hundreds of agents he has never been to.
Unclaimed agents stay visible to everyone under **NEW — not yet mine**, and the first man to serve
one takes him. Next month he carries to whoever served him.

**Proof strictness per officer (schema v18).** "Everyone attaches a photo" is a blunt instrument:
one officer has been caught claiming work he did not do and should have to prove every serve;
another has never been questioned and is only slowed down by it. The OM can now set **serving
receipt** and **waking proof** on the man, from his page in the BDOs window. Empty means *follow the
office rule*, which is where every officer starts and where clearing an override returns him — not
frozen at whatever the office setting happened to be that day.
Verified: with the office rule at *optional*, the OM made it compulsory for one officer only — she
was refused a serve without a photo (*"the OM has made it compulsory for you"*) while a colleague on
the office rule served without one. Each officer's serve dialog shows **his own** rule. Clearing the
override put her straight back under the office rule.

**Also fixed:** `base_assign()` was declared `($month, $agentId, $bdo, …)` but called
`($month, $bdo, $agentId, …)` — the swapped arguments meant uploads wrote a row with `agent_id = 0`
instead of assigning anybody. Caught in verification, argument order now follows the table itself,
and the function refuses a non-positive agent id or a blank officer outright.

- Schema **v18**. Assets `?v=59`, SW `imani-v59`

---

## v1.41.0 — 2026-08-13 · "One agent, one owner, one row" — schema v17

**Fix: the same agent could sit in a round twice.** The base was keyed on
`(month, bdo, agent_id, KIND)` — and because the *kind* was part of the key, one agent could occupy
the very same officer's round twice: once as **priority** (carried from last month) and once as
**uploaded** (a file listed him again). Everything built on the base then counted him twice — round
size, coverage percent, high-earner totals, and the untouched list the OM works from. That is the
duplicate account number in the screenshot.

Worse, nothing stopped the same agent appearing in **two officers' rounds at once**, so two men
could both be sent to the same door.

The key is now `(month, agent_id)`: **one owner per agent per month.** Existing rows are collapsed
before the key is applied, keeping the row that best represents the truth — in order of authority:
the officer who actually **served** him (the work is done and the credit is already his), then a
real officer over the `partners`/`unassigned` placeholders, then a carried **priority** row over one
a file added, then the oldest. Every collapse is written to the audit log.
Verified by reproducing all three duplicate shapes on the old key and running the migration: agent
held twice by one officer → collapsed to the carried row; agent held by two officers → collapsed to
one; agent held by a placeholder *and* by the officer who served him → **the officer who served him
won**. Duplicates remaining: 0.

**Serving takes ownership, immediately.** The officer who went to the door, served the agent and
captured his physical location has earned him. The agent moves into **his** round the moment the
mark lands and leaves whoever held him before — no waiting for month end — and the credit already
follows the same rule. Only *serving* transfers; a visit or an APK tick is work on somebody else's
agent, not a claim on him. An uploaded file may **never** take an agent off the officer who served
him; a placeholder holder, or one who has not served, yields to the file.
Verified: john served an agent mary was holding → *"agent 13 moved from mary to john — john served
him"* in the audit, credit to john, location captured, mary's round down one. Rolled forward to the
next month: the agent lands in **john's** round, not mary's.

**High earners as a document the OM can hand over.** Four new downloads on the BDOs window — **Excel
or Word, for one officer or for the whole team**:

- **Excel** — a Summary sheet (who is sitting on the most untouched money) plus one sheet per
  officer, untouched rows first, then served.
- **Word** — a formatted A4 landscape document: title, month, station, generation time, then a
  section per officer with his counts, his **still untouched** table (the money left in his round)
  and his served table. Produced entirely in the browser, so it prints the way it looks.

- Schema **v17**. Assets `?v=58`, SW `imani-v58`

---

## v1.40.0 — 2026-08-13 · "One dashboard, two sections"

**Real Performance is now section two of the Dashboard — two labelled sections, never one number.**
The OM was opening two tabs to hold one thought, so both now live on one page under the same month
and the same station picker:

- **SECTION 1 — FROM THE PERFORMANCE FILE.** *"The office result exactly as the uploaded file
  reports it. This is the number the commission is settled on."*
- **SECTION 2 — THE FILE PLUS THE FIELD.** The same month counted the other way: the file's credits
  plus the field work it does not yet contain, with the no-double-count rule stated on the panel.

They are deliberately **not** blended. Section one is the auditable office result the commission is
settled on; section two adds what the team has done since the file landed. Which number came from
where is the entire reason for having both, so each gets its own heading and a rule above it.
Verified on one screen with a real upload: Section 1 read **Serving 2 / 1,700**, Section 2 read
**2 from file + 5 from field = 7 combined** — the same month, correctly disagreeing.

The Real Performance tab, its duplicate month and station pickers and its separate load button are
gone; the dashboard's controls drive both sections, and the Excel download stays with section two.

**OM: 10 tabs → 9.** Also fixed a note that collapsed to one word per line on a phone (a `flex:1`
label sharing a row with a button — the same shape as the gap-note fixed in v1.37.0).

- Assets `?v=57`, SW `imani-v57`

---

## v1.39.0 — 2026-08-13 · "Reports & Ranks folds into BDOs; sending joins reading"

**Reports & Ranks is gone — it was the officer window seen from the other side.** The leaderboard,
who sent his daily report, whose route needs approving, who is short of float: all of it is about
these officers, so all of it now sits under the list of them. The **BDOs** tab carries six panels in
reading order — *Officers · Download BDO Report · Top performing · Daily reports · Daily route plans
· Float shortages* — and nothing was dropped on the way.

**The team leader keeps every approval he had.** The officer window absorbed a screen he depended
on, and approving route plans and float shortages is his job — but he is not a *manager* by this
app's definition (he cannot overturn a colleague's work), so a plain `require_manager` would have
locked him out of his own workflow. A new `require_officer_view` gate: management, **or** anyone
with `reports` view who is not a field user. Verified as `leader1` — the BDOs tab appears, and
**Approve route · Assign route · Approve shortage** all still work. Verified as a BDO — *"Management
access only"* on both endpoints, because a BDO has no business browsing his colleagues' rounds.

**Sending a message joined reading them.** Management composed announcements on Reports and read the
replies in Messages: two screens for one conversation. *Messages to members* — recipient picker,
the sent list, edit and delete — now sits at the top of the **Messages** tab. Verified end to end by
sending one and watching it appear in the sent list.

**OM: 11 tabs → 10. Team leader: 7 → 6.** Both roles walked end to end, every screen renders, every
request 200.

- Assets `?v=56`, SW `imani-v56`

---

## v1.38.0 — 2026-08-13 · "The officer window, and four fewer places to look"

**Fix: the month took the targets with it.** The base carried into the new month, activeness
carried, the round carried — **the targets did not**. So on the 1st the office and every officer
woke up with no target at all, and a weighted average has no denominator without one: the team went
out and served, every tap was recorded, and the score stayed blank because there was nothing to
weigh it against. It read exactly like the app had stopped counting the work.
Verified on the live database: August had **0 office targets and 0 officer targets** while July had
them; `office_attainment` returned `achievement = NULL, targetsFrom = none`. Last month's targets
are now carried forward on the roll — from the most recent month that *has* them, so a gap month
cannot break the chain, and **only when the new month has none of its own**, so it can never
overwrite what somebody has already typed. After the carry: `targetsFrom = office`, and four served
agents moved that officer's weighted score from 0% to 28%.
And when there genuinely are no targets, the dashboard now **says so** — *"The team's work IS being
recorded… but a weighted average needs a target to measure against"* — with a button to set them,
instead of a silently blank screen.

**The OM and MD no longer carry My Agent Base or Daily Report.** They manage the round; they do not
walk it. Hidden **by role**, the same rule the server uses for office powers — verified by ticking
`mybase` for the OM role in Access Control and confirming the tab still does not appear.

**Officer reporting left the target-setting screen.** *Download BDO Report (Excel)* moved to the
**BDOs** window, and the *BDO Performance* table — a **fourth** copy of the same ranking — is gone;
the only thing it showed that the officer list does not, his per-KPI breakdown, now opens with the
officer himself. **Monthly Targets is now only about setting targets.**


**The OM can now open any officer.** A new **BDOs** tab: one row per officer showing the round he
was given, how much of it he has covered, his weighted score and his standing flags — and, because
that is where the money is, **how many of the high earners in his round he has served and how many
he has not reached**. The untouched ones are broken down by list (*A:1 · B:1 · C:1 · D:1*), and the
table is **ordered by untouched earners**, so the officer the OM needs to speak to today sits at
the top. An officer with an empty round still appears as a row reading zero rather than vanishing.

Tap a name and his high earners open **untouched first** — the list he has to act on — with branch,
location and status, biggest list first; then the ones he has served with the time and who served
them; then his flags; then his whole round. Downloads as a workbook.

**Four fewer places to look.** The app had grown three separate rankings of the same people and two
tabs that led nowhere new:

- **Field Activity is gone.** Recruiting an agent and waking a sleeping one were never a different
  job from working your round — they now sit under **My Agent Base**, where the BDO is already
  standing, as *"Grow my round"*.
- **Team is gone.** Its two unique panels — *High earners I served* and the whole-team live board —
  moved onto his **Dashboard**, which already carried his score and his standing. His weighted
  score was being rendered on both screens; now it exists once.
- **The duplicated leaderboard** (written out separately in Team and in Reports, which is exactly
  how the two drifted apart) is now a single `weightedBoard()` renderer called from both places.
- **The raw-count "BDO Ranking"** table in Reports is removed — the weighted board answers the same
  question, and the per-officer detail it half-showed is what the BDOs window is for.

**BDO: 8 tabs → 6.** *Home · My Base · Report · Agents · Flags · Messages.*

**Fix: the sleeping-agent list has been coming back empty.** `inactive_agents` prepared a statement
with no placeholder and then passed one, so PDO threw *invalid parameter number* on every single
call; the router turned that into a generic database error and the panel swallowed it silently.
Nobody could see it was broken — the list just looked like there were no sleeping agents. Verified
after the fix: **5 sleeping agents with working Wake buttons** where the panel had been blank.

- Assets `?v=55`, SW `imani-v55`

---

## v1.37.0 — 2026-08-12 · "What the flags cost, and what the base is worth"

The rest of the ten-item batch. Schema unchanged (v16 already carried the columns).

**Commission is settled per SA station (item 7).** Two stations do not earn the same weighted
average, so they cannot share one release percentage. The commission file now carries **SA STATION**
per row; the Commission panel gained a station switcher, and each station keeps its own served
rows, its own 30/70 pools, its own achievement and its own saved settlement.
Verified end to end: Arusha 6 served → 60,000,000 at 95% (release 100%); Manyara 4 served →
11,600,000 at 62% (release 40%) — **both stored side by side**, where before the second calculation
overwrote the first. Uploading Manyara's file no longer wipes Arusha's rows: only the stations
present in the file being imported are replaced. A legacy file with **no** SA STATION column lands
on the station the OM is viewing rather than on a blank station that no settlement could ever see.

**One button forgives the month (item 2).** The OM clears every flag — or one officer's flags —
from the Flags panel. **The agents keep exactly the status the BDO gave them**; only the accusation
goes. Forgiven is not forgotten: each cleared flag is copied to `flags_cleared` with who cleared it
and when, and if the next performance file still disagrees the flag comes back wearing
**"forgiven 1×"**. It can be cleared again, and the count keeps climbing — so an officer whose flags
are wiped every single month is visible instead of invisible.
Verified: 5 flags → cleared (all 5 recorded against `om`, all 5 BDO marks intact) → same file
re-uploaded → the same 5 returned marked *forgiven 1×*, alongside a brand-new one showing 0.

**His score, twice, on his own dashboard (item 6).** *As I claimed* beside *If every flag stands*,
with the gap between them stated in red — **-18%** on the verified case (50% → 32% under 5 flags) —
and a button straight to his flags. A clean month says so: both numbers match and nothing is being
questioned.

**Where he stands, and how far he is from the biggest base (item 10).** Base size with his rank
among his peers, coverage percent with its own rank, and the distance to the largest base in the
office: *"The biggest base holds 12 agents — you are 6 short of it."* The officer holding the
biggest base is told to keep it covered and keep it growing.

**A receipt photo can come from the gallery.** `capture="environment"` does not mean *prefer the
camera* on a phone — it means **camera only**, and the gallery is never offered. So a receipt
photographed at the counter an hour earlier, or one a colleague sent on WhatsApp, could not be
attached at all. Both photo dialogs (serving receipt and wake-up proof) now offer **Take photo** and
**Choose from gallery** side by side, camera first. Verified: a gallery pick previews, downscales,
uploads and is stored against the mark exactly like a fresh photo.

- Assets `?v=54`, SW `imani-v54`

---

## v1.36.0 — 2026-08-11 · "Database Upload, and the file that judges nobody" — schema v16

**One door for every office file, and only one of them scores anybody.** "Weekly Upload" is now
**Database Upload**, with the kind of file chosen up front: *Weekly performance · Monthly database
(fixed) · Physical locations · Commission file · High-earner list*. The performance chip is marked
**scores** in red and its panel says *"This file scores and flags"*; every other kind says *"Updates
the database only — never scores, never flags"*. Five half-remembered rules became one visible one.

**The monthly baseline (item 1).** Every agent with his standing status — nobody served, no visits,
no float, activeness as it is (active, inactive, or no status at all), APK version where the file
carries it. It refreshes the agent database and the activeness/APK baseline and touches nothing
else.
**Verified on exactly the case you described**: John had already served and visited 3 carried agents
this week, *then* the baseline landed — **0 flags raised**, his 3 credits intact, office totals
untouched (`fromUpload` still false), and activeness set correctly per agent (a blank activeness
column leaves the agent as he was rather than wiping him).

**New agents get somewhere to be claimed (item 9).** The baseline reports how many agents it had
never seen, and My Agent Base gained a **NEW — not yet mine** toggle beside **My round**, listing
every agent in the database that no BDO owns this month. He serves one and the agent joins his
round. No new tab, so the phone bar stays at five.

**The region choice is now a decision, not a page setting (item 4).** The OM picks a station once
and it is stored: the agent list, flags, live board, targets, exports and Real Performance all obey
it. Verified — with ARUSHA chosen the agent list showed only the Arusha agent; switching to MANYARA
showed only the Manyara one. Previously the picker moved the dashboard alone while the agent list
still showed regions the office had stopped working. Region is also read from **SA STATION only** —
a stray "Region"/"Mkoa" column used to override it whenever SA STATION was blank.

**The dialog that would not close (item 3).** Saves that rebuilt the page but forgot to shut their
own box left it hanging over the fresh screen. Rebuilding the view now closes any open dialog — one
rule, whole class of bug, rather than chasing each save. The upload result also gained a **Clear
result** button and is replaced by a live "Importing N rows…" the moment a new import starts.

**Clock renamed to Dar es Salaam (item 5)** — `Africa/Dar_es_Salaam`. It is the same clock as the
previous `Africa/Nairobi` (East Africa Time, UTC+3, no daylight saving), so **no displayed time
moves**; it simply now reads as the country the business is in.

Schema v16 also lays the groundwork for the rest of the batch: `uploads.kind`, station columns on
`commission_rows`/`commission_calc` (re-keyed to month + station), `agents.apk_version`, and a
`flags_cleared` table.

- Assets `?v=53`, SW `imani-v53`

---

## v1.35.0 — 2026-08-05 · "Bottom navigation for phones"

A BDO works this app one-handed, standing in front of an agent. On a phone the sidebar collapsed
into a **top** bar, which put every tab at the far end of his thumb. The tab list now sits along the
bottom, where the thumb already rests.

- **Four tabs plus More**, chosen from what his role can actually see — a BDO gets
  *Home · My Base · Report · Agents*, an OM gets *Home · Agents · Upload · Targets*. Everything else
  lives behind **More**, which opens a sheet of the remaining sections.
- **Nothing waits unseen.** The unread-message and pending-flag counts ride the icons as dots, and
  any badge belonging to a section hidden behind More **rolls up onto the More button** in red.
  Verified: 1 flag + 1 unread → **More [2]**.
- **The bar always shows where you are.** Open a section from More and it swaps into the last slot
  with the active state, rather than leaving the bar looking as if you were somewhere else.
- **Short labels for the bar only.** "My Agent Base" truncated to "My Agent B..." at 375px, so the
  bar carries its own wording — same destination, fewer letters. Verified: no label truncates for
  either role.
- The top bar keeps the brand and the account buttons, so nothing is duplicated; `.main` gains
  bottom padding and modals clear the bar, both respecting `safe-area-inset-bottom` for the iPhone
  home indicator.

**Desktop is untouched** — verified at 1440×900: bar hidden, all 8 sidebar tabs and their badges
present, padding unchanged.

- Assets `?v=52`, SW `imani-v52`

---

## v1.34.0 — 2026-08-03 · "Idle alert for the BDO, base coverage for the OM"

**A red alert when a BDO goes a day without recording anything.** It is the first thing on his
dashboard — before his cards, before his feed — naming exactly how long it has been and offering
one tap through to his round:

> **NO KPI RECORDED IN OVER 24 HOURS** — Your last KPI was 2026-07-31 06:47, that is **75 hours ago**.
> Your OM sees this too. Serve an agent, tick a visit or wake a dormant one today.

Counted in **his own working days**, not raw clock hours, so a rest day never accuses him. Today
counts as missed only **from midday**, so a man who worked late on Saturday is not confronted at 8am
on Monday before he has had a chance to start.

Verified across every clock position: worked 2h ago → quiet · 33h idle at 08:00 → quiet (morning
grace) · Saturday 17:00 → Monday 08:00 → quiet (rest day) · the same at 14:00 → **ALERT** · 3 days
idle → **ALERT** · 53h since the last tap but working today → quiet.

**Base coverage for the OM.** "He served 40 agents" means nothing on its own — 40 of 45 is a month
nearly finished, 40 of 400 is barely started. Real Performance gained a panel pairing the round each
BDO was given with how much of it he has actually served:

| BDO | His round | Served | Still to serve | Covered |
|---|---|---|---|---|
| John | 10 | 8 | 2 | 80% |
| Peter | 5 | 0 | 5 | 0% |

Green at 80%+, gold from 50%, red below — so the officer running out of work and the one falling
behind are both obvious at a glance. It follows the month/station scope of the window and is added
to the Excel export as its own **Base coverage** sheet.

- Assets `?v=51`, SW `imani-v51`

---

## v1.33.1 — 2026-08-03 · "Show where the work is filed, and why a photo will not open"

**A panel that answers "he served agents but the app says zero" with evidence.** Settings & Data now
carries **Where each BDO's work is filed**: serving credits per BDO per month with the open month in
bold, so it is immediately visible whether an officer's taps are sitting in the previous column or
whether he genuinely has none. When rows are misfiled it also lists them — *filed under 2026-07,
actually done in 2026-08, 3 rows* — and a **Re-file work by its own timestamp** button re-runs the
repair on demand. The last run is shown with its exact result.

Verified: 3 August taps filed under July were caught and moved (`3 KPI marks`), the count dropped to
**0 remaining**, and the same BDO's 11 genuine July credits correctly stayed in July.

**The proof viewer stopped lying.** A failed photo was hidden by `onerror`, leaving a blank black
box identical to a slow load — no way to tell a missing file from a broken one. It now shows a
loading state, then either the photo or **the server's own reason**, plus an *Open the photo in a new
tab* link. A mark whose file is gone reads *"No proof photo for this agent — the mark is still valid,
only the picture is missing"* instead of silence. The month is also passed explicitly, so a photo
attached to a mark in another month still resolves.

Verified both paths: a mark pointing at a deleted file shows the explanation, and a real photo
renders (100×100 loaded).

- Assets `?v=50`, SW `imani-v50`

---

## v1.33.0 — 2026-08-02 · "Recover the work filed under the wrong month + the team's day"

### The work was never lost — it was filed under the old month

BDOs reported serving agents this month and finding the work gone. **Nothing was deleted.** Before
the month began rolling itself over (v1.29), the app sat on whatever month was last opened by hand,
and `kpi_mark` files against `open_month()`. So every tap made on the 1st and 2nd of August was
stamped **2026-07**. His live feed still showed it — that reads by DATE — but his served count, his
base and the agent list are all month-filtered, so to him the day's work had vanished.

Reproduced exactly before fixing: 4 agents served with August timestamps but filed under July read
as **0 served, 0 in base, 0 KPIs on every agent**.

The `at` timestamp records when the tap actually happened, so it — not the month column — is the
truth, and rows are re-filed into the month their own timestamp names. A tap can only ever be filed
against the open month, so a mismatch is by definition a misfile, never a deliberate back-date. The
same correction is applied to the serve rows and typed daily reports, and every recovered agent is
put back into his BDO base. Collisions are **skipped, not forced**: if the agent already holds that
KPI in the correct month the existing credit stands.

**Verified: 0 → 4 served, 4 back in his base, both KPIs credited to him on all four agents.** The
repair runs once per month, automatically, on the next request after deploying.

### The team's day, next to his own

His live dashboard now shows what the whole team has done today beside his own tally — a number
climbing next to yours does more than any reminder:

> **TEAM TODAY** — 8 KPIs done by the team *(you 2 · 3 BDOs out today)* — Served 1 · Visit 1 · APK 4
> · Activeness 2 — **#2 of 3 · Mary (BDO) 5**

Top of the board swaps the rank pill for **"You are leading today 🔥"**. Counts only — no money, and
no other BDO's agent names. Both states verified, and the dashboard still fits one screen.

- Assets `?v=49`, SW `imani-v49`

---

## v1.32.0 — 2026-08-02 · "A BDO's dashboard is his day, and nothing else"

**A permission tick was handing a BDO the whole office board.** `viewDashboard` chose the personal
dashboard only when a user *lacked* `dashboard: View`. Tick that box for the BDO role in Access
Control and he received the full OM screen: **Total Agents 2,881, office-wide Withdraw Volume, the
whole team's live feed and its Download button, and the SA-station picker.**

A field user now gets his own dashboard **by role**, never by which boxes happen to be ticked —
the same rule that already protects `is_manager()` and `is_field_user()`. Verified with
`dashboard: View` deliberately switched ON for the BDO role: no Total Agents card, no Withdraw
Volume, no "office-wide" text, **0** download buttons and **0** station pickers.

**And his dashboard is now only his day.** It carries his four KPI cards and "My day so far" —
today's Served / Visits / APK / Activeness plus his timestamped feed. Nothing else. The
month-long panels moved one tap away to **Team**, which is his "where do I stand" page and now
reads *"Your month so far, and where you stand against the rest"*: his weighted **My Performance**,
the **High earners I served** day/week/month table, the read-only team board and the ranking.

Verified: the BDO dashboard renders exactly one panel ("My day so far") with 8 cards — his four
month counters and his four today counters — and **fits one screen with no scrolling** at 1826×810.
The OM's dashboard is untouched: office cards, withdraw volume, station picker and download all
still present.

- Assets `?v=48`, SW `imani-v48`

---

## v1.31.0 — 2026-08-02 · "A BDO's round follows him into the new month"

**Counters reset on the 1st; a BDO's agents do not.** He was opening the new month looking at an
empty My Agent Base with nothing to work from, having to rediscover his own round on the Agents tab.
The men he served last month are now seeded into the new month as his **priority round** — listed on
day one, all at **zero KPIs**.

Two things were wrong and both are fixed: nothing was carried at rollover, and the base list ignored
the `base` table entirely (it only ever showed agents served *this* month, so even a carry would not
have appeared). My Agent Base is now his whole round — carried agents, anyone he serves now, and
anyone an upload or a recruitment put under him — with a `N carried from last month` badge.

The carry is **deliberately separate from the rollover and has its own marker**, so a month that
already opened under an older build still gets its agents the next time anyone opens the app,
instead of staying empty until the month ends.
**Verified**: 5 agents served in July → August opens with all 5 present, `level=priority`, **0 KPIs
each**, counts reading `priority 5 / total 5 / served 0`.

**Every practical search switch on My Agent Base.** Search now has a **Search in** selector (all
fields, or just agent / acc / phone / branch / location) beside the existing KPI filter, plus
**Served** (not served yet · already served), **Location** (missing · captured), **Branch** (only
the branches actually in his round), and **Sort by** (high-earner list · agent · branch · most still
to do). Clear resets all of them. Each was exercised: location-missing, branch, sort-by-name,
already-served and not-served-yet all returned the right rows.

**The work now fits on one screen.** The layout was tuned for a spacious desktop and pushed the
actual agent table below the fold behind a wall of stat cards. Chrome is tightened throughout —
cards (168px → 85px tall, more per row), panel padding, table rows, and the filter bank — **without
shrinking anything below comfortable reading size**: body copy stays 12.5–13px and no contrast ratio
changed. Only empty space was removed.
**Verified at both 1280×720 and 1826×810: no vertical scrolling and no horizontal overflow** on My
Agent Base, with the table fully visible.

- Assets `?v=47`, SW `imani-v47`

---

## v1.30.1 — 2026-08-01 · "Activeness stops depending on a date stamp"

Two reports — active agents all reading as "wake up", and the Active/Inactive search filter
returning nothing — turned out to be **one root cause**: every read of activeness was gated on
`act_month = the current month`. The moment the month turned, that stamp named the old month, so the
status resolved to blank (→ "Inactive, wake up" for the entire base) and the filter matched no rows
at all.

v1.30.0's carry-forward did not rescue it, because that ran **only at the moment of rollover** and
production had already rolled under v1.29 — the one-shot marker was set, so the carry never
executed and never would.

The fix removes the dependency instead of patching around it: **`act_current` IS the latest known
state**, so it is read directly, with no date gate, everywhere status is displayed, filtered or
listed. This is self-healing — it gives the right answer whether or not any rollover ran, and
whichever version performed it. `act_month` is now only ever *written* (recording when a status was
last set) and read for one genuinely month-scoped figure: how many agents fell asleep *this* month.

Corrected in six places: the Inactive-agents panel, the Active/Inactive search filter, the status on
both agent lists, the "already awake, cannot wake again" guard, and reversing a wake (which silently
did nothing once the month had turned).

**Verified against production's exact state** — month already open, rollover marker already set,
every agent still stamped with the old month:
- active-by-file and active-by-BDO both read **ACTIVE**; never-woken and fell-asleep both read
  **INACTIVE** and appear on the wake list;
- the **Active filter** returned exactly the two active agents and the **Inactive filter** exactly
  the two inactive — both previously returned nothing;
- a BDO waking an agent still flips him to ACTIVE, and a file still moves an agent **either way**
  (one active agent turned INACTIVE and one inactive agent turned ACTIVE by the same upload).

- Assets `?v=46`, SW `imani-v46`

---

## v1.30.0 — 2026-08-01 · "Activeness carries across the month, KPI counters do not"

v1.29 reset everything on the 1st — including the thing that should not reset. KPI counters are
counters and start at zero; an agent's activeness is a **state**, and someone woken in the month
that just ended is an active agent on the 1st. Because the activeness stamp still pointed at the old
month, every agent read blank and **the entire base turned up as needing a wake**.

- **The status the agent ended on carries into the new month.** Woken by a BDO's tap, or reported
  active by the office file — either way he starts the month ACTIVE and off the wake-up list. Only
  the agents who finished the month still dormant appear as wake-up candidates.
- **Current *and* previous readings both carry**, so the Inactive panel's ordering and the
  waked-minus-slept deviation compare against the right baseline. An agent who fell asleep in July is
  not counted as sleeping again in August.
- **The first performance file of the new month takes over completely** and becomes the base for the
  rest of it — its current/previous activeness columns overwrite the carried state, whichever way
  they point.
- **The chip says which of the two it is.** "Active — carried from last month; no file has covered
  him yet this month" (with a small `CARRIED` tag) versus "Active — confirmed by this month's
  performance file". Those are different facts and the OM should not have to guess.

**Verified across all four end-of-month states.** After the roll: agent woken by a BDO → ACTIVE, no
wake needed; woken by the file → ACTIVE; never woken → needs waking; fell asleep mid-month → needs
waking. The wake-up list contained exactly the latter two, and the month's `slept` count was **0**.
Then the first August file was uploaded deliberately contradicting the carried state — the
BDO-woken agent flipped to INACTIVE and the never-woken one to ACTIVE, every agent switching to
`from file`, proving the file becomes the new base.

- Assets `?v=45`, SW `imani-v45`

---

## v1.29.0 — 2026-08-01 · "The month turns itself over"

**The new month opens by itself.** Everything is already keyed by month — the KPI ledger, the bases,
the history, the flags — so a fresh month reads zero for free. What was missing was anybody *opening*
it, so the app sat on the old month until the OM remembered to press a button. On the first request
of a new calendar month (EAT) the app now rolls itself: every agent reads **0 on every KPI**, every
**BDO base is empty**, and the team starts clean.

The ended month goes to **AWAITING, not CLOSED** — its final performance file has not arrived, and
the OM still has to upload it to settle the achievement and commission. AWAITING months stay fully
uploadable, and the dashboard now carries a banner naming every month still owing its final file
with a jump straight to Weekly Upload.

There is no cron on shared hosting, so the roll runs lazily on the first request. A one-shot marker
row claims the work so two simultaneous requests cannot both perform it.
**Verified**: app parked on 2026-06 with a calendar of 2026-08 → one request produced
`2026-06 AWAITING · 2026-08 OPEN`; all six test agents read **0 KPIs** with blank activeness; My
Agent Base **0** on every count; and six further requests produced **no duplicate** work.

**Every BDO is told what to chase on day one.** As the month opens, each BDO is messaged the high
earners he served last month on **lists A–D** so he re-serves them inside the first week:
*"NEW MONTH 2026-08. Last month you served 4 high earners on lists A-D. Serve them again in the FIRST
WEEK so they are not lost: LIST A: 1 (…) | LIST B: 1 (…) …"*. Lists E and F are deliberately left
out, and the message lands with the unread badge from v1.24. Verified E and F were excluded.

**Targets for every BDO in one entry.** Typing the same five figures officer by officer was the
slowest job of the month. The BDO Targets panel gained **"Apply these to ALL BDOs"** (confirms first,
since it overwrites) and **"Only fill BDOs with no targets yet"**, which leaves anything already
tailored by hand alone. Individual officers are still adjusted in their own card afterwards.
Verified: one call set all 3 BDOs; after hand-tailoring John to 99, the *only-missing* run reported
`set 0, kept 3` and John's 99 survived.

**A first-request ordering bug, found in testing:** rolling lazily inside `open_month()` was not
enough — a handler that reads month data *before* calling it (the months list did exactly that)
answered from the old month on the very first request of a new one. The roll now runs at the top of
the API router, so every handler in the request sees the same already-rolled state.

**And the `t` shadowing trap, disarmed for good.** Adding translated strings to the BDO Targets panel
blanked the tab with *"t is not a function"* — the panel declared `var t` for its target row,
shadowing the global translator. This is the third time this trap has fired in this codebase, so
rather than fix only the one site, all remaining shadows were renamed (`toast`, `defaultTab`, the
attainment filter, the per-KPI mini-pills). A sweep now reports **0 shadowing sites** in `app.js`.

- Assets `?v=44`, SW `imani-v44`

---

## v1.28.0 — 2026-07-31 · "One rule for a partner-served agent a BDO also claims"

An agent the file credits to the **PARTNER** and a BDO also marks was resolved by **timing**, not by
a rule, and the two outcomes were opposites:

- **BDO tapped first** → the upload's `INSERT IGNORE` was dropped, he kept the credit, and because
  the flag check only asked *"was this agent served at all?"* the partner's own row **vindicated
  him**. No flag, no receipt, no record of the dispute.
- **File landed first** → his tap was refused outright with *"Already done by partners"*.

Both now follow the decision the OM made: **the BDO keeps the credit, and the OM is told.**

- **Serving is only "backed" when the file names an officer.** A row the file attributes to the
  partner no longer vindicates a BDO who claims the same agent — he is flagged:
  *"Marked SERVED by john but the performance file credits the PARTNER with serving this agent."*
  This applies to **serving only**, which is where the partner concept lives; visits/APK/activeness
  are unchanged, so there is no flag storm.
- **The flag is raised the moment he claims**, not at the next upload, so the dispute reaches the OM
  while the visit is fresh.
- **The receipt photo is compulsory for this claim** whatever the global Serving-receipt setting
  says — this is the one case where evidence is the whole argument. The serve dialog warns him
  before he types anything: *"The file says the PARTNER served this agent… your OM is told so he can
  decide."*
- **Once claimed, the agent leaves the "Special agents — served by PARTNERS" list** and appears in
  that BDO's My Agent Base. (Both already followed the ledger, so this fell out correctly.)

**Verified both orderings produce the identical result** — same credit holder, same flag text:
file-first (take over → refused without photo → accepted with photo → flag + moved off the partner
list) and BDO-first (tap → upload credits partner → same flag). A control agent whose file row
**names** the BDO is still backed with **no flag**.

**Bug found while building this:** taking over a partner mark deleted the file's own
`service_history` row, erasing the evidence that the partner had served the agent — which silently
disabled both the receipt requirement and the flag. Only an **OM overturning** may now delete a file
row; a BDO claiming an unnamed one leaves the office record intact.

- Assets `?v=43`, SW `imani-v43`

---

## v1.27.0 — 2026-07-30 · "Activeness is a net, and a losing month costs the score"

Activeness in Real Performance was a **tally of wakes**, so it could only ever go up. The agents who
fell asleep during the same month were never subtracted, and a month that woke 4 while losing 9 still
read as positive progress.

- **Activeness = waked − slept.** The window now subtracts the agents whose status went ACTIVE →
  INACTIVE this month, and shows the arithmetic on the row (`4 waked − 9 slept`) so a bad month is
  explained rather than merely reported. "Slept" is read from the agents' own transition snapshot,
  not the upload blob, so it still respects the v1.25 rule that an agent a BDO woke stays awake.
- **A negative deviation now SUBTRACTS from the total weighted KPI.** Per-KPI percentages are capped
  at 100 above (as before) but deliberately **not floored at 0**, so a real loss pulls the weighted
  average down instead of merely failing to add to it.
  **Verified**: 4 waked − 9 slept = **−5** against a target of 5 = **−100%**, which at a weight of 10
  took the weighted average from what would have been 90% down to **72%** — an 18-point cost.
  Hand-calculation `(100×30 + 100×20 + 100×20 + 40×10 + (−100)×10 + 80×10) / 100 = 72` matched the
  server exactly.
- **A negative KPI renders as an empty red track** with a `GOING BACKWARDS` pill, and the combined
  figure turns red. (A negative bar width is invalid CSS and browsers paint it *full*, which would
  have read as "target smashed" when the truth was the opposite — the same trap fixed on the
  dashboard in v1.19.)
- The Excel export gained a **Slept (subtracted)** column so the arithmetic survives the download.

- Assets `?v=42`, SW `imani-v42`

---

## v1.26.1 — 2026-07-30 · "Real Performance shows the weighted average"

Real Performance listed each KPI's own attainment but never rolled them up, so there was no single
weighted score for the station — only individual KPI percentages.

- **All six weighted office KPIs** are now in the table (serving, float, visits, APK, activeness,
  withdraw), each with its **Weight %** column, so it is visible how each one feeds the score.
  Withdraw volume has no field half — no BDO taps a withdraw — so its "from field" is always 0.
- **A WEIGHTED AVERAGE row** closes the table, and three headline cards sit above it:
  **Weighted achievement** (file + field), **Office score**, and the **Difference** between them.
  Percentages are capped at 100 per KPI exactly as `office_attainment` does, and weights renormalise
  over the KPIs that actually have a target — with no weights set it degrades to a plain average.
- **Verified against a hand calculation**: (50×30 + 0×20 + 30×20 + 40×10 + 40×10 + 0×10) / 100 =
  **29%**, matching the server exactly, with the file-only share at 3%.
- **The two screens are now provably consistent**: the Office score is taken from
  `office_attainment` itself rather than recomputed, so it cannot drift from the dashboard. Verified
  with a real uploaded file: dashboard **33%**, Office score **33%**, combined **62%**.

Two fixes found while building it:

- **The station picker was empty before the month's first upload.** It was populated only from the
  uploaded snapshot, so the OM could not scope the window at all early in the month — even with
  per-station targets typed and BDOs already working. It now offers the union of the snapshot, the
  agents' own regions, the month's target rows and the home station.
- **A mislabelled comparison.** The card read "From the file alone — what the dashboard shows", but
  that figure is the file's *share of the combined credits*, which is not the same number once a
  snapshot exists. The card now shows the dashboard's actual figure and says plainly whether it came
  from an uploaded file or from the live-marks fallback.

- Assets `?v=41`, SW `imani-v41`

---

## v1.26.0 — 2026-07-30 · "Real Performance: file + field, counted once" — schema v15

### Release notes
**A new OM window that answers "what did we actually do".** The dashboard answers "what did the
office file say" — main KPIs come from the uploaded Excel and always will. **Real Performance** adds
the work the BDOs did in the field on top of it and shows the combined result against target, per
KPI and per BDO, with an Excel export.

**Nothing is counted twice, and that is structural rather than arithmetic.** The ledger
`agent_month_kpi` carries `UNIQUE(month, agent_id, kpi)`, so an agent can hold exactly **one** credit
for a KPI in a month no matter how many uploads mention him or how many times he is tapped — the
first credit wins, the rest are ignored. So "From file" and "From field" are disjoint sets by
construction and their sum is the true figure, not an estimate. The window states this rule on
screen so it can be trusted rather than taken on faith.
**Verified** on a deliberate overlap: an agent claimed by *both* a BDO's field tap and the uploaded
file holds **1** served credit, and across the test set `from file (1) + from field (3) = 4` exactly
equalled the 4 distinct agents holding that KPI — no repetition.

Each row also shows what the file alone reached, so the OM can see how much the field work adds:
*Served — file 4, field +14, combined 18, target 1,700 → 1% (file alone 0%)*.

**Recruitment now reflects the real month.** The app only ever saw the new-agent forms a BDO opened
inside it; files walked straight to the bank were invisible, so the month always under-read. The OM
can now type **Submitted to bank** per BDO per month with an optional note. It is kept in its own
column beside the pipeline figure — one is evidence the app holds, the other is the OM's own count —
and the two are added only in the Total column, so they can never be mistaken for each other.
Verified: John 2 forms in app / 1 became an agent / 6 to the bank → total 8.

The window is month- and **SA-station-scoped** like the dashboard, and reads the same per-station
targets, so the two screens never disagree. Both new endpoints are management-only — verified a BDO
gets 403 on each.

- Assets `?v=40`, SW `imani-v40`

---

## v1.25.0 — 2026-07-30 · "A BDO's work survives the next upload"

### Release notes
**The flag answers a BDO writes are no longer thrown away.** Every performance upload clears the
month's flags before recomputing them — and it was clearing the BDO's *answers* with them. He would
explain himself on four flags, the next weekly file would land, and all four came back as "no answer
yet" with his written note gone. He had to re-type the same explanation after every upload, and the
OM saw a wall of unanswered flags that had in fact been answered.
Answers are now remembered and re-attached to the same accusation when it is raised again; the
upload reports how many it kept. **Verified**: BDO answers 4 flags → next upload → `answersKept: 4`,
pending stayed **0**, notes intact (before the fix: pending went 0 → 4 and every note was lost).

**A wake is no longer undone by a file cut before it happened.** When a BDO woke a dormant agent and
a later file still showed that agent Inactive, the import wrote him back to INACTIVE — he reappeared
on the "Inactive – wake up" list and read as though nothing had ever been done. An agent with a BDO
wake credit for the month now keeps his ACTIVE status. The **office numbers are untouched** (they
are still exactly what the file said), and if the file genuinely disagrees the reconciliation still
raises the flag for the OM to judge. Verified: `actStatus` stays `ACTIVE` across the re-upload.

**A flagged KPI is queried, not erased.** The tick stays on the agent list with the BDO's name; the
chip now wears a small marker — red `!` awaiting his answer, green when he says he did it, gold when
he agrees with the file — and a dashed border. A queried agent can no longer be misread as "no KPI
was done here".

**Every tick now says where it came from.** A BDO reported seeing an agent go ACTIVE "by partners"
with no upload he knew of. `partners` is created in exactly one place — an upload row that reported a
positive result with **no BDO named on it** — so it always comes from a file, but nothing on screen
said *which* file. Each chip now carries its provenance in the tooltip: for file marks the upload's
label and the minute it was imported, for field marks who ticked it and when. A small `FILE` tag
marks anything that came from a spreadsheet rather than the field.
Example now shown: *From the performance file "W5 file - 28 July" uploaded 2026-07-30 10:50 - no BDO
was named on that row*.

**And a BDO can claim work the file left unnamed.** `partners` and `unassigned` both mean "nobody was
named on that row" — neither is a colleague, so neither is anyone's work to protect. A BDO who
actually made that visit was previously locked out with "that belongs to the partners". He can now
take it over (client *and* server — they disagreed before, so the button appeared but the API
refused). His claim still goes through the normal reconciliation, so he cannot take credit the file
denies.

**"Won't return" is for every BDO.** Any BDO can walk up to a dormant agent and be told he has closed
shop; that is worth recording whoever hears it. The button was hidden from everyone except the
activeness specialist — the server had always allowed it (`wont_return_toggle` only asks for
`mybase: Edit`). The WON'T RETURN badge is now visible to every BDO too, so two of them don't walk to
the same closed shop.

- Assets `?v=39`, SW `imani-v39`

---

## v1.24.0 — 2026-07-26 · "Attainment per SA station, calmer dashboards" — schema v14

### Release notes
**Target Attainment reads one station.** Picking ARUSHA on the dashboard now scopes the attainment
bars and the weighted achievement to Arusha, not just the KPI cards. Office targets became
**per (month, SA station)**: the OM picks a region in Monthly Targets and types its numbers, and the
dashboard reads exactly those. Everything already typed was kept as the **All stations** row, so
nothing was lost or reassigned. A station with no targets of its own falls back to the office row
and says so — `using office-wide targets` with a one-click jump to set them — instead of silently
reporting 0%.
Verified with a two-station file: ALL = 6 served against target 1,700; ARUSHA = 4 against its own
900 (`targetsFrom: station`); MANYARA = 2 against the office row (`targetsFrom: office-fallback`).

**A blank SA STATION no longer creates a phantom region.** Rows with an empty station cell used to
land in an `UNSPECIFIED` bucket and vanish from Arusha's attainment. They are now counted into the
home station, and the upload reports how many — `2 rows had no SA STATION · counted as ARUSHA` — so
the file can be corrected at source without losing numbers in the meantime.

**Messages live only in Messages.** The "Messages from administration" panel is gone from the BDO
dashboard. In its place the Messages tab carries an **unread count badge**; opening the tab marks
everything read (new `msgs_seen_at` per user). Verified: 2 unread → badge `2` → open tab → badge
cleared and the server agrees.

**The dashboards were emptied of things that belong elsewhere.** The BDO dashboard went from **nine
panels to three** — his day so far, his KPI cards and weighted performance, and the high earners he
served. Everything else moved to where it belongs:
- **Team** (new tab) — the live whole-team board and the ranking. Still read-only: no download
  button is rendered for a field user.
- **Flags** (now his own tab) — the per-KPI tabs and totals from v1.23, with a **red nav badge**
  while any flag is unanswered.
- **My report days** — moved beside the Daily Report he actually writes.
- **OM:** the "Dashboard settings" block (KPI visibility, required APK version, serving-receipt and
  waking-proof rules) left the dashboard for the management area. It went to **Settings & Data**
  (the renamed Data Manager) rather than Admin, because the OM's role has no Admin access and would
  have lost the settings entirely. Verified saving from the new location.

**Fixed while in there:** the Targets station picker listed stations straight from `agents.station`
in whatever case was typed ("Arusha") while the dashboard scopes by the snapshot's upper case
("ARUSHA"), so the picker never matched and always fell back to All stations. Station names are now
normalised and de-duplicated. Also removed two more `t` shadowings (`viewTargets` declared a local
`var t`, which is the translator) — the recurring cause of blank pages in this codebase.

- Assets `?v=38`, SW `imani-v38`

---

## v1.23.0 — 2026-07-26 · "Flags judged across the whole month + dark mode everywhere"

### Release notes
**Flags stopped accusing honest work.** The month is uploaded as several weekly files, but each
upload used to judge the BDOs against *that one file only* — so an agent covered in week 1 was
reported as "NOT in the performance file at all" by a week-4 file that never mentioned him, and an
agent genuinely woken in week 1 was flagged the moment he went dormant again later in the month.
Flag calculation now runs **once, after the whole file is written, against everything the office has
reported for the month**: a KPI counts as backed if **any** upload that month confirms it, and
activeness follows the same rule so a later relapse is no longer treated as a false claim. Claims
with no support anywhere in the month are still flagged, exactly as before.
Verified on a seeded two-upload month (week-1 file + partial week-4 file): the old rules produced
**4 flags, 3 of them false**; the new rules produce **1** — the single genuinely unsupported claim.

**"When?" now means when the BDO did the work.** The flag tables and the Excel export used to show
the moment the *upload* raised the flag. They now show `agent_month_kpi.at` — the moment he tapped
the KPI in the field — with the flag time underneath. The workbook carries both as
"When BDO did the KPI" and "When flagged".

**Flags against me, split per KPI.** The BDO's flag panel gained tabs — **All KPI / Served / Visit /
APK / Activeness** — each with its own count, plus a running **total** in the heading. An empty tab
opens and says so rather than bouncing back to All.

**Office roles are managers by role, not by checkbox.** `is_manager()` / `is_field_user()` used to
depend on which permission boxes a role happened to have, so an MD (no `agents: Edit`) was not a
manager, and any office user given a "my base" tick would have been demoted to a field user and
lost the Flags panel, the station picker and commission figures. `superadmin` / `md` / `om` are now
management by role. A BDO still can never gain office powers, whatever is ticked for him.

**Every BDO can watch the live board.** His dashboard gained **"Live work today — whole team"**: the
same feed, time-window presets and per-BDO tally the OM sees. `live_today` now accepts `mybase.v`.
**Downloading stays management-only** — no export button is rendered for him and `liveDownload()`
refuses.

**Serving always offers the receipt photo.** The serve dialog only opened when the agent's location
was *missing*, so an agent with a known location could never have a receipt attached — the complaint
that "serving proof is just physical locations". Serving now always goes through the dialog
(location prefilled, receipt box present); the client marks it with `confirmed`, and the photo stays
optional unless the OM set Serving receipt to Compulsory.

**Dark mode for all four palettes.** Green, yellow and blue existed only on the white base. Each now
has a full dark skin, and the colour choice is independent of light/dark. Gradient-filled surfaces
(buttons, avatar, active nav, "mine" chips) carry dark text in the dark palettes because all three
gradients end on a light stop. Verified with a compositing contrast sweep over all
**4 palettes × 2 modes**: worst reading **4.4:1** (a pre-existing light palette), the new dark
palettes **5.5:1 – 17.4:1**; no console errors.

- Assets `?v=37`, SW `imani-v37`

---

## v1.20.1 — 2026-07-21 · "Flags workbook + commission hidden from BDOs"

- **Flags Excel, one sheet per BDO**: the Flags tab gained a Download button. The workbook opens
  with a **Summary** sheet (per-BDO matched/flagged counts for every KPI), then **one sheet per
  BDO** listing each flag he collected across all KPIs (agent, acc, branch, station, detail, when),
  with his matched claims underneath for context. Sheet names are sanitised + deduplicated.
- **Commission is management-only**: `high_earners_get` now strips the commission figure
  server-side for field users — the amount never leaves the server for a BDO (verified: no
  `commission` key in his payload). He sees just LIST A/B/C/D/E; the OM keeps full figures and
  the band ranges.
- Assets `?v=32`, SW `imani-v32`

---

## v1.20.0 — 2026-07-21 · "High-earner priority bands, serving receipts, BDO day feed" — schema v11

### Release notes
**High-earner priority list.** The OM uploads a commission-ranked agent list (Weekly Upload tab →
"High-earner priority list"; columns Agent Account, Agent Name, SA Commission, SA Station;
uploading replaces the previous list; rows ≤50,000 are skipped). Every BDO's My Base gained a
**"High earners — PRIORITY to serve"** panel: he picks his **SA station first**, then sees ONLY the
**not-served** high earners in bands **A >2M · B >1M · C >500k · D >100k · E >50k**, each with
commission, tap-to-call phone, branch, location and a **Serve** chip. The match is **live** against
the ledger: every weekly upload and every BDO tap updates it (verified: serving an agent removed
him from LIST A instantly; agents not in the roster yet show "not in system"). 

**Serving receipts.** Dashboard settings gained **Serving receipt: Optional / Compulsory**. When
compulsory, marking SERVED without a receipt photo is rejected server-side; the serve modal now
collects location + receipt photo (downscaled on the phone). Receipts open from the eye icon on the
served chip — completely separate from the wake-up receipt.

**BDO's day feed.** His dashboard now opens with **"My day so far"** — read-only: today's
Served / Visits / APK / Activeness counts plus a timestamped feed of every tick he made
(no edit controls, pure motivation).

### Changes
- **Schema v11** (self-upgrading): `high_earners` table
- `api.php`: `high_earners_upload` (manager, replace-all), `high_earners_get` (station filter,
  live not-served bands), `my_live_today`; kpi_mark served accepts receipt photo + enforces the
  `serve_receipt` setting; `wake_proof` takes `&kpi=served|active`; dashboard echoes the setting
- `app.js`: OM upload panel + settings select; My Base bands panel (station-gated); serve modal
  with receipt field; served-chip proof eye; "My day so far" panel; EN/SW strings.
  Assets `?v=31`, SW `imani-v31`

---

## v1.18.0 — 2026-07-20 · "Live work, Field Tasks tab, cleaner My Base + palette contrast"

- **LIVE WORK TODAY** on the OM dashboard: every KPI a BDO tapped today with the exact time
  (EAT), per-KPI totals, per-BDO leaderboard, today's new-agent forms and won't-return calls.
  One tap → **Download day (Excel)**.
- **New Field Tasks tab** for BDOs: partner-served agents (claim + capture location) and the
  station-grouped inactive list (wake with receipt + location). These are things to CLAIM, so
  they no longer clutter My Agent Base and only touch performance once acted on.
- **My Agent Base cleaned up**: partner-served, inactive and the Recruit button are all gone;
  a short hint sends BDOs to Field Tasks when partner work is waiting.
- **Activeness section on Daily Report**: recruit-new-agent lives here now; note explains that
  recruits AND wake-ups count in the same Activeness KPI this month.
- **Palette contrast fixed**: "mine" chips (Served ✓ you) get solid accent + white text in every
  palette; colleague chips darkened. Real-panel verify: mine 5–7:1, colleague 7–8:1 (WCAG AA/AAA).
- **Deploy guard**: server + client stamp `APP_VERSION`; a mismatch shows a loud banner instead
  of silent broken buttons, and explains WHY marking is off when the mybase-edit permission is
  missing.

Server: `api.php` `live_today`. Client: `viewField()`, `liveTodayLoad()`/`liveDownload()`,
activenessPanel, `deployWarning()`/`markingOffNote()`. Assets `?v=28`, SW `imani-v28`,
`APP_VERSION 1.18.0`.

---

## v1.17.0 — 2026-07-20 · "Field users can never gain management powers + 4 colour themes"

### ROOT CAUSE of "BDOs can still overturn other BDOs"
The BDO role in the live database had been granted **agents: Edit** in Access Control. Every
management check in the app was a plain `can(agents,'e')`, so those BDOs were being treated as
managers: they could overturn any mark **and** the Data Manager tab (erase-everything buttons) was
visible to them. Permission toggles alone could silently hand out admin power.

**Fix — a field user can never be a manager.** New `is_field_user()` / `is_manager()` /
`require_manager()` (server) and `isFieldUser()` / `isManager()` (client): anyone who can mark his
own base (a BDO) is a FIELD user, and a field user never gets management override — regardless of
what permissions are ticked. Only OM / super-admin qualify. Verified with `bdo.agents.edit = 1`
deliberately granted:
- overturn a colleague's mark → **403** "That belongs to john"
- `bdo_data_erase` / `excel_erase_all` → **403** "Management access only"
- Data Manager tab **hidden** from the BDO sidebar

Also fixed: after an "already done by <colleague>" error the chip was redrawn as **"Done by you"
with a working ×**. It now renders locked with the real owner's name and no ×.

### Four colour themes
Theme button opens a picker with 4 palettes, saved per device: **Fire orange** (the original,
with its Dark/Light switch), **Fire green & white**, **Fire yellow & white**, **Fire blue & white**.
The three "& white" palettes ride on the light base with neutral white surfaces and accessible
accent colours; gradient-filled surfaces keep readable text in every palette.

### Changes
- `lib/helpers.php`: `is_field_user()`, `is_manager()`, `require_manager()`
- `api.php`: `kpi_unmark` uses `is_manager()`; all six Data Manager actions use `require_manager()`;
  `uploads_list` tightened
- `app.js`: `isFieldUser()`/`isManager()`, data tab + chip `isOM` routed through it, `chipDoneHtml`
  ownership fix, palette system (`PALETTES`, `applyTheme`, `setPalette`, `themePicker`)
- `styles.css`: `.pal-green` / `.pal-yellow` / `.pal-blue` palettes + picker swatches.
  Assets `?v=25`, SW `imani-v25`

---

## v1.19.0 — 2026-07-21 · "Flags — dedicated tab, all KPI, all BDO, live search"

The old Reports "Flagged BDOs" list is replaced by a proper **Flags** tab (OM / super admin only)
that shows the complete cross-check between BDO live marks and the uploaded performance file for
every KPI:

- **Per BDO x KPI grid**: for each BDO, green pill = matched claims, red pill = flagged claims,
  per KPI (Served / Visit / APK / Active) plus row totals.
- **Every claim table**: one row per live mark with `MATCHED` or `MISMATCH` status. Instant
  client-side filtering by search (BDO / agent name / acc / branch / station), by BDO, by KPI, and
  by status. A running "shown" counter shows the current selection size.

Server side: `flags_get` now also returns the `matched` list + a per-BDO×KPI grid and is
locked to `is_manager()` (BDOs get 403 — they should not see who else was flagged). Reports keeps
its ranking; the old flags panel is gone with a small pointer button "Open Flags" instead.

### Changes
- `api.php` `flags_get`: `is_manager()` gate; response now includes `matched` (bdo marks the file
  confirmed) and `grid` (per-BDO×KPI matched vs flagged tallies)
- `app.js`: new module `flags` + `viewFlags()` (grid + filterable table), `flApply()` live filter,
  `flLoad/flClear` handlers, `flBdo/flKpi/flStatus` change handlers; `viewReports` no longer
  renders the flags list and only calls `flags_get` for managers. Assets `?v=30`, SW `imani-v30`

Verified live with 1 seeded mismatch + 2 seeded matches: grid tallies exact
(john served 0/1, mary served 1/0), status filter narrows to 1, KPI "visit" filter → 0,
search "mismatch agent" → 1, Clear → 3. BDO sees no tab; `flags_get` returns 403 for a BDO.

---

## v1.18.0 — 2026-07-21 · "Live Work — pick any EAT time window"

The OM dashboard's Live Work panel gained an **EAT time window**: two time inputs (From / To,
defaulting to 00:00 – 23:59) plus four one-tap presets — **All day / Morning (06:00–12:00) /
Afternoon (12:00–17:00) / Evening (17:00–23:59)**. Pick any custom range and the KPI-tick feed,
per-BDO totals, top-line cards, new-agent forms and won't-return calls all narrow to that slice.
The Excel download becomes **"Download window"** and its filename encodes the window
(`live_work_2026-07-21_0800-1200.xlsx`). The typed daily reports stream stays full-day (those land
once per day). Verified live with three ticks seeded at 08:15 / 14:30 / 20:05:
Morning → 08:15 only, Afternoon → 14:30 only, Evening → 20:05 only, custom 14:00–15:00 → 14:30
only. Reversed ranges self-correct on the server; garbage times fall back to defaults.

### Changes
- `api.php` `live_today`: accepts `from` + `to` (HH:MM regex-validated), uses `at BETWEEN ? AND ?`
  on ticks/recruits/won't-return, echoes the window back for the UI
- `app.js`: liveFrom/liveTo inputs, four preset buttons, window pill in the results header,
  filename carries the window. EN/SW strings. Assets `?v=29`, SW `imani-v29`

---

## v1.16.2 — 2026-07-19 · "Unmark restricted to unassigned only"

A BDO can now overturn ONLY his own live mark (within 6h) or an **unassigned** orphan mark. Marks
owned by a fellow BDO **or by partners** are no longer reversible by a BDO — only the OM can
(v1.16.1 had wrongly allowed partners too). Verified: Mary → John's served = 403, Mary → partners
APK = 403, neither chip shows the × for her; the OM still sees the × on every mark.

### Changes
- `api.php` `kpi_unmark`: orphan = `unassigned` only (removed `partners`); clearer 403 message
- `app.js` `doneChip`: take-over × shows for `unassigned` only. Assets `?v=23`, SW `imani-v23`

---

## v1.16.1 — 2026-07-19 · "Serving UX + orphan-mark take-over"

Four field-reported fixes:
- **Members can take over ORPHAN marks** (owned by `unassigned` / `partners`) on the agent list and
  serve the agent themselves — but they still CANNOT touch a fellow BDO's personal mark (server:
  403 "belongs to <bdo>"). The chip shows a × titled "Take over / clear this <owner> mark".
  Verified: Mary cleared a `partners` mark and served the agent; John's mark stayed protected.
- **Activeness chip fixed**: an unknown/blank status no longer shows a misleading orange "Active"
  button. Only a real ACTIVE status from the file shows the green **Active ✓**; everything else
  reads **Inactive (wake up)**.
- **No more page reset when serving**: marking/reversing a KPI now swaps only that chip in place
  and shows a small "Status updated" toast — the BDO keeps his scroll position and carries on
  (verified: scrollY unchanged after serving mid-list).
- **Search no longer sticks**: navigating away from the agent list and back starts clean (search
  box + KPI filters reset on tab change).

### Changes
- `api.php` `kpi_unmark`: orphan owners (`unassigned`,`partners`) reversible by any BDO; fellow-BDO
  marks blocked; own live-mark 6h window unchanged
- `app.js`: activeness chip collapses unknown→Inactive; `kpiMark` swaps in place only (no reload);
  `kpiUnmark` swaps the chip back to its todo label in place; tab switch clears agent search/filters;
  orphan × on chips. Assets `?v=22`, SW `imani-v22`

---

## v1.16.0 — 2026-07-19 · "Team leader, routes, two-way messages, EAT" — schema v10

### Release notes
- **EAT everywhere**: the whole server runs on Africa/Nairobi (+3); every date, cutoff and
  greeting uses the business clock.
- **Greetings**: "GOOD MORNING, ALEX — WELCOME 👋" (time-of-day, EAT) tops the dashboards.
- **Agent search filters**: pick WHICH column to search (Account / Name / Phone / Branch /
  Physical Location) + one-tap KPI filters (Served/Not Served, Visit YES/NO, APK YES/NO,
  Active/Inactive). Chips now read **Not Served / Visit NO / APK NO / Inactive (wake up)**.
- **BDO's Reports & Ranks**: he sees ONLY his own report days (server-enforced) plus one list —
  **Top performing by weighted score** (everyone ranked).
- **Messages 2.0**: new **Messages tab** for every member — newest first, **Reply** to the sender,
  **Delete for me** (per-user; sender's copy stays). BDOs get a **Market feedback** composer
  (complaints/opinions/suggestions) that lands only in the team leader's and OM's box (verified:
  invisible to other BDOs).
- **TEAM LEADER role** (assign in Admin): sees every BDO's reports/activities, messages all BDOs,
  **approves float shortages before top management sees them** (verified: MD saw 0 until approval),
  and runs **daily route plans**: BDOs write their route before **10:00 EAT** (server-enforced —
  late submissions are rejected), the leader approves/rejects or **assigns** a route himself.

### Changes
- **Schema v10**: messages.kind/reply_to, msg_hidden, route_plans, float_shortages.status/
  approved_by, `teamleader` role + permissions
- `api.php`: agents field+KPI filters; daily_reports_get scoped; bdo_rank_public; messages_get
  rework + message_dismiss/message_reply/feedback_send; shortages_get role-filtered +
  shortage_approve; route_plan_save/get/review + route_assign
- `app.js`: greetingLine (EAT), filter bar, chip labels, BDO reports branch, weighted-rank panel,
  leader route+shortage panels, Messages tab, route panel on Daily. Assets `?v=21`, SW `imani-v21`

---

## v1.15.0 — 2026-07-19 · "SA stations, APK = upgraders, specialist station panels"

### Release notes
**SA-station dashboard.** The upload now reads the **SA STATION** column (Arusha / Manyara / …),
stores it on every agent, and builds a per-station breakdown inside the month snapshot. The OM's
dashboard gained an **SA Station picker**: choose a station and every KPI card retitles and shows
that station's numbers — including the **withdraw-volume sum for that station only** (verified:
ARUSHA 700,000 vs MANYARA 300,000, exact per-row sums). Target attainment stays office-wide.

**APK now counts UPGRADERS only.** The dashboard APK number counts agents who were **below the
required version (or unknown) last month and at/above it this month** — mirroring how "waked"
works for activeness. An agent already on 2.0 last month no longer inflates the card (verified:
3 agents on 2.0+, only 2 upgraded → card reads 2). The card reads "APK upgraded to 2.0+ · was
below 2.0 last month". Upload ledger APK credits to BDOs follow the same rule.

**Specialist station panels.** The Inactive Agents panel (now also on the activeness specialist's
My Base) is **grouped by SA station**, with the two lists he works: **were ACTIVE last month → now
inactive** (first) and **all inactive**. Each agent row has **Wake** (receipt proof + location
confirm flow) and **Won't return** right there.

### Changes
- `lib/helpers.php`: parse_weekly_row picks SA STATION (uppercased)
- `api.php`: upload builds `_stations` breakdown in the snapshot (rides through upload_erase
  fallback automatically), saves agent.station, `apk_up` rule for stats + ledger;
  `dashboard` accepts `station` (stations list + stationStats + filtered agent count);
  `inactive_agents` returns station, ordered by station
- `app.js`: dashboard SA Station select + per-station cards, APK card relabel; inactivePanelLoad
  grouped by station with Wake / Won't-return actions; panel added to specialist My Base.
  Assets `?v=20`, SW `imani-v20`
- Note: station numbers appear after the next upload (existing snapshots have no breakdown)

---

## v1.14.1 — 2026-07-19 · "BDO erase = truly zero + OM overturns file ticks"

### Release notes
Two fixes from the field. **(1) Erasing a BDO now takes him to ZERO.** Before, the eraser removed
only his live taps — the credits the uploaded Excel gave him (served/visit/apk/active by him, his
float rows) and his saved base survived, so his dashboard still read numbers. Now `erase_bdo_data`
removes **everything attributed to him**: all ledger marks regardless of source, all his service
rows, his entire saved base, plus the previous items. Verified: upload gave Mary base 6 / score
22% / float 150,000 → erase → base 0 / score 0 / float 0, and no chip anywhere still says "by
mary". Office month totals (the dashboard snapshot) are separate and stay until uploads are erased
in the Data Manager. **(2) OM overturns ANY tick** on the agent list — including served / visits /
APK / activeness that came from the uploaded file (chips titled "from file" now show the × for the
OM). Overturning a file-served also removes the file's service rows for that agent+BDO so his
float drops (verified served 2→1, float 150,000→60,000). BDOs remain restricted to their own live
marks within the 6-hour window.

### Changes
- `lib/helpers.php` `erase_bdo_data()`: deletes ledger marks (all sources), service_history (all
  sources), `base` rows; proof cleanup covers upload-attributed marks
- `api.php` `kpi_unmark`: OM may reverse `source='upload'`; file-served reversal deletes the
  file's service rows for that agent+BDO; `bdo_data_summary` counts all attributed marks
- `app.js`: × shown to OM on file-sourced chips; Data Manager notes updated. Assets `?v=19`,
  SW `imani-v19`

---

## v1.14.0 — 2026-07-19 · "Data Manager tab + upload registry" — schema v9

### Release notes
Why "erased BDO data but reports still read": the remaining numbers were **Excel-attributed** —
the uploaded file credits work to BDOs, and that is office data the BDO-eraser deliberately keeps.
Now there is a dedicated **Data Manager tab** (OM + super admin) with every eraser in one place:

- **Uploaded Excel files registry** — every upload is now saved with its exact **date & time**,
  a **label** (typed at upload or auto), who uploaded it and how many rows. Buttons per upload:
  **Rename** and **Erase** (removes its rows + the credits it created; the month's office numbers
  fall back to the latest remaining upload). Verified: John read served 2 / float 200,000 from a
  test upload → erase that upload → 0 / 0.
- **Erase ALL Excel data** — one button: every upload, office snapshot and file status gone;
  agents (the roster) and BDO live work stay.
- **One BDO — inspect & erase** (moved here from Reports): counts, per-report deletes, erase
  month/all with type-his-username confirm.
- **Tick members or take everyone** — checkbox list + scope (month/everything) + **Erase ticked**
  / **Erase ALL BDO data at once**. Verified multi (mary+john) and ALL (all three).

Every big eraser demands typing **ERASE**; everything is audit-logged; BDOs get 403 on all of it;
performance and reports recalculate instantly.

### Changes
- **Schema v9** (self-upgrading): `uploads` table (month, week, label, by_user, rows_count,
  stats snapshot, at); `service_history.upload_id` + `agent_month_kpi.upload_id`
- `api.php`: upload_weekly registers the upload + tags all rows/credits; `uploads_list`,
  `upload_label`, `upload_erase` (snapshot fallback), `excel_erase_all`; `bdo_data_erase` now
  takes a ticked list or ALL. `lib/helpers.php`: `erase_bdo_data()`, `setting_del()`
- `app.js`: Data Manager tab (agents.e), upload Label field, dmConfirm type-ERASE pattern;
  danger panel removed from Reports. Assets `?v=18`, SW `imani-v18`
- Deploy: cPanel Git pull + Deploy HEAD Commit

---

## v1.13.0 — 2026-07-18 · "BDO data control for OM/admin"

### Release notes
Reports tab gained a **"BDO data (danger zone)"** panel for the OM and super admin. Pick a BDO →
**Load his data** → see counts (marks, typed reports, won't-return, forms, shortages) and his
typed daily reports with a **Delete** per row (the day reads as missed again). Two red buttons:
**Erase THIS MONTH** and **Erase EVERYTHING** — both demand typing his username to confirm.
Erasing removes everything HE filled (live agent marks + their proof photos, typed reports,
won't-return marks, pipeline forms, shortages); agents he waked go back to INACTIVE; **uploaded
Excel data always stays** (it is office data). Performance and every report recalculate instantly —
verified live: Mary 43% → 15% the moment her month was erased. Single agent marks are still
reversed with the × on chips (OM has no time limit). Guards: BDOs get 403, you cannot erase
yourself or a super admin, every erase is audit-logged with counts.

### Changes
- `api.php`: `bdo_data_summary`, `daily_report_delete`, `bdo_data_erase` (scope month/all,
  proof-file cleanup, act_current reset, per-table counts in the audit trail)
- `app.js`: danger-zone panel + bdLoad/bdErase confirm-by-username flow. Assets `?v=17`,
  SW `imani-v17`
- Deploy: cPanel Git pull + Deploy HEAD Commit (`api.php`, `app.js`, `index.html`, `sw.js`)

---

## v1.12.1 — 2026-07-18 · "Specialist field work auto-counts as his report"

Any real field action the activeness specialist takes (wake, won't-return, pipeline form/stage,
recruit) stamps that day's daily report as SENT automatically (same-day, never LATE, note
"auto: activeness field work"). Days with no field work still read as missed. Verified: one
won't-return mark → OM range report shows him reported 1 / missed 0. No-op for other BDOs.
Server-only (`api.php`, `lib/helpers.php`).

---

## v1.12.0 — 2026-07-18 · "Personal BDO dashboards + specialist workflow complete"

### Release notes
**Every BDO now lands on "My Dashboard"** — his own performance only (score pill, weighted KPI
bars, his base counts). No office KPIs, no office targets, nothing that isn't his. The OM/MD
office dashboard is untouched.

**The activeness specialist is now fully self-contained:**
- **Scored on activeness ONLY** — waked + recruited vs his activeness target (verified 20%=2/10);
  the OM's ranked table uses the same rule for him. Other KPIs don't exist in his world.
- **His Daily Report types NOTHING** — it is computed live from what he actually did, so it always
  matches his agent list and forms: *Inactive visited* (waked + won't-return), *Waked up*,
  *Confirmed won't return*, *Forms submitted* (+ how many became agents). No float-shortage button.
- **New-agent flow starts with a choice:** "Agent recruited ALREADY" (name, acc, branch, phone,
  location — done) or "Form TO BE SUBMITTED" (the staged pipeline).
- **Waking now also confirms the agent's physical location** for the follow-up team: the wake modal
  asks for it (prefilled when known), the server refuses a wake without one, and the typed location
  is saved on the agent. Verified: words-without-location blocked, words+location → waked + stored.

### Changes
- `lib/helpers.php`: `bdo_score_specialist()` (activeness-only, weight 100), `user_specialty()`
- `api.php`: `base` + `bdo_performance` branch on specialty; new `specialist_summary` (computed
  counts; recruits excluded from "waked"); kpi_mark wake requires location (typed or known),
  saves it, echoes `agentLoc` for prefill
- `app.js`: Dashboard tab visible to `mybase` viewers → `personalDashboard()`; specialist Daily
  = computed cards + pipeline; recruit chooser modal; proofModal location field with combined
  enable logic; EN/SW strings. Assets `?v=16`, SW `imani-v16`
- Deploy: cPanel Git pull + Deploy HEAD Commit (`api.php`, `app.js`, `index.html`, `sw.js`,
  `lib/helpers.php`)

---

## v1.11.0 — 2026-07-18 · "Activeness specialist, recruitment pipeline, message manager" — schema v8

### Release notes
**Activeness specialist.** Admin marks one BDO's *Specialty* as **Activeness (wake + recruit
only)**. His agent lists then show ONLY the Wake chip (Served/Visit/APK hidden), and every agent
carries an info line: **last transaction date (+days ago), last month's status, current status**.
Waking still demands proof — now a receipt photo **or a typed commitment** (min 10 chars, e.g.
"Nimeona float statement yake tawini leo"); the eye icon shows whichever was given.

**Recruitment pipeline (his Daily Report tab).** Stage flow exactly as the business runs it:
**1** form submitted at a branch, held by the named **BANK CHAMPION** → **2** passed bank audit →
**3** approved → **4** paid + POS assigned → **5** acc + physical location filled → the recruit
becomes a real **NEW + ACTIVE** agent and the activeness credit lands on the BDO. Each stage is
timestamped; finishing without acc/location is rejected; a done recruit can't be advanced again.
**OM downloads the whole pipeline by stages** (Excel, one row per recruit with all stage dates).

**Won't-return list.** The specialist marks inactive agents he contacted who **confirmed they
won't return** (with a note of what they said). They show a red WON'T RETURN pill and land on a
list the **OM downloads** for the deletion discussion.

**OM message manager.** Send to **everyone or one chosen member** (verified: a message to peter was
invisible to mary), and **edit or delete** anything you sent, any time.

### Changes
- **Schema v8** (self-upgrading): `users.specialty`, `messages.to_user`,
  `agent_month_kpi.proof_note`, tables `recruits` + `wont_return`
- `api.php`: specialty in auth payloads + admin update; `message_send(to)` / `messages_sent` /
  `message_update` / `message_delete` / `members_list`; kpi_mark proof-or-note; kpi maps expose
  note; agents/base add `lastTx` / `actPrev` / `wontReturn`; `recruit_pipe_add/advance/list`;
  `wont_return_toggle/list`
- `app.js`: specialist mode (wake-only chips, info line, won't-return flow), pipeline panel +
  stage modals, proof-by-words input, OM message manager, pipeline + won't-return Excel buttons,
  Admin specialty dropdown; EN/SW strings. Assets `?v=14`, SW `imani-v14`
- Deploy: cPanel Git pull + Deploy HEAD Commit (`api.php`, `app.js`, `index.html`, `sw.js`,
  `lib/db.php`, `lib/helpers.php`)

---

## v1.10.1 — 2026-07-18 · "Modal fix, 6-hour correction window, report discipline"

### Release notes
**Modal fix** (live-site bug): modal title icons rendered full-screen and pushed the save button
off the page — icons are now 18 px, modals scroll (max 92 vh), the receipt preview is capped, and
the Save button is always reachable. **Correction window:** a BDO can reverse his OWN wrong tap
only within **6 hours** of making it (server-enforced, measured on the DB clock so PHP/DB timezone
differences can't shift it — verified: 4 h-old mark reversible, 10 h-old blocked with "ask your
OM"). Uploaded-Excel statuses stay untouchable for BDOs as before. **The OM has NO time limit** —
he can return an agent's status any time, and the reversal updates that BDO's score against his
targets immediately. **Report discipline in the range report:** the OM's "Download BDO Report"
gained a *Daily reports (sent/missed)* option — per BDO it adds **Reports sent**, **Reports
missed** (working days in the range with no report, future days excluded) and **Late reports**
(sent after midnight). Verified: Mon–Sat range with 1 report → sent 1 / missed 5.

### Changes
- `styles.css`: `.modalbox` max-height + scroll, `h2 svg` 18 px, img cap. Assets `?v=13`
- `api.php`: kpi_unmark 6-h window via `TIMESTAMPDIFF` (OM exempt); `bdo_range_report` +
  `reports` option (working_days_for per BDO, late = created after report date)
- `app.js`: report checkbox + Reports sent/missed/Late columns, smaller proof preview
- Deploy: pull + Deploy HEAD Commit in cPanel Git (`api.php`, `app.js`, `styles.css`,
  `index.html`, `sw.js`)

---

## v1.10.0 — 2026-07-18 · "Wake proof, field recruitment, range reports" — schema v7

### Release notes
**Waking needs proof.** Turning an INACTIVE agent Active now forces the BDO to photograph the
agent's **transaction receipts**: the Wake tap opens a camera prompt, the photo is downscaled on
the phone (max 1280 px JPEG — fast even on slow networks), checked server-side (real image, ≤4 MB)
and stored under a random name that only the API can serve (auth-checked; direct URL access is
denied). Everyone sees a small **eye icon** on the waked chip — management opens the receipt in one
tap. No photo → no wake → no credit.

**Recruiting counts as Activeness.** The BDO taps **"+ Recruit new agent"** on My Base and fills
acc name, acc number, branch, phone and physical location (all required; duplicate acc numbers are
caught — 409 points him to the agent list). The agent joins his base as **NEW + ACTIVE** and the
activeness credit lands in HIS performance instantly (verified 3→4 on recruit), reversible like any
live mark.

**OM downloads any date range.** New "Download BDO Report (Excel)" panel on Targets: pick From/To
dates and tick the KPIs you want (Served, Float, Visits, APK, Activeness) — one row per BDO.
Served/Visits/Activeness count dated agent marks; Float/APK come from dated daily reports (APK uses
the same max-of-marks-or-typed rule as the monthly score). BDOs cannot pull it (403).

### Changes
- **Schema v7** (self-upgrading): `agent_month_kpi.proof`
- `lib/helpers.php`: `save_proof_image()` (data-URL decode, magic-byte + size check, random name)
- `api.php`: kpi_mark proof gate on INACTIVE wakes; `wake_proof` (auth-checked image serve);
  `agent_recruit`; `bdo_range_report`; kpi maps expose `proof`; recruits classify as NEW
- `app.js`: proofModal (camera capture + canvas downscale), viewProof modal, recruitModal,
  rangeReportPanel + Excel writer, eye icon on proven chips, EN/SW strings
- NEW `uploads/.htaccess` (deny all - photos only via API). Assets `?v=12`, SW cache `imani-v12`
- Deploy: upload `api.php`, `app.js`, `styles.css`, `index.html`, `sw.js`, `lib/helpers.php`,
  `lib/db.php`, and the `uploads/` folder (with its `.htaccess`)

---

## v1.9.0 — 2026-07-17 · "2FA for super admin" — schema v6

### Release notes
**Two-step verification (TOTP)** for super admin accounts, zero dependencies (pure-PHP RFC 6238 —
verified byte-exact against the RFC test vector, so Google Authenticator / Authy / Microsoft
Authenticator all work). Flow: Admin tab → **"Two-step verification (2FA)" panel → Enable** → scan
the QR (or type the manual key) → confirm with the current 6-digit code (the secret is only saved
after a correct code proves the scan worked). From then on sign-in = password → 6-digit code
screen. Protections: password alone grants **nothing** (pending state, verified 401), wrong codes
rejected, **6 wrong codes** kills the attempt, pending expires after 5 min, ±30 s clock-drift
tolerance, session only issued after the code. Disabling requires the current code. **Rescue** if
the phone is lost: phpMyAdmin → `users` table → clear `totp_secret` for the account → 2FA off.

### Changes
- **Schema v6** (self-upgrading): `users.totp_secret`
- `lib/helpers.php`: `totp_secret_new/b32_decode/totp_code/totp_verify` (RFC 6238, hash_equals)
- `api.php`: login parks 2FA users as pending (`need2fa`); new `login_2fa` (5-min window, 6-try
  cap), `totp_setup` / `totp_enable` / `totp_disable`; `me` returns `totp_on`
- `app.js`: 2FA code screen (one-time-code autocomplete), Admin security panel, QR enrol modal
  (qrcodejs from cdnjs — already CSP-allowed; manual key fallback); EN/SW strings. Assets `?v=11`,
  SW cache `imani-v11`
- Deploy: upload `api.php`, `app.js`, `index.html`, `sw.js`, `lib/helpers.php`, `lib/db.php`

---

## v1.8.0 — 2026-07-17 · "Security hardening + PWA"

### Release notes
Security pass to production grade. **CSRF**: every POST now requires a custom `X-Requested-With:
imani` header on top of the existing SameSite=Lax cookies — no cross-site page can forge a request
(verified: header-less POST → 403, with header → 200; CI asserts both). **Sessions** die 12 h after
sign-in (absolute lifetime), on top of regenerate-on-login and the 5-strike lockout already there.
**Transport**: `.htaccess` now forces HTTPS (proxy-safe), sends 180-day HSTS, a strict
**Content-Security-Policy** (only own code + the SheetJS CDN may run; nothing may frame the app),
X-Frame-Options DENY and a Permissions-Policy that switches off camera/mic/geolocation. Member
**passwords now need 8+ characters** everywhere (was 6 for admin-set ones).

The app is now an installable **PWA**: manifest + icon + a network-first service worker — BDOs add
it to the home screen and it opens full-screen like a native app; while online they always get the
newest version (nothing is pinned), offline the shell still opens and data calls fail with an
honest, translated "No connection" message. Tabs show **skeleton loaders** the instant they open.
Accessibility: global reduced-motion support, aria-labels on the reverse (×) buttons.

### Changes
- `api.php`: POST CSRF-header gate; `auth_at` stamp; password min 8 (admin_user_add/update)
- `lib/helpers.php`: 12 h absolute session lifetime in `current_user()`
- `.htaccess`: HTTPS redirect, HSTS, CSP, XFO DENY, Permissions-Policy
- `app.js`: api() always sends the CSRF header; friendly offline error (EN/SW); SW registration;
  aria-labels. `styles.css`: `.skel` shimmer, prefers-reduced-motion kill-switch
- NEW `sw.js` (network-first, never caches api.php), `manifest.webmanifest`, `icon.svg`
- CI: asserts the 403-without-header case, sends the header on login. Assets `?v=10`
- Deploy: upload `api.php`, `app.js`, `styles.css`, `index.html`, `.htaccess`, `lib/helpers.php`,
  `sw.js`, `manifest.webmanifest`, `icon.svg`

---

## v1.7.1 — 2026-07-17 · "Agent cards on phones"

### Release notes
On phones (≤640px) every agent table becomes **one card per agent**: bold name up top, a small
labelled meta line (acc · phone · branch · location), and the KPI chips on their own row under a
dashed divider — no more squinting at a dense table. The same markup still renders as a normal
table on desktop (pure CSS switch, zero behaviour change). **Phone numbers are now tap-to-call
links** everywhere (`tel:`), so a field BDO dials an agent in one tap. Applied to: Agents list,
My Base "mark KPIs", Priority-to-serve, Special (partner-served) and Inactive Agents tables.
Verified in light + dark themes at 375px — no horizontal scroll.

### Changes
- `app.js`: semantic cell classes (`c-name` / `c-meta` + `data-l` / `c-kpis` / `c-level`),
  `telHtml()` tap-to-call helper, `cardable`/`cardwrap` classes on the five agent tables
- `styles.css`: `@media (max-width:640px)` card transformation (flex rows, hidden thead,
  `::before` labels), `a.tel` styling. Assets `?v=9`
- Deploy: upload `app.js`, `styles.css`, `index.html`

---

## v1.7.0 — 2026-07-17 · "Agent-list-only KPIs, tap-and-confirm, modern buttons"

### Release notes
**Serving, visits and activeness now count ONLY from per-agent taps on the agent list** — typing
totals in the daily report no longer moves them (verified: typed visited/waked 99 changed nothing;
one agent tap moved visits 1→2). The daily report form keeps just **FLOAT + APK** (the two typed
KPIs), with an "Open agent list" shortcut for the rest. This way management always knows **which
agent was handled by which BDO**, and the next upload can flag mismatches. Chips read their state
plainly: **"Visit NO" → tap → "Confirm?" → tap → "Visit YES ✓ you"**; an inactive agent shows
**Wake** the same way. The two-tap confirm arms for 4 s then quietly reverts, so accidental clicks
die on their own. **All buttons were modernized** to one compact scale (primary 32px, outline 31px,
sidebar 22px) with press feedback, focus rings and faster taps (`touch-action: manipulation`);
tables use tabular numerals so columns stop wiggling.

### Changes
- `lib/helpers.php` `bdo_actuals()`: daily reports feed only float + APK; visit/active = ledger only
- `api.php` `daily_report_save`: still accepts old fields (stored 0) — backward compatible, no schema change
- `app.js`: Visit NO/YES chip states, two-tap confirm (`data-armed` + 4s auto-revert, translated
  "Thibitisha?"), daily form/history reduced to Float + APK, swapChip label parity
- `styles.css`: unified compact button system, `.kchip.arm` pulse (respects reduced-motion),
  focus-visible rings, tabular-nums. Assets `?v=8`
- Deploy: upload `app.js`, `styles.css`, `index.html`, `api.php`, `lib/helpers.php`

---

## v1.6.0 — 2026-07-17 · "Daily report in the trend, Swahili/English, UI polish"

### Release notes
A BDO's typed daily report moved his weighted score live (18% → 52% on submit) — **superseded in
v1.7.0**, where typed numbers count only for float + APK. **Swahili/English system languages**:
SW/EN toggle in the sidebar and login (persisted per device); interface wording translated
(Mawakala, Base ya Wakala Wangu, Ripoti ya Siku, Nenosiri, Toka…) while technical terms stay as
they are (KPI, acc, name, phone, branch, Served/Visit/APK/Active, float). **Partner column removed**
from the agents list. Sidebar action buttons reduced to a compact "tiny" row.

### Changes
- `app.js`: `LANG`/`SW` dictionary/`t()` + `toggleLang` (localStorage `imani_lang`); Daily Report
  tab gained the Performance-trend panel + cumulative totals; Partner column removed
- `styles.css`: `.tiny` button class. Assets `?v=7`
- Deploy: upload `app.js`, `styles.css`, `index.html`, `lib/helpers.php`

---

## v1.5.0 — 2026-07-16 · "Real status, reversals & mobile"

### Release notes
Agent chips now show the **real status straight from the uploaded file**: an agent Active in the
current month shows a locked "Active ✓" and **cannot be waked again** (server 409 "Agent is already
Active this month"); an Inactive agent shows a **Wake** button. Waking updates his real status and
counts only in that BDO's personal score — the office dashboard keeps the NET activeness
(waked − lost) from the Excel, now with a **robust month-column detector** (Activeness/APK columns
ordered by the month named in the header, so May/July files parse correctly whatever the working
month). **Reversals:** every live mark records its source; a BDO can reverse his own accidental
click (× on the chip, visible to everyone), the **OM can reverse any live mark**, and file-sourced
statuses are protected ("re-upload to change it"). The daily KPI report moved to its own **Daily
Report tab** (form + this month's history with OK/LATE). **BDO Performance lists every BDO
top-to-bottom** (no-target BDOs at the bottom). The agents panel fills the page (74vh) with a small
"Locations" download button, and the **mobile layout was overhauled** — no more merged/overlapping
items.

### Changes
- **Schema v5** (self-upgrading): `agent_month_kpi.source` ('upload'|'bdo')
- API: `kpi_mark` active-guard + act_current update; new `kpi_unmark` (own bdo-marks; OM any);
  `agents`/`base` return kpi as {by, src} + per-agent `actStatus`; `bdo_performance` lists all BDOs
- Parser: `pick_kpi_cols()` month-ordered current/previous detection for Activeness + APK
- Deploy: upload `api.php`, `app.js`, `styles.css`, `index.html`, `lib/db.php`, `lib/helpers.php`

## v1.4.x — 2026-07-14/15 · "Precise KPI rules + polish" (commits `d5e2d6e`, `0786c82`)

- Office KPIs come from the uploaded Excel snapshot (not BDO marks): weighted achievement with
  OM-set KPI weights incl. **Withdraw Volume** (office-wide, unattached); **APK counts at required
  version 2.0**; activeness = NET (waked − lost); Inactive Agents panel (all / previously-active);
  dashboard KPI visibility picker; exact bank-file headers (AGENT ACC, AgentName, " Servicing ",
  BranchName, Activeness_status_May/July, APK June/July, Withdraw Volume, Agent visit)
- In-place chip marking (no page reset) + search clears after serving; **light theme** toggle;
  today's date chip; daily report back-dating up to 2 days

## v1.3.0 — 2026-07-14 · "Field operations pack"

### Release notes
Seventeen field-requested upgrades. BDOs now file a **typed daily report** (date, float served,
agents visited, inactive waked, APK updated) — float feeds their weighted score directly, and the
per-agent marks stay the proof for the rest. Reports are due **before midnight**: late ones show
LATE, and a missed **working day** shows a red MISS — with OM-configurable working days (default
Mon–Sat, per-BDO override e.g. Sunday-instead-of-Saturday). A new **Reports & Ranks** tab (visible
to everyone) adds daily/weekly/monthly **BDO rankings** (unique served, visits, activeness, APK when
present) and the **flag ranking**: when a released performance file says NOT SERVED for an agent a
BDO had marked served, that BDO is flagged for all to see. Serving now **requires the agent's
physical location** (typed once, remembered for future months); the OM can **download all agents
with known locations** as Excel any time and can upload a **priority base list** per BDO. Rows in a
performance file that are positive but carry no BDO are now credited to **PARTNERS** (not
"unassigned"), and partner-served agents appear to every BDO as **special agents** to adopt and
locate. Plus: OM **broadcast messages** shown on BDO screens, **float-shortage reporting**
(amount/reason/recovery, management-only visibility), live **search from the first letter** with
20/50/100 page sizes, in-place (faster) KPI marking, a **show-password** eye, and lockout now after
**5 attempts** with "contact your admin" guidance. The parser also picks the **current month's**
activeness column (e.g. "June Activeness" over "May") and reads Serving Status / Agent Visits
header variants.

### Changes
- **Schema v3** (self-upgrading): `daily_reports`, `flags`, `messages`, `float_shortages`,
  `users.working_days`, `working_days` setting, `reports` module permissions (om VE, md V, bdo V)
- New APIs: `daily_report_save/daily_reports_get`, `working_days_save`, `message_send/messages_get`,
  `shortage_save/shortages_get`, `flags_get`, `rank_get`, `agent_location_set`,
  `agents_location_export`; `kpi_mark` gains location enforcement; `upload_weekly` gains partner
  attribution, flag cross-check and `mode=priority`; `agents` gains `per` page size
- Deploy: upload `api.php`, `app.js`, `styles.css`, `index.html`, `lib/db.php`, `lib/helpers.php`;
  schema upgrades itself on first load

## v1.2.0 — 2026-07-14 · "Agent list for everyone" (commit `c1b41bc`)

### Release notes
Every BDO now sees the **whole uploaded agent list** (start-of-month or weekly) on a new
**All Agents** tab — with only Account, Name, Phone, Branch, **Physical Location** and live KPI
status. Confidential columns (commission, float, partner) are stripped **server-side**. KPI chips
on this list show who already attended each agent and allow marking open KPIs directly, so field
officers check the list before travelling and never repeat a colleague's work.

### Changes
- `agents` API: access widened to `mybase.v` callers with `restricted:true` column stripping; month KPI map included for all callers
- Front-end: `visibleModules()` gives BDOs the Agents tab; shared `kpiChips()` component; Physical Location column
- Docs: full documentation suite added under `docs/` (PRD, BRD, design, DB, API/OpenAPI, security, NFR, tests, deployment, manuals, risks, changelog)
- No schema change (stays v2) · Deploy: upload `api.php`, `app.js`, `index.html`

## v1.1.0 — 2026-07-13 · "KPI ledger & weighted scoring" (commit `a5c3c50`)

### Release notes
BDOs can now update an agent's monthly status themselves — **Served, Visit, APK, Active** — from
their base. Each action credits the BDO who did it, and an agent KPI done by *any* BDO locks for
everyone else ("Already done by X — no need to repeat"). The OM sets each BDO's monthly targets
for all five KPIs **with weight percentages** (must total 100); BDOs see their weighted score
live — **red below 50%, EXCELLENT at 80%+** — and the OM gets a ranked performance table.

### Changes
- **Schema v2** (self-upgrading): `agent_month_kpi` ledger (UNIQUE month+agent+kpi, first-wins, backfilled from history) and `bdo_targets` (targets + weights)
- New APIs: `kpi_mark`, `bdo_targets_get/save`, `bdo_performance`; `dashboard`/commission suggestion now read the ledger; weekly upload feeds the ledger
- UI: KPI chips (done/mine/todo/off), My Performance panel, BDO Targets & Weights editor with live 100% counter, ranked flag table, red/green bar variants
- Replaced the old single "Serve" action/modal

## v1.0.0 — 2026-07-13 · "PHP rewrite for shared hosting" (commit `c0b2a82`)

### Release notes
Complete rewrite from Node.js to **plain PHP + MySQL** because production hosting (cPanel) cannot
run Node. Deploy = upload one folder + one config file; the database creates and seeds itself.
New **fire orange/yellow** design with sidebar navigation. Simplified module set per owner request.

### Changes
- PHP 7.4+/8.x, PDO, PHP sessions, bcrypt, per-username lockout; `.htaccess` hardening
- Modules: Dashboard, My Agent Base, Agents, Weekly Upload, Monthly **typed** Targets, Commission & Months (OPEN→AWAITING→CLOSED lifecycle, 30/70 + release-table calculator, priority carry-forward), Admin (members incl. **custom roles** + redesigned View/Edit/Delete permission toggles, audit)
- Excel parsed in the browser (SheetJS) — server receives JSON only
- CI replaced: `php -l` lint + MySQL 8 API smoke test
- **Removed** vs Node version: MFA, Prometheus metrics, AI insights, clawback, analytics charts, verification/data-quality screens
- Node.js implementation preserved on branch **`node-legacy`** (16d4af0)

## v0.x — 2026-07-10 → 2026-07-12 · Node.js era (branch `node-legacy`)

- `ced1d45` Initial platform: Node/Express + MySQL/file-driver, RBAC + superadmin matrix, agent lifecycle, verification & false-claim dashboards, commission + clawback intelligence, executive dashboard, AI insights (local), MFA (TOTP), Docker, CI, monitoring (Prometheus), migrations; 103-assertion smoke suite
- `16d4af0` Deployment handoff guide

---

### Upgrade compatibility matrix

| From → To | Data | Action |
|---|---|---|
| v1.1 → v1.2 | No schema change | Upload 3 changed files |
| v1.0 → v1.1/1.2 | Schema v1 → v2 auto-upgrades on first load; ledger backfilled from service history | Upload files; verify with a `health` call |
| node-legacy → v1.x | **No automatic data migration** (different schema) | Fresh install; re-upload source Excels |
