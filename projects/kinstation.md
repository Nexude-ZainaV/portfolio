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

### Naming an animal from a photo
Take a photo of an animal, plant or coral, and the matching encyclopedia page
opens, or the closest matches show as picture cards. The browser shrinks the
photo and strips its location data before it's uploaded, and the photo is
never stored. A match only opens by itself when it's confident and clear, and
the visitor gets two seconds to cancel. Because each lookup costs money, there
are limits per member, per visitor and per day for the whole site, and the
feature sits behind a switch.
