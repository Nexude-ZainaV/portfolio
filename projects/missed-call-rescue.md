# Missed-Call Rescue

A small business misses a call while its owner is on a ladder. The caller gets
a text within seconds, or is answered aloud, and is asked what they need. The
owner gets a summary with a call-back link, and finds every lead in a
dashboard.

Status: in development since November 2026. The call and text flow, voice
answering, the owner dashboard, and billing with guided set-up are built, and
compliance is built on a branch. Billing has run against Stripe's sandbox. No
real phone call has gone through it yet, so this page says what is tested and
what isn't.

My role: founder and engineer.

---

## Architecture

- Next.js 16, React 19 and strict TypeScript, with MySQL through Prisma.
- A second Node.js process holds one WebSocket per live call, so a deploy of
  the web app and a phone conversation don't share a fate.
- The rules are pure functions with no I/O: quiet hours, opt-out words, limits
  per caller, what a plan entitles a business to. Twilio, Stripe, email and the
  language model sit behind small gateways, so the whole product runs in tests
  with no accounts and no network.
- Owners sign in with a link that works once, for 15 minutes. There is no
  password to leak.

684 unit tests run on every check, and 127 more run against a real MySQL
database.

## Selected engineering problems

### Five faults that only showed up when the pieces met
The webhooks, the call server and the store each passed their own tests, with
the store as an in-memory stand-in. So I wrote a rehearsal: one command that
plays a whole phone call through the real webhooks, the real WebSocket server
and a real database, with the script standing in for the phone company.

That and a database suite found five faults. The same call delivered twice at
once failed on one delivery. Two writers to one conversation deadlocked, and
the loser's message was gone. A long detail was cut silently by one database
setup and would have been refused by another. The last two were about silence,
below. Each was fixed with a test that failed first.

### 1.2 seconds of silence before goodbye
On the rehearsal, the caller's last line waited for two texts and an email to
be sent before it was spoken. On a phone, that's long enough to think the line
dropped. The turn log said 18 ms, because it timed the first word when it was
written, not when it was sent. Both are fixed. The goodbye now goes out about 35 ms after it's ready, and the sending happens
while the caller hears it.

Replies are also spoken while they're still being written. The model answers
with a JSON object, and a small reader picks the reply out of it as it
streams, one whole word at a time.
Code: [`samples/spoken-reply-stream`](../samples/spoken-reply-stream)

### Paying twice, and being answered for free
Money has two failure modes, and a review of the billing code found both. Two
payment pages could be open at once for one business. And two readings of one
business's plan could be written out of order, which would leave a cancelled
business in service. Now there's one open payment page per business, and a
plan's state is always re-read from Stripe, both when Stripe sends a message
and once a day in case a message never arrives.

A late payment is still answered. Stripe retries a failed card for days, and a
caller with a burst pipe shouldn't be the one who pays for a declined card.

### Consent is a rule, not a setting
Texting strangers in the US has laws around it. Opt-out words are handled
before anything else reads the message. Nothing is sent at night: a text
written during quiet hours is queued, and the queue checks the clock again
before it sends. Until the phone companies approve a business, it sends no
text of any kind, and no caller is promised one. Conversations are deleted a
year after their last message.

### Breaking it on purpose
A test that passes proves little until you've seen it fail. For each phase I
removed the guards one at a time and ran the suite: 229 in billing and set-up,
116 in the dashboard. Every break failed a named test by the end. Along the
way, the ones that didn't showed me which tests were too loose, and one check
that protected nothing, which I deleted.

The dashboard and billing also got a scripted attack pass, an independent
review, and a walk through in a real browser. The browser found what no test had: the page policy
that protects the forms was also blocking the redirect to the payment page.

## Stack

Next.js, React, TypeScript, Node.js, WebSockets, MySQL, Prisma, Zod, Twilio,
Stripe, Resend, a language model API, Vitest.
