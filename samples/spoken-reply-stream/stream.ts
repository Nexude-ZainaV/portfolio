// stream.ts: speaks a reply while the JSON around it is still arriving.
// Test: npx tsx stream.test.ts
// On a phone call, waiting for the whole answer is silence. The answer is one
// JSON object whose "reply" comes first, so this reads the reply out of it as it
// streams. The finished object is still parsed and validated by the caller.

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' };
const UNICODE_ESCAPE_CHARS = 6; // \uXXXX

/**
 * Returns a feeder for the raw JSON text, in pieces of any size.
 * `speak` gets the reply's words in order, never half a word.
 */
export function replySpeaker(speak: (words: string) => void): (jsonPiece: string) => void {
  let unread = ''; // raw JSON not consumed yet
  let unspoken = ''; // decoded text whose last word may not be finished
  let state: 'seeking' | 'reading' | 'done' = 'seeking';

  return (jsonPiece) => {
    if (state === 'done') return;
    unread += jsonPiece;

    if (state === 'seeking') {
      // A quote inside another field's value is always escaped, so this only
      // matches the real key.
      const key = /"reply"\s*:\s*"/.exec(unread);
      if (!key) return;
      unread = unread.slice(key.index + key[0].length);
      state = 'reading';
    }

    let at = 0;
    while (at < unread.length) {
      const char = unread[at]!;
      if (char === '"') {
        state = 'done';
        break;
      }
      if (char !== '\\') {
        unspoken += char;
        at += 1;
        continue;
      }
      const escaped = unread[at + 1];
      if (escaped === undefined) break; // the escape is split in two: wait for the rest
      if (escaped === 'u') {
        if (unread.length < at + UNICODE_ESCAPE_CHARS) break;
        unspoken += String.fromCharCode(
          Number.parseInt(unread.slice(at + 2, at + UNICODE_ESCAPE_CHARS), 16),
        );
        at += UNICODE_ESCAPE_CHARS;
      } else {
        unspoken += ESCAPES[escaped] ?? escaped;
        at += 2;
      }
    }
    unread = state === 'done' ? '' : unread.slice(at);

    const ready = state === 'done' ? unspoken.length : unspoken.lastIndexOf(' ') + 1;
    if (ready > 0) {
      speak(unspoken.slice(0, ready));
      unspoken = unspoken.slice(ready);
    }
  };
}
