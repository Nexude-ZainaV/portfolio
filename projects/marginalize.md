# Marginalize

A free ad blocker for Chrome, built on Manifest V3. It blocks ads and
trackers, clears sidebar clutter, and stops pages from opening pop-unders when
you click.

Status: version 0.4.0, pre-release. It isn't on the Chrome Web Store yet. More
at [nexudeit.com/marginalize](https://nexudeit.com/marginalize).

My role: designer and engineer.

---

## Architecture

- Plain JavaScript with no dependencies and no build step. What you read is
  what runs.
- Blocking uses Chrome's declarative rules. A parser turns public filter lists
  into those rules, inside Chrome's cap of about 30,000.
- Site fixes that go stale in days live in a data file that updates by itself.
  It's data only: a validator accepts selectors, names and filter lines, and
  refuses anything that looks like code. A test enforces the store's rule
  against remotely hosted code.
- 84 tests run on Node's built-in test runner.

## Selected engineering problems

### The video that froze when the ad ended
During an ad on a live stream, the extension switches the player to a clean
copy of the same stream, then switches back. Switching over worked. Switching
back froze the player, and the reload that followed drew a second ad.

Each copy numbers its video segments on its own. The page's stream started at
0 and the backup at 1,812. Going forward didn't bother the player, but coming
back looked like a jump 1,800 segments into the past. The fix renumbers the
backup so it continues the page's count, and keeps one offset for the whole
switch. On the 11 real ads I watched afterwards, the stream came back every
time, and 9 of the 11 ran without a freeze.

I could only find this with real ads. The site served none to a hidden test
browser, so I wrote a probe that opens a visible window on live channels and
records what the player was actually given.

### Blocking that quietly got weaker
An audit turned up failures that never showed an error. One failed download
rebuilt the rules without that whole list. Any error from Chrome was treated
as "over the limit", so the rules were trimmed to nothing and the update was
marked as done. And filter options the parser didn't know were ignored, which
made those rules broader: one line meant for pop-ups blocked a site's icons
everywhere.

Now a failed update keeps the rules that were already working, and a line the
parser doesn't fully understand is dropped instead of guessed at.

### A privacy notice that has to match the code
Checking every document against the code, I found the code sending more than
the documents said. A feature that skips sponsored parts of videos was sending
the full video ID. It now sends four characters of a hash, so the service
can't tell exactly which video was watched, and the documents say exactly that. I also
removed a permission the extension had stopped using.

### Settings you could only use with a mouse
The 14 switches on the settings page were styled `<div>`s. They looked right
and did nothing for a keyboard or a screen reader. They're real buttons with a
switch role now, and a test keeps them that way.

## Stack

JavaScript, Chrome Manifest V3 (service worker, declarativeNetRequest, content
scripts), HTML, CSS, Node's test runner.
