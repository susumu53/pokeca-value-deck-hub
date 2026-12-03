import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BROWSER_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findHeadlessBrowser() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Headless browser not found (Edge or Chrome required).');
}

function buildPageHtml({ accent, accentSoft, glow, badge, svgArtwork }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 720px;
    overflow: hidden;
    background: #070d19;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 720px;
    background:
      radial-gradient(circle at 22% 24%, ${glow}, transparent 48%),
      radial-gradient(circle at 80% 76%, rgba(245, 158, 11, 0.22), transparent 52%),
      linear-gradient(135deg, #091120 0%, #0f172a 52%, #182338 100%);
    overflow: hidden;
  }
  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at center, black 45%, transparent 92%);
  }
  .frame {
    position: absolute;
    inset: 28px;
    border-radius: 20px;
    border: 1.5px solid rgba(251, 191, 36, 0.28);
    box-shadow: inset 0 0 60px rgba(15, 23, 42, 0.75);
  }
  .badge {
    position: absolute;
    top: 52px;
    left: 60px;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 22px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1.5px solid ${accent};
    color: #f8fafc;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.14em;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${accent};
    box-shadow: 0 0 12px ${accent};
  }
  .tag-right {
    position: absolute;
    top: 56px;
    right: 64px;
    color: #fbbf24;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.16em;
    opacity: 0.88;
  }
  .art {
    position: absolute;
    inset: 0;
  }
  .bottom-accent {
    position: absolute;
    left: 60px;
    right: 60px;
    bottom: 48px;
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(90deg, ${accent}, #fbbf24, ${accentSoft});
    opacity: 0.85;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid"></div>
    <div class="frame"></div>
    <div class="badge"><span class="dot"></span><span>${badge}</span></div>
    <div class="tag-right">TCG ASSET ANALYTICS</div>
    <div class="art">${svgArtwork}</div>
    <div class="bottom-accent"></div>
  </div>
</body>
</html>`;
}

const THUMBNAIL_SPECS = [
  {
    name: 'spread-exit',
    badge: 'SPREAD & EXIT',
    accent: '#10b981',
    accentSoft: '#34d399',
    glow: 'rgba(16, 185, 129, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="goldBar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#059669"/>
          </linearGradient>
          <linearGradient id="cardSlate" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <!-- Balance Scale Pivot -->
        <line x1="640" y1="160" x2="640" y2="560" stroke="url(#goldBar)" stroke-width="10" stroke-linecap="round"/>
        <polygon points="575,585 705,585 675,550 605,550" fill="url(#goldBar)"/>
        <line x1="330" y1="265" x2="950" y2="215" stroke="url(#goldBar)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="640" cy="240" r="18" fill="#0f172a" stroke="#fbbf24" stroke-width="5"/>
        <!-- Left Pan: BUY / BID -->
        <line x1="330" y1="265" x2="275" y2="415" stroke="#94a3b8" stroke-width="2.5"/>
        <line x1="330" y1="265" x2="385" y2="415" stroke="#94a3b8" stroke-width="2.5"/>
        <rect x="230" y="340" width="200" height="230" rx="16" fill="url(#cardSlate)" stroke="#10b981" stroke-width="3"/>
        <rect x="255" y="370" width="150" height="90" rx="10" fill="rgba(16,185,129,0.14)" stroke="rgba(52,211,153,0.45)" stroke-width="1.5"/>
        <rect x="265" y="485" width="40" height="60" rx="6" fill="url(#emeraldGrad)"/>
        <rect x="315" y="455" width="40" height="90" rx="6" fill="url(#emeraldGrad)"/>
        <rect x="365" y="425" width="40" height="120" rx="6" fill="url(#emeraldGrad)"/>
        <text x="330" y="422" text-anchor="middle" fill="#6ee7b7" font-size="24" font-weight="800" font-family="Segoe UI, sans-serif">BID</text>
        <!-- Right Pan: SELL / ASK -->
        <line x1="950" y1="215" x2="895" y2="365" stroke="#94a3b8" stroke-width="2.5"/>
        <line x1="950" y1="215" x2="1005" y2="365" stroke="#94a3b8" stroke-width="2.5"/>
        <rect x="850" y="290" width="200" height="230" rx="16" fill="url(#cardSlate)" stroke="#f59e0b" stroke-width="3"/>
        <rect x="875" y="320" width="150" height="90" rx="10" fill="rgba(245,158,11,0.14)" stroke="rgba(251,191,36,0.5)" stroke-width="1.5"/>
        <rect x="885" y="420" width="40" height="75" rx="6" fill="url(#goldBar)"/>
        <rect x="935" y="395" width="40" height="100" rx="6" fill="url(#goldBar)"/>
        <rect x="985" y="370" width="40" height="125" rx="6" fill="url(#goldBar)"/>
        <text x="950" y="372" text-anchor="middle" fill="#fde68a" font-size="24" font-weight="800" font-family="Segoe UI, sans-serif">ASK</text>
        <!-- Center Spread Gauge -->
        <rect x="525" y="370" width="230" height="92" rx="14" fill="rgba(15,23,42,0.94)" stroke="#34d399" stroke-width="2.5"/>
        <path d="M555 426 L615 405 L665 418 L725 388" fill="none" stroke="#34d399" stroke-width="4" stroke-linecap="round"/>
        <circle cx="725" cy="388" r="6" fill="#fbbf24"/>
        <text x="640" y="448" text-anchor="middle" fill="#cbd5e1" font-size="16" font-weight="700" letter-spacing="2" font-family="Segoe UI, sans-serif">EXIT RATIO</text>
      </svg>
    `,
  },
  {
    name: 'deck-cost-analysis',
    badge: 'DECK COST',
    accent: '#06b6d4',
    accentSoft: '#38bdf8',
    glow: 'rgba(6, 182, 212, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cyanGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
          <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde68a"/><stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <!-- Organized Blank Metallic Card Grid (Left) -->
        <g transform="translate(110, 155)">
          <rect x="0" y="0" width="145" height="205" rx="14" fill="#132238" stroke="url(#cyanGlow)" stroke-width="2.5"/>
          <rect x="14" y="14" width="117" height="105" rx="8" fill="rgba(34,211,238,0.12)" stroke="rgba(56,189,248,0.35)"/>
          <line x1="22" y1="142" x2="120" y2="142" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
          <line x1="22" y1="164" x2="92" y2="164" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>

          <rect x="170" y="0" width="145" height="205" rx="14" fill="#132238" stroke="url(#goldEdge)" stroke-width="2.5"/>
          <rect x="184" y="14" width="117" height="105" rx="8" fill="rgba(245,158,11,0.14)" stroke="rgba(251,191,36,0.4)"/>
          <line x1="192" y1="142" x2="290" y2="142" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
          <line x1="192" y1="164" x2="262" y2="164" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>

          <rect x="340" y="0" width="145" height="205" rx="14" fill="#132238" stroke="url(#cyanGlow)" stroke-width="2.5"/>
          <rect x="354" y="14" width="117" height="105" rx="8" fill="rgba(34,211,238,0.12)" stroke="rgba(56,189,248,0.35)"/>
          <line x1="362" y1="142" x2="460" y2="142" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
          <line x1="362" y1="164" x2="432" y2="164" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>

          <rect x="85" y="230" width="145" height="205" rx="14" fill="#132238" stroke="url(#cyanGlow)" stroke-width="2.5"/>
          <rect x="99" y="244" width="117" height="105" rx="8" fill="rgba(34,211,238,0.12)" stroke="rgba(56,189,248,0.35)"/>
          <line x1="107" y1="372" x2="205" y2="372" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
          <line x1="107" y1="394" x2="177" y2="394" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>

          <rect x="255" y="230" width="145" height="205" rx="14" fill="#132238" stroke="url(#goldEdge)" stroke-width="2.5"/>
          <rect x="269" y="244" width="117" height="105" rx="8" fill="rgba(245,158,11,0.14)" stroke="rgba(251,191,36,0.4)"/>
          <line x1="277" y1="372" x2="375" y2="372" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
          <line x1="277" y1="394" x2="347" y2="394" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
        </g>
        <!-- Cost Breakdown Panel (Right) -->
        <rect x="655" y="155" width="515" height="435" rx="22" fill="rgba(15,23,42,0.88)" stroke="rgba(56,189,248,0.45)" stroke-width="2.5"/>
        <text x="695" y="210" fill="#38bdf8" font-size="20" font-weight="800" letter-spacing="2" font-family="Segoe UI, sans-serif">60-CARD BUILD BUDGET</text>
        <!-- Horizontal Cost Comparison Bars -->
        <rect x="695" y="245" width="430" height="36" rx="8" fill="#1e293b"/>
        <rect x="695" y="245" width="365" height="36" rx="8" fill="url(#goldEdge)"/>
        <rect x="695" y="310" width="430" height="36" rx="8" fill="#1e293b"/>
        <rect x="695" y="310" width="285" height="36" rx="8" fill="url(#cyanGlow)"/>
        <rect x="695" y="375" width="430" height="36" rx="8" fill="#1e293b"/>
        <rect x="695" y="375" width="210" height="36" rx="8" fill="url(#cyanGlow)"/>
        <rect x="695" y="440" width="430" height="36" rx="8" fill="#1e293b"/>
        <rect x="695" y="440" width="145" height="36" rx="8" fill="#38bdf8"/>
        <!-- Mini Trend Line -->
        <path d="M695 545 L780 520 L865 535 L955 505 L1045 512 L1120 492" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
        <circle cx="1120" cy="492" r="7" fill="#22d3ee"/>
      </svg>
    `,
  },
  {
    name: 'card-valuation',
    badge: 'VALUATION',
    accent: '#818cf8',
    accentSoft: '#a5b4fc',
    glow: 'rgba(129, 140, 248, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="holoCard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#312e81"/><stop offset="50%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
        </defs>
        <!-- Blueprint Blank Card Silhouette -->
        <rect x="140" y="150" width="320" height="450" rx="22" fill="url(#holoCard)" stroke="url(#goldTrim)" stroke-width="4"/>
        <rect x="165" y="178" width="270" height="215" rx="14" fill="rgba(129,140,248,0.14)" stroke="#818cf8" stroke-width="2" stroke-dasharray="8 6"/>
        <polygon points="300,215 355,285 300,355 245,285" fill="none" stroke="#fbbf24" stroke-width="3"/>
        <circle cx="300" cy="285" r="24" fill="rgba(251,191,36,0.22)" stroke="#fde68a" stroke-width="2"/>
        <line x1="175" y1="432" x2="415" y2="432" stroke="#a5b4fc" stroke-width="8" stroke-linecap="round"/>
        <line x1="175" y1="468" x2="365" y2="468" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
        <line x1="175" y1="504" x2="310" y2="504" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
        <rect x="175" y="540" width="120" height="32" rx="16" fill="rgba(245,158,11,0.25)" stroke="#fbbf24" stroke-width="1.5"/>
        <!-- Loupe / Magnifying Lens Overlay -->
        <circle cx="430" cy="335" r="108" fill="rgba(15,23,42,0.72)" stroke="url(#goldTrim)" stroke-width="7"/>
        <circle cx="430" cy="335" r="88" fill="rgba(129,140,248,0.14)" stroke="#a5b4fc" stroke-width="2"/>
        <line x1="506" y1="412" x2="575" y2="482" stroke="url(#goldTrim)" stroke-width="16" stroke-linecap="round"/>
        <path d="M372 352 L405 325 L438 338 L482 295" fill="none" stroke="#34d399" stroke-width="5" stroke-linecap="round"/>
        <!-- Valuation Chart Panel (Right) -->
        <rect x="610" y="150" width="555" height="450" rx="22" fill="rgba(15,23,42,0.88)" stroke="rgba(129,140,248,0.45)" stroke-width="2.5"/>
        <path d="M660 490 C740 480, 770 390, 845 385 C920 380, 960 285, 1110 235" fill="none" stroke="url(#goldTrim)" stroke-width="6" stroke-linecap="round"/>
        <path d="M660 490 C740 480, 770 390, 845 385 C920 380, 960 285, 1110 235 L1110 530 L660 530 Z" fill="rgba(129,140,248,0.16)"/>
        <circle cx="845" cy="385" r="9" fill="#818cf8" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="1110" cy="235" r="11" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
        <text x="660" y="210" fill="#a5b4fc" font-size="20" font-weight="800" letter-spacing="2" font-family="Segoe UI, sans-serif">INTRINSIC VALUE CURVE</text>
      </svg>
    `,
  },
  {
    name: 'asset-history',
    badge: 'ASSET ARCHIVE',
    accent: '#f59e0b',
    accentSoft: '#fbbf24',
    glow: 'rgba(245, 158, 11, 0.30)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bronzeGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef3c7"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
        </defs>
        <!-- Vault Concentric Rings -->
        <circle cx="380" cy="380" r="215" fill="rgba(15,23,42,0.85)" stroke="url(#bronzeGold)" stroke-width="5"/>
        <circle cx="380" cy="380" r="175" fill="none" stroke="rgba(251,191,36,0.35)" stroke-width="2.5" stroke-dasharray="14 10"/>
        <circle cx="380" cy="380" r="125" fill="rgba(245,158,11,0.08)" stroke="#f59e0b" stroke-width="2"/>
        <!-- Blank Framed Heritage Card Inside Vault -->
        <rect x="305" y="275" width="150" height="210" rx="14" fill="#1e293b" stroke="url(#bronzeGold)" stroke-width="4"/>
        <rect x="323" y="295" width="114" height="95" rx="8" fill="rgba(245,158,11,0.16)" stroke="#fbbf24" stroke-width="1.5"/>
        <polygon points="380,315 408,342 380,370 352,342" fill="url(#bronzeGold)"/>
        <line x1="328" y1="420" x2="432" y2="420" stroke="#fde68a" stroke-width="6" stroke-linecap="round"/>
        <line x1="328" y1="446" x2="404" y2="446" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
        <!-- Era Timeline (Right) -->
        <rect x="650" y="155" width="515" height="445" rx="22" fill="rgba(15,23,42,0.88)" stroke="rgba(245,158,11,0.45)" stroke-width="2.5"/>
        <line x1="710" y1="510" x2="1115" y2="510" stroke="#475569" stroke-width="3"/>
        <path d="M710 495 L805 455 L905 390 L1005 305 L1105 225" fill="none" stroke="url(#bronzeGold)" stroke-width="6" stroke-linecap="round"/>
        <circle cx="710" cy="495" r="10" fill="#f59e0b"/>
        <circle cx="805" cy="455" r="10" fill="#f59e0b"/>
        <circle cx="905" cy="390" r="10" fill="#fbbf24"/>
        <circle cx="1005" cy="305" r="11" fill="#fde68a"/>
        <circle cx="1105" cy="225" r="13" fill="#ffffff" stroke="#f59e0b" stroke-width="4"/>
        <text x="695" y="210" fill="#fbbf24" font-size="20" font-weight="800" letter-spacing="2" font-family="Segoe UI, sans-serif">HISTORICAL MILESTONES</text>
        <text x="710" y="548" fill="#94a3b8" font-size="16" font-weight="700" font-family="Segoe UI, sans-serif">ERA 1</text>
        <text x="885" y="548" fill="#94a3b8" font-size="16" font-weight="700" font-family="Segoe UI, sans-serif">ERA 3</text>
        <text x="1065" y="548" fill="#fde68a" font-size="16" font-weight="700" font-family="Segoe UI, sans-serif">NOW</text>
      </svg>
    `,
  },
  {
    name: 'daily-market',
    badge: 'MARKET REPORT',
    accent: '#3b82f6',
    accentSoft: '#60a5fa',
    glow: 'rgba(59, 130, 246, 0.30)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
          <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#38bdf8"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#34d399"/>
          </linearGradient>
        </defs>
        <!-- Market Dashboard Panel -->
        <rect x="95" y="150" width="1090" height="450" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(96,165,250,0.45)" stroke-width="2.5"/>
        <!-- Candlesticks -->
        <g stroke="#60a5fa" stroke-width="3">
          <line x1="190" y1="360" x2="190" y2="510"/><rect x="172" y="400" width="36" height="80" rx="6" fill="url(#blueGrad)"/>
          <line x1="275" y1="330" x2="275" y2="495"/><rect x="257" y="365" width="36" height="90" rx="6" fill="url(#blueGrad)"/>
          <line x1="360" y1="350" x2="360" y2="480"/><rect x="342" y="385" width="36" height="65" rx="6" fill="#334155" stroke="#94a3b8"/>
          <line x1="445" y1="295" x2="445" y2="450"/><rect x="427" y="325" width="36" height="95" rx="6" fill="#10b981" stroke="#34d399"/>
          <line x1="530" y1="265" x2="530" y2="420"/><rect x="512" y="295" width="36" height="90" rx="6" fill="#10b981" stroke="#34d399"/>
          <line x1="615" y1="225" x2="615" y2="385"/><rect x="597" y="255" width="36" height="95" rx="6" fill="#f59e0b" stroke="#fbbf24"/>
        </g>
        <!-- Global Index Line Overlay -->
        <path d="M165 450 L275 410 L360 422 L445 355 L530 322 L615 270 L720 250 L820 285 L940 215 L1095 190" fill="none" stroke="url(#goldLine)" stroke-width="6" stroke-linecap="round"/>
        <circle cx="1095" cy="190" r="10" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
        <!-- Global Network Nodes (Right) -->
        <circle cx="935" cy="405" r="120" fill="rgba(59,130,246,0.10)" stroke="rgba(96,165,250,0.4)" stroke-width="2"/>
        <ellipse cx="935" cy="405" rx="120" ry="46" fill="none" stroke="rgba(96,165,250,0.35)" stroke-width="2"/>
        <ellipse cx="935" cy="405" rx="48" ry="120" fill="none" stroke="rgba(96,165,250,0.35)" stroke-width="2"/>
        <circle cx="870" cy="365" r="8" fill="#38bdf8"/>
        <circle cx="995" cy="390" r="8" fill="#fbbf24"/>
        <circle cx="925" cy="470" r="8" fill="#34d399"/>
        <line x1="870" y1="365" x2="995" y2="390" stroke="#fbbf24" stroke-width="2.5"/>
        <line x1="995" y1="390" x2="925" y2="470" stroke="#34d399" stroke-width="2.5"/>
        <text x="155" y="205" fill="#93c5fd" font-size="20" font-weight="800" letter-spacing="2" font-family="Segoe UI, sans-serif">DAILY MARKET INDEX</text>
      </svg>
    `,
  },
];

function main() {
  const browserPath = findHeadlessBrowser();
  const outDir = path.join(process.cwd(), 'assets', 'thumbnails');
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-thumbs-'));

  try {
    for (const spec of THUMBNAIL_SPECS) {
      const htmlPath = path.join(tmpDir, `${spec.name}.html`);
      const pngPath = path.join(outDir, `${spec.name}.png`);
      fs.writeFileSync(htmlPath, buildPageHtml(spec), 'utf8');

      const fileUri = pathToFileURL(htmlPath).href;
      execFileSync(
        browserPath,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          '--window-size=1280,720',
          '--force-device-scale-factor=1',
          `--screenshot=${pngPath}`,
          fileUri,
        ],
        { stdio: 'pipe' },
      );

      if (!fs.existsSync(pngPath)) {
        throw new Error(`Screenshot was not created for ${spec.name}`);
      }
      const stat = fs.statSync(pngPath);
      console.log(`✅ Generated ${spec.name}.png (${stat.size} bytes)`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
