// stream.test.ts: the same answer, cut in every possible place, must sound the same.
// Run: npx tsx stream.test.ts

import { replySpeaker } from './stream';

let failures = 0;
const check = (cond: boolean, label: string) => {
  console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${label}`);
  if (!cond) failures++;
};

const speakAll = (pieces: string[]): string[] => {
  const spoken: string[] = [];
  const feed = replySpeaker((words) => spoken.push(words));
  pieces.forEach(feed);
  return spoken;
};

// Quotes, a newline, an accent, an emoji (two \u escapes) and a backslash.
const REPLY = 'She said "now".\nCaf\u00e9 job, C:\\work \ud83d\udd27 ok?';
const asciiJson = (value: unknown) =>
  JSON.stringify(value).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const ANSWER = asciiJson({ reply: REPLY, done: true });

console.log('cut anywhere');
let wrongCuts = 0;
for (let cut = 0; cut <= ANSWER.length; cut++) {
  if (speakAll([ANSWER.slice(0, cut), ANSWER.slice(cut)]).join('') !== REPLY) wrongCuts++;
}
check(wrongCuts === 0, `one cut in each of ${ANSWER.length + 1} places gives the same words`);
check(speakAll([...ANSWER]).join('') === REPLY, 'one character at a time gives the same words');

console.log('whole words');
const pieces = speakAll([...ANSWER]);
check(pieces.length > 1, 'speech starts before the answer is finished');
check(pieces.slice(0, -1).every((p) => p.endsWith(' ')), 'every piece but the last ends on a space');
check(speakAll(['{"reply":"Hel']).length === 0, 'half a word is held back');

console.log('only the reply');
check(speakAll(['{"reply":"Hi.","note":"never say this"}']).join('') === 'Hi.', 'later fields are not spoken');
check(
  speakAll([asciiJson({ note: 'he typed "reply": "x"', reply: 'Hi.' })]).join('') === 'Hi.',
  'the word reply inside another value is not mistaken for the key',
);
check(speakAll(['{"done":true}']).length === 0, 'no reply, no speech');

if (failures > 0) {
  console.log(`\n${failures} failed`);
  process.exit(1);
}
console.log('\nall passed');
