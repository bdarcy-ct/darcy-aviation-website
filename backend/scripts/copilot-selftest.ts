/* Darcy Copilot self-test: npx tsx scripts/copilot-selftest.ts [--far]
 * Runs a question bank through the local (keyless) engine and, with --far, checks every
 * FAR quick-reference "verify" phrase against the live eCFR text. */
import { chat } from '../src/agent/chat';
import { AgentReply, AgentState } from '../src/agent/types';
import { FAR_QUICK } from '../src/agent/farQuick';
import { getFarSection } from '../src/agent/ecfr';

interface Case {
  q: string | string[];
  intent?: RegExp;
  text?: RegExp;
  card?: RegExp;
  url?: RegExp;
}

const BOOK = /flightcircle\.com\/shop\/97822f668fb9\/\d+/;

const CASES: Case[] = [
  { q: 'hi', intent: /greeting/ },
  { q: 'Book a Discovery Flight', intent: /^book$/, url: /4000001759/ },
  // Tours switched off in the CMS (Dec 2026) are named as unavailable, with what is on sale instead
  { q: 'I want to book the NYC tour for my wife', intent: /^book-menu$/, text: /isn’t offering the \*\*NYC Skyline Tour\*\* right now[\s\S]*Discovery Flight/ },
  { q: ['Tell me about the Discovery Flight', 'Book the city lights night tour'], intent: /^book-menu$/, text: /isn’t offering the \*\*City Lights Night Tour\*\*/ },
  { q: 'How much is the West Point tour?', intent: /price/, text: /isn’t offering the \*\*West Point & Hudson River Tour\*\* right now[\s\S]*Candlewood Lake Discovery Flight/ },
  { q: 'Tell me about the NYC skyline tour', intent: /experiences/, text: /isn’t offering the \*\*NYC Skyline Tour\*\*/ },
  { q: 'Do you have night tours over New York?', intent: /experiences/, text: /isn’t offering the \*\*City Lights Night Tour\*\* right now/ },
  { q: ['Tell me about the Candlewood Lake tour', 'sure'], intent: /^book$/, url: /4000001846/ },
  { q: 'Do you sell gift cards?', intent: /gift/, url: /4000001831/ },
  { q: 'Can I buy the city lights tour as a gift?', intent: /gift/, text: /isn’t offering the \*\*City Lights Night Tour\*\*/, url: /4000001831/ },
  { q: 'Can I buy the Candlewood Lake tour as a gift?', intent: /gift/, url: /4000001846/ },
  { q: 'How much is the simulator?', intent: /price/, text: /\$199/ },
  { q: 'Book the Cirrus Discovery Flight', intent: /^book$/, url: /4000035073/ },
  { q: 'How much is the Cirrus Discovery Flight?', intent: /price/, text: /Cirrus Discovery Flight\*\* is \*\*\$399/ },
  { q: 'How much is a Discovery Flight?', intent: /price/, text: /\$299/ },
  { q: 'What experiences do you offer?', intent: /experiences/, text: /Discovery Flight/ },
  { q: 'Something special for our anniversary', intent: /experience/, text: /Candlewood Lake Discovery Flight/ },
  { q: 'Tell me about the Candlewood Lake Discovery Flight', intent: /experience/, text: /Candlewood Lake Discovery Flight\*\* — \$339/, url: /4000001846/ },
  { q: 'Which tours are good for a family with kids?', intent: /experience/, text: /Candlewood Lake Discovery Flight\*\* is a favorite/ },
  { q: 'How do I become a pilot?', intent: /roadmap/, text: /Discovery Flight/ },
  { q: ['How do I become a pilot?', 'yes please'], intent: /^book$/, url: /4000001759/ },
  { q: 'How much does a private pilot license cost?', intent: /price/, text: /\$12,000/ },
  { q: 'How long does instrument training take?', intent: /program/, text: /month/i },
  { q: 'Tell me about the multi-engine rating', intent: /program/ },
  { q: 'Private pilot requirements', intent: /far/, text: /40 hours/ },
  { q: 'When can I solo?', intent: /far/, text: /90 days/ },
  { q: 'Can I carry passengers as a student pilot?', intent: /far/, text: /may \*\*not\*\* carry passengers|not\*\* carry/ },
  { q: 'What are the VFR weather minimums?', intent: /far/, text: /3 SM/ },
  { q: 'How much fuel do I need for a night VFR flight?', intent: /far/, text: /45 (more )?minutes/ },
  { q: 'Passenger currency', intent: /far/, text: /90 days/ },
  { q: 'How long is a third class medical good for?', intent: /far/, text: /60 calendar months/ },
  { q: 'Do I need a medical?', intent: /topic/, text: /MedXPress/ },
  { q: 'Can I drink a beer the night before flying?', intent: /far/, text: /8 hours/ },
  { q: 'What does 91.103 say?', intent: /far-section/, text: /91\.103/ },
  { q: 'show me FAR 61.57', intent: /far-section/, text: /61\.57/ },
  { q: ['VFR fuel requirements', 'show the official text'], intent: /far-section/, text: /91\.151/ },
  { q: 'What is the right of way rule for converging aircraft?', intent: /far/, text: /right/ },
  { q: "What's the weather at Danbury?", intent: /weather/, text: /KDXR/ },
  { q: 'Can I fly today?', intent: /weather/, text: /SOP/ },
  { q: 'Is White Plains VFR right now?', intent: /weather/, text: /KHPN/ },
  { q: 'TAF for Danbury', intent: /weather/, text: /KHPN|KBDR/ },
  { q: ['Weather at Danbury', 'yes'], intent: /weather/, text: /Forecast/ },
  { q: 'Crosswind at Danbury', intent: /weather/ },
  { q: 'Density altitude at Danbury', intent: /weather/, text: /Density altitude/ },
  { q: 'Decode KDXR 081453Z 29008KT 10SM CLR 18/06 A2984', intent: /decode/, text: /290° at 8 kt/ },
  { q: 'Danbury airport info', intent: /airport/, text: /08\/26|17\/35/ },
  { q: "What's a METAR?", intent: /topic/, text: /airport weather observation/ },
  { q: 'What is density altitude?', intent: /topic/ },
  { q: 'How do planes fly?', intent: /topic/, text: /lift/ },
  { q: 'Cessna vs Piper?', intent: /topic/ },
  { q: 'Is it legal to fly over NYC?', intent: /topic/, text: /Hudson/ },
  { q: 'Spell N9426E', intent: /phonetic/, text: /November Niner Four Two Six Echo/ },
  { q: 'Tell me about the fleet', intent: /fleet/, text: /N6475D|N121MS/ },
  { q: 'Tell me about N6475D', intent: /aircraft/, card: /aircraft/ },
  { q: 'What Pipers do you have?', intent: /aircraft/, text: /PA-28/ },
  { q: 'Do you rent planes?', intent: /rental/ },
  { q: 'Who are the instructors?', intent: /team/, text: /Brent Darcy/ },
  { q: 'Who is Jared?', intent: /instructor/, text: /Jared Russo/ },
  { q: 'Do you do annual inspections?', intent: /maintenance/, text: /Annual/ },
  { q: 'How do I schedule maintenance?', intent: /maintenance/ },
  { q: 'What are your hours?', intent: /contact/, text: /9AM/ },
  { q: 'Where are you located?', intent: /contact/, text: /Wallingford/ },
  { q: "What's the no-show policy?", intent: /sop/, text: /12 hours/ },
  { q: 'Do you offer financing?', intent: /faq|payment/, text: /payment/ },
  { q: 'Can we fly in the rain?', intent: /weather-policy/ },
  { q: "What's VFR?", intent: /topic/ },
  { q: 'What if it rains on my discovery flight?', intent: /weather-policy/, text: /reschedule/ },
  { q: "What's the crosswind limit for students?", intent: /wind-limits/ },
  { q: 'Can I bring a friend on the discovery flight?', intent: /passengers/ },
  { q: 'Do you take credit cards?', intent: /payment/ },
  { q: 'Do I need glasses to fly?', intent: /medical/ },
  { q: 'Will I get airsick?', intent: /nerves/ },
  { q: 'Can you work on my Bonanza?', intent: /maintenance/ },
  { q: 'My wife wants to surprise me with a flight', intent: /gift/ },
  { q: 'Do you train sport pilots?', intent: /topic/, text: /sport pilot/i },
  { q: 'How fast does a 172 go?', intent: /aircraft-specs/, text: /124/ },
  { q: 'Can I become an airline pilot at Darcy?', intent: /career/ },
  { q: 'Can I fly a drone?', intent: /not-offered/ },
  { q: 'Where do I park?', intent: /parking/ },
  { q: 'Who is the owner?', intent: /owner/, text: /Brent Darcy/ },
  { q: 'Spell my name John', intent: /phonetic/, text: /Juliett Oscar Hotel November/ },
  { q: 'Can my 10 year old fly the plane?', intent: /age/, text: /12 years old/ },
  { q: 'Can my 13 year old do the discovery flight?', intent: /age/, text: /Yes!/ },
  { q: 'Do you do helicopter tours?', intent: /not-offered/ },
  { q: 'How old do you have to be to fly solo?', intent: /age|faq|far/, text: /16/ },
  { q: 'Reviews', intent: /reviews/ },
  { q: 'Where is the weight and balance calculator?', intent: /site/, text: /\/wb/ },
  { q: 'Tell me a joke', intent: /joke/ },
  { q: ['Tell me a joke', 'another one'], intent: /joke/ },
  { q: 'Fun fact', intent: /fact/ },
  { q: 'thanks!', intent: /thanks/ },
  { q: 'Who are you?', intent: /about-bot/ },
  { q: 'What can you do?', intent: /help/ },
  { q: 'ok', intent: /ack/ },
  { q: 'What is the meaning of life?', intent: /unknown/ },
  { q: 'Can I bring my dog on the discovery flight?', intent: /./ },
  { q: 'yo whats good, can i go flying this weekend', intent: /weather/ },
  { q: 'What do I need to bring to my first lesson?', intent: /topic/, text: /photo ID/ },
  { q: 'I am 15, can I start training?', intent: /age/, text: /solo at 16/ },
  { q: 'Am I too old to learn to fly at 62?', intent: /age/, text: /no upper age limit/ },
  { q: 'My son is 13, can he take lessons?', intent: /age/ },
  { q: 'Is the Redbird sim FAA approved?', intent: /./, text: /AATD|Redbird/ },
  { q: 'What is 121.5?', intent: /./ },
  { q: 'how much is it to rent a 172', intent: /price|rental/ },
];

function flat(r: AgentReply): string {
  return r.reply + '\n' + r.cards.map((c) => [c.title, c.subtitle, c.body, (c.fields || []).map((f) => f.label + ' ' + f.value).join(' '), (c.bullets || []).join(' '), (c.actions || []).map((a) => a.href).join(' '), c.footnote].join(' ')).join('\n');
}

async function runCases(): Promise<number> {
  let fails = 0;
  for (const c of CASES) {
    const turns = Array.isArray(c.q) ? c.q : [c.q];
    let state: AgentState = {};
    let r: AgentReply | null = null;
    const t0 = Date.now();
    for (const msg of turns) {
      r = await chat({ message: msg, state });
      state = r.state;
    }
    if (!r) continue;
    const all = flat(r);
    const urls = r.cards.flatMap((x) => (x.actions || []).map((a) => a.href)).join(' ');
    const problems: string[] = [];
    if (c.intent && !c.intent.test(r.intent || '')) problems.push('intent=' + r.intent);
    if (c.text && !c.text.test(all)) problems.push('missing ' + c.text);
    if (c.card && !r.cards.some((x) => c.card!.test(x.kind))) problems.push('no card ' + c.card);
    if (c.url && !c.url.test(urls)) problems.push('no url ' + c.url);
    if (problems.length) fails++;
    const label = turns.join(' → ');
    console.log(
      (problems.length ? 'FAIL ' : 'ok   ') + label.padEnd(58).slice(0, 58) + ' | ' + (r.intent || '').padEnd(12) + ' | ' +
        r.reply.replace(/\s+/g, ' ').slice(0, 90) + ' | cards:' + r.cards.map((x) => x.kind).join(',') + ' | ' + (Date.now() - t0) + 'ms' +
        (problems.length ? '\n     !! ' + problems.join('; ') : ''),
    );
  }
  console.log('\nCASES: ' + (CASES.length - fails) + '/' + CASES.length + ' passed');
  return fails;
}

async function verifyFars(): Promise<number> {
  let bad = 0;
  let checked = 0;
  for (const ref of FAR_QUICK) {
    for (const v of ref.verify || []) {
      const [sec, phrase] = v.includes('|') ? v.split('|') : [ref.sections[0], v];
      checked++;
      try {
        const s = await getFarSection(sec);
        const hay = s ? s.text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').toLowerCase() : '';
        if (!s) {
          bad++;
          console.log('FAR MISSING section ' + sec + ' (' + ref.id + ')');
        } else if (!hay.includes(phrase.toLowerCase())) {
          bad++;
          console.log('FAR PHRASE NOT FOUND: ' + ref.id + ' § ' + sec + ' "' + phrase + '"');
        }
      } catch (e) {
        bad++;
        console.log('FAR FETCH ERROR ' + sec + ': ' + (e as Error).message);
      }
    }
  }
  console.log('FAR VERIFY: ' + (checked - bad) + '/' + checked + ' phrases found in the official eCFR text');
  return bad;
}

(async () => {
  const fails = await runCases();
  const farBad = process.argv.includes('--far') ? await verifyFars() : 0;
  process.exit(fails || farBad ? 1 : 0);
})();
