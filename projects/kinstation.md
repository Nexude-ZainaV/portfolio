# KinStation

A pet information platform: an encyclopedia, medical history for households
with several pets, first-aid guidance, and directories for clinics and
sitters. Live at [kinstation.nexudeit.com](https://kinstation.nexudeit.com).

My role: founder and engineer.

---

## Architecture

- Next.js 16 (App Router), React 19 and TypeScript, with Prisma for the schema
  and migrations, on MySQL.
- GitHub Actions builds and deploys it. A deploy has to pass the dependency
  audit, the tests and a secret scan first, and the same checks run on every
  pull request.
- The docs are part of the build. Strategy, research, product specs, legal,
  operations and architecture each have a folder, and one index ties them
  together, so a decision gets written down where the next person will look.

## Selected engineering problems

### The page that crashed nine times in twenty
The pet medical page sometimes loaded straight into the error screen, about 9
loads in 20 at common desktop sizes, and loaded fine the rest of the time.

Two copies of the same styling library were installed. The server collected
styles with one copy while the components wrote them with the other, so pages
arrived with no component styles at all. The browser added them a moment
later, the tab labels animated from one font size to another, and the tab bar
re-measured itself on every frame until React stopped it for updating too many
times.

The fix was one pinned version. The proof was the same reload test: from 9 in
20 crashes to 0 in 20, then 0 in 20 again. A test now checks that there is
only one copy and that the server really sends the styles.

### A type isn't a check
Server Actions in Next.js look like ordinary typed functions. TypeScript says
an argument is a string, but the browser can send anything, and the types are
gone by the time it arrives. An object where an ID belongs can turn "delete
this record" into "delete everything that matches".

I found this in my own code during a security review. About 120 arguments in
33 files are now checked when the call arrives, with tests to keep it that way.

### Four rounds of security review
In November I audited the whole platform, fixed what I found, then audited the
fixes, four rounds in all. The last round included an attack pass against a
running production build, which found things that reading the code had missed.
Among them: password reset answered with an error in production builds only.

The test suite went from 445 tests after the first round to 667 after the last. Every fix has a test
that fails when the fix is removed.

### The bugs that don't crash anything
In December I audited it again, this time for what goes wrong quietly: jobs
that run twice, waits with no end, and a deploy that trusts the database. The
fixes went in as five pull requests (correctness, interface, discovery,
findability and reliability), each with its tests. Three of the findings:

- Care reminders went out for records due in exactly 7 or 1 days, and nothing
  recorded a send. One missed run lost those reminders, and a second run sent
  them twice. Each reminder is now a row with a unique key (record, due date
  and window), claimed before the email, stamped after it and released if the
  send fails. A late run catches up, and a repeated run sends nothing.
- Nothing limited a database wait, so ten stuck queries could hold all ten
  connections and every page would queue behind them. Queries now stop at 15
  seconds, and a request waits at most 5 seconds for a connection. My first
  version of that fix had a side effect I only saw by measuring it: the
  driver's socket limit is an inactivity timer, so idle connections were
  killed and reopened every 30 seconds, 40 new connections in 65 quiet
  seconds. Idle connections now close after 20 seconds, and the same test
  opens 2.
- Migrations are applied by hand, so new code could go live before its column
  existed. The deploy now asks for the migration status from the new release,
  before it builds, and stops on a missing or failed migration. A related
  check found four indexes that existed only in hand-written SQL, which the
  next generated migration would have dropped.

The suite is at 885 tests now.

### Naming an animal from a photo
Take a photo of an animal, plant or coral, and the matching encyclopedia page
opens, or the closest matches show as picture cards. The browser shrinks the
photo and strips its location data before it's uploaded, and the photo is
never stored. A match only opens by itself when it's confident and clear, and
the visitor gets two seconds to cancel. Because each lookup costs money, there
are limits per member, per visitor and per day for the whole site, and the
feature sits behind a switch.
