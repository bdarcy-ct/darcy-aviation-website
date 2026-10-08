/* MCP smoke test: npx tsx scripts/mcp-smoketest.ts http://localhost:4320/mcp */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const url = process.argv[2] || 'http://localhost:3001/mcp';

function textOf(r: any): string {
  return (r.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n');
}

(async () => {
  const client = new Client({ name: 'darcy-smoketest', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  const info = client.getServerVersion();
  console.log('server:', JSON.stringify(info), '| instructions:', (client.getInstructions() || '').slice(0, 80) + '…');
  const tools = await client.listTools();
  console.log('tools (' + tools.tools.length + '):', tools.tools.map((t) => t.name + (t.annotations?.readOnlyHint ? '' : '!RW')).join(', '));
  const resources = await client.listResources();
  console.log('resources (' + resources.resources.length + '):', resources.resources.map((r) => r.uri).join(', '));
  const prompts = await client.listPrompts();
  console.log('prompts (' + prompts.prompts.length + '):', prompts.prompts.map((p) => p.name).join(', '));
  const calls: [string, Record<string, unknown>, RegExp][] = [
    ['get_booking_link', { item: 'NYC skyline tour' }, /flightcircle\.com\/shop\/97822f668fb9\/4000001849/],
    ['get_booking_link', { item: 'gift card' }, /4000001831/],
    ['list_experiences', {}, /Discovery Flight/],
    ['get_training_program', { program: 'instrument' }, /Instrument/],
    ['list_fleet', { query: 'N6475D' }, /N6475D/],
    ['list_instructors', { name: 'Kyndal' }, /Kyndal/],
    ['get_weather', { airports: 'Danbury', include_forecast: true }, /KDXR/],
    ['get_airport_info', { airport: 'KDXR' }, /08\/26/],
    ['decode_metar', { metar: 'KDXR 081453Z 29008KT 10SM CLR 18/06 A2984' }, /VFR/],
    ['far_quick_reference', { question: 'night passenger currency' }, /61\.57/],
    ['get_far_section', { section: '91.151' }, /30 minutes/],
    ['search_fars', { query: 'student pilot solo cross-country', part: '61' }, /61\.\d+/],
    ['get_sop', { topic: 'no show' }, /12 hours/],
    ['search_darcy_knowledge', { query: 'financing payment plans' }, /payment/],
    ['get_school_info', {}, /617-0645/],
    ['get_maintenance_services', {}, /Annual/],
  ];
  let fails = 0;
  for (const [name, args, expect] of calls) {
    const t0 = Date.now();
    const r: any = await client.callTool({ name, arguments: args });
    const text = textOf(r);
    const ok = !r.isError && expect.test(text) && r.structuredContent && typeof r.structuredContent === 'object';
    if (!ok) fails++;
    console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(24) + ' ' + String(Date.now() - t0).padStart(5) + 'ms  ' + text.replace(/\s+/g, ' ').slice(0, 110));
  }
  // Conversation through ask_darcy_copilot, carrying state like a real client.
  const first: any = await client.callTool({ name: 'ask_darcy_copilot', arguments: { message: 'How much is the West Point tour?' } });
  const state = first.structuredContent?.state;
  const second: any = await client.callTool({ name: 'ask_darcy_copilot', arguments: { message: 'yes', state } });
  const convoOk = /4000001848/.test(textOf(second));
  if (!convoOk) fails++;
  console.log((convoOk ? 'ok   ' : 'FAIL ') + 'ask_darcy_copilot convo  "How much is the West Point tour?" → "yes" → ' + textOf(second).replace(/\s+/g, ' ').slice(0, 120));
  const res: any = await client.readResource({ uri: 'darcy://experiences' });
  const resOk = /Discovery Flight/.test(res.contents?.[0]?.text || '');
  if (!resOk) fails++;
  console.log((resOk ? 'ok   ' : 'FAIL ') + 'readResource darcy://experiences ' + (res.contents?.[0]?.text || '').length + ' chars');
  const sop: any = await client.readResource({ uri: 'darcy://sop' });
  console.log('ok   readResource darcy://sop ' + (sop.contents?.[0]?.text || '').length + ' chars');
  const p: any = await client.getPrompt({ name: 'preflight_weather_check', arguments: { airport: 'KHPN' } });
  const pOk = /KHPN/.test(JSON.stringify(p.messages));
  if (!pOk) fails++;
  console.log((pOk ? 'ok   ' : 'FAIL ') + 'getPrompt preflight_weather_check → ' + JSON.stringify(p.messages[0].content.text).slice(0, 90));
  const bad: any = await client.callTool({ name: 'get_booking_link', arguments: {} }).catch((e: Error) => ({ isError: true, content: [{ type: 'text', text: e.message }] }));
  console.log((bad.isError ? 'ok   ' : 'FAIL ') + 'missing-arg validation → ' + textOf(bad).replace(/\s+/g, ' ').slice(0, 100));
  if (!bad.isError) fails++;
  await client.close();
  console.log(fails ? 'MCP SMOKE: ' + fails + ' failure(s)' : 'MCP SMOKE: all checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error('MCP SMOKE ERROR', e);
  process.exit(2);
});
