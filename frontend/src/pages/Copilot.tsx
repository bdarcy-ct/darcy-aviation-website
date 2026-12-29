import PageHeader from '../holiday/PageHeader';
import { useEffect, useState } from 'react';
import SEOHead from '../components/SEOHead';
import CopilotChat from '../components/copilot/CopilotChat';

interface ToolInfo {
  name: string;
  title: string;
  description: string;
}

const FEATURES = [
  { t: 'Books in one tap', d: 'Discovery Flights, scenic tours, the simulator and gift cards — Copilot hands you the exact Flight Circle checkout.' },
  { t: 'Live weather', d: 'Current METARs and TAFs for Danbury or any airport, decoded in plain English — with crosswind and density altitude.' },
  { t: 'Knows the FARs', d: 'Currency, medicals, VFR minimums, solo rules and more in plain English, with the official eCFR text one tap away.' },
  { t: 'Knows Darcy', d: 'Training programs, fleet, instructors, maintenance and the SOP, straight from this website so it’s always current.' },
  { t: 'Talk to it', d: 'Tap the headset for a hands-free voice conversation, or the mic to ask a single question. Works in Chrome, Edge and Safari.' },
];

function CopyBox({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => undefined);
  };
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="data-label">{label}</span>
        <button type="button" onClick={copy} className="font-mono text-[11px] uppercase tracking-wider text-gold hover:text-gold-light">
          {copied ? 'Copied ✓' : 'Copy'}
        </button>
      </div>
      <pre className={'mt-1.5 overflow-x-auto rounded-md border border-white/10 bg-navy-950/80 p-3 font-mono text-[12.5px] leading-relaxed text-slate-200 ' + (multiline ? 'whitespace-pre' : 'whitespace-pre-wrap break-all')}>
        {value}
      </pre>
    </div>
  );
}

export default function CopilotPage() {
  const origin = window.location.origin;
  const mcpUrl = origin + '/mcp';
  const [tools, setTools] = useState<ToolInfo[]>([]);

  useEffect(() => {
    fetch('/api/copilot/info')
      .then((r) => r.json())
      .then((d) => setTools(Array.isArray(d.tools) ? d.tools : []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (window.location.hash === '#connect') {
      const t = setTimeout(() => document.getElementById('connect')?.scrollIntoView({ behavior: 'smooth' }), 350);
      return () => clearTimeout(t);
    }
  }, []);

  const claudeCode = 'claude mcp add --transport http darcy-aviation ' + mcpUrl;
  const json = JSON.stringify({ mcpServers: { 'darcy-aviation': { url: mcpUrl } } }, null, 2);
  const curl = 'curl -X POST ' + origin + "/api/copilot/chat \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"message\": \"Book a discovery flight\"}'";

  return (
    <div className="pt-24">
      <SEOHead
        title="Darcy Copilot — AI Flight School Assistant"
        description="Ask Darcy Copilot about flight training, booking a Discovery Flight, live weather at Danbury (KDXR) and the FARs — by chat or voice. Also available as an MCP server for AI apps."
        path="/copilot"
      />
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <PageHeader>
          <div className="eyebrow">AI assistant · Voice · MCP</div>
          <h1 className="page-title">
            Meet Darcy <span className="text-gold">Copilot</span>
          </h1>
          <p className="section-subtitle">
            Your flight school co-pilot: book a flight, check the weather at Danbury, plan your training or get the FARs in plain English. Type, or just talk.
          </p>
        </PageHeader>
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_460px]">
          <div className="order-2 space-y-4 lg:order-1">
            {FEATURES.map((f, i) => (
              <div key={f.t} className="glass-card flex gap-4 p-5">
                <span className="pt-1 font-mono text-xs text-gold">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">{f.t}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">{f.d}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="order-1 lg:sticky lg:top-28 lg:order-2">
            <CopilotChat variant="page" />
          </div>
        </div>
      </section>

      <section id="connect" className="hairline mx-auto max-w-7xl scroll-mt-28 border-t px-4 py-16 sm:px-6 lg:px-8">
        <div className="eyebrow">For AI apps</div>
        <h2 className="section-title mt-5">Use Darcy Copilot in your AI app</h2>
        <p className="max-w-3xl leading-relaxed text-slate-400">
          Darcy Copilot is also an <strong className="text-white">MCP server</strong> (Model Context Protocol). Add it to Claude, ChatGPT, Cursor, VS Code or any MCP-capable
          assistant and it can look up Darcy’s programs and prices, hand out booking links, check live weather and quote the FARs. No sign-in needed — it’s read-only.
        </p>
        <div className="glass-card mt-8 p-5">
          <CopyBox label="MCP server URL (Streamable HTTP)" value={mcpUrl} />
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="glass-card p-5">
            <h3 className="font-display text-lg font-bold text-white">Claude, ChatGPT and other apps</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              In your assistant’s settings, add a <strong className="text-slate-200">custom connector</strong> (sometimes called an MCP server or app) and paste the URL above. Then ask
              things like “What does a Discovery Flight at Darcy cost?” or “Is Danbury VFR right now?”
            </p>
          </div>
          <div className="glass-card p-5">
            <h3 className="font-display text-lg font-bold text-white">Claude Code</h3>
            <CopyBox label="Terminal" value={claudeCode} />
          </div>
          <div className="glass-card p-5">
            <h3 className="font-display text-lg font-bold text-white">Cursor, VS Code, Windsurf…</h3>
            <CopyBox label="mcp.json" value={json} multiline />
          </div>
          <div className="glass-card p-5">
            <h3 className="font-display text-lg font-bold text-white">Plain HTTP API</h3>
            <CopyBox label="Chat endpoint" value={curl} multiline />
          </div>
        </div>
        {tools.length > 0 && (
          <div className="mt-12">
            <p className="data-label mb-4">{tools.length} tools · read-only</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((t) => (
                <div key={t.name} className="hairline rounded-lg border bg-white/[0.02] p-4">
                  <p className="font-mono text-xs text-gold">{t.name}</p>
                  <p className="mt-1 text-sm font-semibold text-white">{t.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-400">{t.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
