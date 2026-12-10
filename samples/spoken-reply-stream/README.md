# Spoken reply stream

On a web page, waiting a second for an answer is fine. On a phone call, a
second of silence sounds like the line dropped.

In [Missed-Call Rescue](../../projects/missed-call-rescue.md), a language model
answers each caller with one JSON object: the reply to say out loud, plus the
details it has collected. Parsing needs the whole object, so the simple version
stays silent until the last bracket arrives. This reads the reply out of the
JSON while it's still streaming and hands it to text-to-speech.

## Run it

From this folder:

```bash
npx tsx stream.test.ts
```

## What to look at

`stream.ts` is a small state machine: look for the key, read the string, stop.
The care is in the edges. A piece can end in the middle of an escape like
`é`, so an unfinished escape waits for the next piece. And speech gets
whole words only, because half a word is pronounced as a different word.

It reads one field and trusts nothing else. The finished object is still parsed
and validated as a whole before anything is saved.

`stream.test.ts` doesn't pick a few likely places to cut the text. It cuts the
same answer in every possible place, then feeds it one character at a time, and
expects the same words every time.

Extracted from my own code and generalised; names and context are simplified.
