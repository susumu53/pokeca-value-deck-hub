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

function buildBannerPageHtml({ accent, accentSoft, glow, badge, title, subtitle, svgArtwork, width = 1280, height = 360 }) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: #070d19;
    font-family: "Yu Gothic UI", "Meiryo", "Segoe UI", system-ui, sans-serif;
  }
  .banner {
    position: relative;
    width: ${width}px;
    height: ${height}px;
    background:
      radial-gradient(circle at 18% 50%, ${glow}, transparent 45%),
      radial-gradient(circle at 86% 50%, rgba(251, 191, 36, 0.22), transparent 45%),
      linear-gradient(125deg, #0b1224 0%, #162038 55%, #0f172a 100%);
    overflow: hidden;
    display: flex;
    align-items: center;
    padding: 0 64px;
  }
  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
    background-size: 40px 40px;
  }
  .border {
    position: absolute;
    inset: 14px;
    border-radius: 16px;
    border: 1.5px solid rgba(255, 255, 255, 0.16);
  }
  .content {
    position: relative;
    z-index: 3;
    max-width: 780px;
  }
  .badge {
    display: inline-block;
    padding: 6px 16px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1.5px solid ${accent};
    color: ${accentSoft};
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.14em;
    margin-bottom: 14px;
  }
  .title {
    font-size: 36px;
    font-weight: 900;
    color: #ffffff;
    line-height: 1.28;
    margin-bottom: 10px;
    text-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  }
  .subtitle {
    font-size: 18px;
    font-weight: 600;
    color: #cbd5e1;
  }
  .art {
    position: absolute;
    inset: 0;
    z-index: 2;
  }
  .bar {
    position: absolute;
    left: 64px;
    right: 64px;
    bottom: 24px;
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(90deg, ${accent}, #fbbf24, ${accentSoft});
    z-index: 3;
  }
</style>
</head>
<body>
  <div class="banner">
    <div class="grid"></div>
    <div class="border"></div>
    <div class="art">${svgArtwork}</div>
    <div class="content">
      <div class="badge">${badge}</div>
      <div class="title">${title}</div>
      <div class="subtitle">${subtitle}</div>
    </div>
    <div class="bar"></div>
  </div>
</body>
</html>`;
}

function buildPageHtml({
  accent,
  accentSoft,
  glow,
  secondaryGlow = 'rgba(245, 158, 11, 0.22)',
  badge,
  rightTag = 'TCG ASSET ANALYTICS',
  subtitle = '',
  svgArtwork,
}) {
  const subtitleHtml = subtitle
    ? `<div class="subtitle-chip">${subtitle}</div>`
    : '';
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 720px;
    overflow: hidden;
    background: #070d19;
    font-family: "Yu Gothic UI", "Meiryo", "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 720px;
    background:
      radial-gradient(circle at 22% 24%, ${glow}, transparent 48%),
      radial-gradient(circle at 80% 76%, ${secondaryGlow}, transparent 52%),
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
    z-index: 3;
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
    opacity: 0.9;
    z-index: 3;
  }
  .subtitle-chip {
    position: absolute;
    left: 60px;
    bottom: 66px;
    display: inline-block;
    padding: 10px 22px;
    border-radius: 12px;
    background: rgba(9, 17, 32, 0.88);
    border-left: 5px solid ${accent};
    border-top: 1px solid rgba(148, 163, 184, 0.25);
    border-right: 1px solid rgba(148, 163, 184, 0.25);
    border-bottom: 1px solid rgba(148, 163, 184, 0.25);
    color: #f8fafc;
    font-size: 26px;
    font-weight: 900;
    letter-spacing: 0.04em;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
    z-index: 3;
  }
  .art {
    position: absolute;
    inset: 0;
  }
  .bottom-accent {
    position: absolute;
    left: 60px;
    right: 60px;
    bottom: 44px;
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(90deg, ${accent}, #fbbf24, ${accentSoft});
    opacity: 0.88;
    z-index: 3;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid"></div>
    <div class="frame"></div>
    <div class="badge"><span class="dot"></span><span>${badge}</span></div>
    <div class="tag-right">${rightTag}</div>
    <div class="art">${svgArtwork}</div>
    ${subtitleHtml}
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
  // ===== ANIME PILLAR (6 types, copyright-safe vector editorial artwork) =====
  {
    name: 'anime-work-spotlight',
    badge: 'ANIME SPOTLIGHT',
    rightTag: 'ANIME DATA HUB',
    subtitle: '注目アニメ1作品深掘り紹介',
    accent: '#f43f5e',
    accentSoft: '#fbbf24',
    glow: 'rgba(244, 63, 94, 0.34)',
    secondaryGlow: 'rgba(99, 102, 241, 0.30)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Spotlight Cone -->
        <polygon points="330,100 140,600 560,600" fill="rgba(251,191,36,0.10)"/>
        <!-- Featured Cover Card Placeholder -->
        <rect x="155" y="160" width="320" height="410" rx="22" fill="rgba(15,23,42,0.92)" stroke="#f43f5e" stroke-width="4"/>
        <rect x="183" y="188" width="264" height="235" rx="14" fill="rgba(99,102,241,0.22)" stroke="#818cf8" stroke-width="2"/>
        <circle cx="315" cy="305" r="56" fill="rgba(244,63,94,0.32)" stroke="#fde68a" stroke-width="3.5"/>
        <polygon points="299,276 348,305 299,334" fill="#ffffff"/>
        <rect x="185" y="450" width="220" height="20" rx="8" fill="#f8fafc" opacity="0.9"/>
        <rect x="185" y="486" width="160" height="14" rx="6" fill="#94a3b8" opacity="0.7"/>
        <rect x="185" y="518" width="110" height="28" rx="14" fill="#fbbf24"/>
        <!-- Video + Highlights Panel (Right) -->
        <rect x="545" y="160" width="625" height="410" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(129,140,248,0.5)" stroke-width="2.5"/>
        <rect x="585" y="200" width="545" height="215" rx="16" fill="rgba(30,41,59,0.9)" stroke="#f43f5e" stroke-width="2.5"/>
        <circle cx="857" cy="307" r="46" fill="rgba(244,63,94,0.88)"/>
        <polygon points="843,283 886,307 843,331" fill="#ffffff"/>
        <text x="595" y="468" fill="#fda4af" font-size="18" font-weight="800" letter-spacing="2">PV &amp; STORY &amp; COMICS</text>
        <rect x="595" y="490" width="160" height="36" rx="10" fill="rgba(244,63,94,0.3)" stroke="#fb7185"/>
        <rect x="772" y="490" width="160" height="36" rx="10" fill="rgba(99,102,241,0.3)" stroke="#818cf8"/>
        <rect x="949" y="490" width="160" height="36" rx="10" fill="rgba(251,191,36,0.28)" stroke="#fbbf24"/>
      </svg>
    `,
  },
  {
    name: 'anime-composite-ranking',
    badge: 'ANIME TOP 10',
    rightTag: 'ANIME DATA HUB',
    subtitle: '今期アニメ総合ランキング',
    accent: '#818cf8',
    accentSoft: '#c084fc',
    glow: 'rgba(99, 102, 241, 0.34)',
    secondaryGlow: 'rgba(192, 132, 252, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="animeIndigo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a5b4fc"/><stop offset="100%" stop-color="#4338ca"/>
          </linearGradient>
          <linearGradient id="animeViolet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d8b4fe"/><stop offset="100%" stop-color="#7e22ce"/>
          </linearGradient>
          <linearGradient id="animeGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
        <!-- Podium Panel -->
        <rect x="90" y="140" width="600" height="445" rx="24" fill="rgba(15,23,42,0.82)" stroke="rgba(129,140,248,0.45)" stroke-width="2.5"/>
        <text x="130" y="192" fill="#c7d2fe" font-size="18" font-weight="800" letter-spacing="2">MULTI-SOURCE COMPOSITE</text>
        <!-- 2nd Place -->
        <rect x="145" y="340" width="135" height="205" rx="14" fill="url(#animeIndigo)"/>
        <text x="212" y="395" text-anchor="middle" fill="#ffffff" font-size="48" font-weight="900">2</text>
        <!-- 1st Place -->
        <rect x="320" y="255" width="145" height="290" rx="14" fill="url(#animeGold)"/>
        <polygon points="392,208 408,236 436,222 422,248 362,248 348,222 376,236" fill="#fde047"/>
        <text x="392" y="325" text-anchor="middle" fill="#0f172a" font-size="56" font-weight="900">1</text>
        <!-- 3rd Place -->
        <rect x="505" y="390" width="135" height="155" rx="14" fill="url(#animeViolet)"/>
        <text x="572" y="445" text-anchor="middle" fill="#ffffff" font-size="44" font-weight="900">3</text>
        <!-- Z-score Curve Card (Right) -->
        <rect x="725" y="140" width="465" height="445" rx="24" fill="rgba(15,23,42,0.85)" stroke="rgba(192,132,252,0.45)" stroke-width="2.5"/>
        <text x="765" y="192" fill="#e9d5ff" font-size="18" font-weight="800" letter-spacing="2">BAYESIAN &amp; Z-SCORE</text>
        <g stroke="rgba(148,163,184,0.18)" stroke-width="1.5">
          <line x1="765" y1="260" x2="1150" y2="260"/>
          <line x1="765" y1="330" x2="1150" y2="330"/>
          <line x1="765" y1="400" x2="1150" y2="400"/>
          <line x1="765" y1="470" x2="1150" y2="470"/>
        </g>
        <path d="M770 465 C830 450, 865 380, 925 340 C985 300, 1045 250, 1140 230" fill="none" stroke="#c084fc" stroke-width="6" stroke-linecap="round"/>
        <path d="M770 465 C830 450, 865 380, 925 340 C985 300, 1045 250, 1140 230 L1140 520 L770 520 Z" fill="rgba(129,140,248,0.18)"/>
        <circle cx="925" cy="340" r="10" fill="#818cf8" stroke="#ffffff" stroke-width="3"/>
        <circle cx="1140" cy="230" r="12" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
        <!-- Source indicator pills -->
        <rect x="765" y="530" width="110" height="28" rx="14" fill="rgba(99,102,241,0.3)" stroke="#818cf8"/>
        <rect x="890" y="530" width="110" height="28" rx="14" fill="rgba(192,132,252,0.28)" stroke="#c084fc"/>
        <rect x="1015" y="530" width="110" height="28" rx="14" fill="rgba(245,158,11,0.25)" stroke="#fbbf24"/>
      </svg>
    `,
  },
  {
    name: 'anime-morning-digest',
    badge: 'ANIME NEWS',
    rightTag: 'ANIME DATA HUB',
    subtitle: 'アニメ最新ニュース＆放送予定',
    accent: '#6366f1',
    accentSoft: '#e879f9',
    glow: 'rgba(99, 102, 241, 0.34)',
    secondaryGlow: 'rgba(232, 121, 249, 0.22)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Broadcast Signal Arcs (Left) -->
        <circle cx="310" cy="360" r="195" fill="rgba(99,102,241,0.08)" stroke="rgba(129,140,248,0.35)" stroke-width="2.5" stroke-dasharray="12 10"/>
        <circle cx="310" cy="360" r="138" fill="rgba(99,102,241,0.12)" stroke="#818cf8" stroke-width="3"/>
        <circle cx="310" cy="360" r="82" fill="rgba(232,121,249,0.18)" stroke="#e879f9" stroke-width="3"/>
        <!-- Play / Broadcast Glyph -->
        <polygon points="290,322 355,360 290,398" fill="#f8fafc"/>
        <!-- Rising Sun / Morning Horizon Accent -->
        <path d="M165 445 A145 145 0 0 1 455 445" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="6 6"/>
        <!-- News Ticker Cards (Right) -->
        <g transform="translate(565, 145)">
          <rect x="0" y="0" width="615" height="122" rx="18" fill="rgba(15,23,42,0.88)" stroke="#818cf8" stroke-width="2.5"/>
          <rect x="26" y="26" width="90" height="28" rx="14" fill="#6366f1"/>
          <text x="71" y="46" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">BREAKING</text>
          <rect x="135" y="28" width="440" height="18" rx="6" fill="#e2e8f0" opacity="0.88"/>
          <rect x="135" y="60" width="350" height="14" rx="6" fill="#94a3b8" opacity="0.65"/>
          <rect x="26" y="88" width="210" height="10" rx="5" fill="#e879f9" opacity="0.7"/>

          <rect x="0" y="148" width="615" height="122" rx="18" fill="rgba(15,23,42,0.86)" stroke="rgba(232,121,249,0.55)" stroke-width="2.5"/>
          <rect x="26" y="174" width="90" height="28" rx="14" fill="#c026d3"/>
          <text x="71" y="194" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">ON AIR</text>
          <rect x="135" y="176" width="420" height="18" rx="6" fill="#e2e8f0" opacity="0.82"/>
          <rect x="135" y="208" width="310" height="14" rx="6" fill="#94a3b8" opacity="0.6"/>
          <rect x="26" y="236" width="160" height="10" rx="5" fill="#818cf8" opacity="0.75"/>

          <rect x="0" y="296" width="615" height="122" rx="18" fill="rgba(15,23,42,0.84)" stroke="rgba(251,191,36,0.5)" stroke-width="2.5"/>
          <rect x="26" y="322" width="90" height="28" rx="14" fill="#d97706"/>
          <text x="71" y="342" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">SCHEDULE</text>
          <rect x="135" y="324" width="380" height="18" rx="6" fill="#e2e8f0" opacity="0.78"/>
          <rect x="135" y="356" width="290" height="14" rx="6" fill="#94a3b8" opacity="0.58"/>
          <rect x="26" y="384" width="250" height="10" rx="5" fill="#fbbf24" opacity="0.75"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'anime-vod-broadcast-guide',
    badge: 'TV & STREAMING',
    rightTag: 'ANIME DATA HUB',
    subtitle: 'アニメ配信・TV放送ガイド',
    accent: '#a855f7',
    accentSoft: '#818cf8',
    glow: 'rgba(168, 85, 247, 0.32)',
    secondaryGlow: 'rgba(99, 102, 241, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Minimalist TV / Stream Screen Frame (Left) -->
        <rect x="100" y="165" width="445" height="310" rx="26" fill="rgba(15,23,42,0.9)" stroke="#a855f7" stroke-width="4"/>
        <rect x="128" y="193" width="389" height="254" rx="16" fill="rgba(129,140,248,0.14)" stroke="rgba(192,132,252,0.45)" stroke-width="2"/>
        <circle cx="322" cy="320" r="64" fill="rgba(168,85,247,0.28)" stroke="#e9d5ff" stroke-width="3"/>
        <polygon points="306,288 358,320 306,352" fill="#f8fafc"/>
        <rect x="252" y="495" width="140" height="14" rx="7" fill="#6366f1"/>
        <line x1="322" y1="475" x2="322" y2="495" stroke="#a855f7" stroke-width="8"/>
        <!-- Broadcast Schedule Matrix (Right) -->
        <rect x="595" y="145" width="585" height="425" rx="22" fill="rgba(15,23,42,0.86)" stroke="rgba(129,140,248,0.45)" stroke-width="2.5"/>
        <text x="635" y="198" fill="#d8b4fe" font-size="18" font-weight="800" letter-spacing="2">WEEKLY BROADCAST MATRIX</text>
        <g transform="translate(635, 225)">
          <rect x="0" y="0" width="90" height="46" rx="10" fill="#312e81"/>
          <rect x="106" y="0" width="185" height="46" rx="10" fill="rgba(168,85,247,0.45)" stroke="#c084fc"/>
          <rect x="307" y="0" width="198" height="46" rx="10" fill="rgba(99,102,241,0.35)" stroke="#818cf8"/>

          <rect x="0" y="64" width="90" height="46" rx="10" fill="#312e81"/>
          <rect x="106" y="64" width="260" height="46" rx="10" fill="rgba(245,158,11,0.32)" stroke="#fbbf24"/>
          <rect x="382" y="64" width="123" height="46" rx="10" fill="rgba(99,102,241,0.28)" stroke="#818cf8"/>

          <rect x="0" y="128" width="90" height="46" rx="10" fill="#312e81"/>
          <rect x="106" y="128" width="135" height="46" rx="10" fill="rgba(168,85,247,0.38)" stroke="#c084fc"/>
          <rect x="257" y="128" width="248" height="46" rx="10" fill="rgba(99,102,241,0.45)" stroke="#a5b4fc"/>

          <rect x="0" y="192" width="90" height="46" rx="10" fill="#312e81"/>
          <rect x="106" y="192" width="295" height="46" rx="10" fill="rgba(168,85,247,0.5)" stroke="#e9d5ff"/>
          <rect x="417" y="192" width="88" height="46" rx="10" fill="rgba(245,158,11,0.35)" stroke="#fbbf24"/>

          <rect x="0" y="256" width="90" height="46" rx="10" fill="#312e81"/>
          <rect x="106" y="256" width="190" height="46" rx="10" fill="rgba(99,102,241,0.38)" stroke="#818cf8"/>
          <rect x="312" y="256" width="193" height="46" rx="10" fill="rgba(192,132,252,0.4)" stroke="#d8b4fe"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'upcoming-anime-watchlist',
    badge: 'UPCOMING ANIME',
    rightTag: 'ANIME DATA HUB',
    subtitle: '新作アニメ注目ウォッチリスト',
    accent: '#ec4899',
    accentSoft: '#818cf8',
    glow: 'rgba(236, 72, 153, 0.30)',
    secondaryGlow: 'rgba(99, 102, 241, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Calendar Grid Card (Left) -->
        <rect x="100" y="150" width="520" height="420" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(236,72,153,0.55)" stroke-width="3"/>
        <rect x="100" y="150" width="520" height="78" rx="24" fill="rgba(236,72,153,0.22)"/>
        <rect x="190" y="128" width="24" height="46" rx="12" fill="#f472b6"/>
        <rect x="506" y="128" width="24" height="46" rx="12" fill="#f472b6"/>
        <text x="145" y="198" fill="#fce7f3" font-size="20" font-weight="800" letter-spacing="2">SEASON LAUNCH CALENDAR</text>
        <g transform="translate(142, 260)">
          <rect x="0" y="0" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="114" y="0" width="90" height="72" rx="12" fill="rgba(236,72,153,0.35)" stroke="#f472b6" stroke-width="2"/>
          <rect x="228" y="0" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="342" y="0" width="90" height="72" rx="12" fill="rgba(129,140,248,0.32)" stroke="#818cf8" stroke-width="2"/>

          <rect x="0" y="96" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="114" y="96" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="228" y="96" width="90" height="72" rx="12" fill="rgba(245,158,11,0.35)" stroke="#fbbf24" stroke-width="2.5"/>
          <rect x="342" y="96" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>

          <rect x="0" y="192" width="90" height="72" rx="12" fill="rgba(129,140,248,0.28)" stroke="#818cf8" stroke-width="2"/>
          <rect x="114" y="192" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="228" y="192" width="90" height="72" rx="12" fill="#1e293b" stroke="#475569"/>
          <rect x="342" y="192" width="90" height="72" rx="12" fill="rgba(236,72,153,0.4)" stroke="#f472b6" stroke-width="2"/>
        </g>
        <!-- Radar Pulse (Right) -->
        <circle cx="920" cy="365" r="190" fill="rgba(236,72,153,0.06)" stroke="rgba(244,114,182,0.35)" stroke-width="2"/>
        <circle cx="920" cy="365" r="132" fill="rgba(129,140,248,0.08)" stroke="rgba(129,140,248,0.45)" stroke-width="2"/>
        <circle cx="920" cy="365" r="74" fill="rgba(236,72,153,0.12)" stroke="#f472b6" stroke-width="2"/>
        <line x1="920" y1="365" x2="1055" y2="230" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
        <circle cx="920" cy="365" r="10" fill="#f472b6"/>
        <circle cx="855" cy="295" r="9" fill="#818cf8"/>
        <circle cx="1008" cy="325" r="11" fill="#fbbf24"/>
        <circle cx="950" cy="458" r="8" fill="#f472b6"/>
      </svg>
    `,
  },
  {
    name: 'anime-niconico-netflix-trend',
    badge: 'ANIME TREND',
    rightTag: 'ANIME DATA HUB',
    subtitle: 'アニメ話題・トレンド分析',
    accent: '#f43f5e',
    accentSoft: '#a78bfa',
    glow: 'rgba(244, 63, 94, 0.30)',
    secondaryGlow: 'rgba(139, 92, 246, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="roseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/>
          </linearGradient>
          <linearGradient id="violetTrend" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#a78bfa"/><stop offset="50%" stop-color="#fb7185"/><stop offset="100%" stop-color="#fbbf24"/>
          </linearGradient>
        </defs>
        <rect x="95" y="145" width="1090" height="430" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(251,113,133,0.45)" stroke-width="2.5"/>
        <text x="140" y="198" fill="#fecdd3" font-size="18" font-weight="800" letter-spacing="2">COMMENT VELOCITY &amp; GLOBAL TOP 10 ARC</text>
        <!-- Comment Wave Histogram -->
        <g transform="translate(145, 245)">
          <rect x="0" y="185" width="42" height="105" rx="8" fill="#4c1d95"/>
          <rect x="64" y="145" width="42" height="145" rx="8" fill="#6d28d9"/>
          <rect x="128" y="160" width="42" height="130" rx="8" fill="#7c3aed"/>
          <rect x="192" y="105" width="42" height="185" rx="8" fill="url(#roseGrad)"/>
          <rect x="256" y="75" width="42" height="215" rx="8" fill="url(#roseGrad)"/>
          <rect x="320" y="120" width="42" height="170" rx="8" fill="#8b5cf6"/>
          <rect x="384" y="40" width="42" height="250" rx="8" fill="url(#roseGrad)"/>
          <rect x="448" y="95" width="42" height="195" rx="8" fill="#a78bfa"/>
          <rect x="512" y="55" width="42" height="235" rx="8" fill="#f59e0b"/>
        </g>
        <!-- Global Arc -->
        <circle cx="945" cy="375" r="145" fill="rgba(244,63,94,0.08)" stroke="rgba(251,113,133,0.45)" stroke-width="2.5"/>
        <ellipse cx="945" cy="375" rx="145" ry="52" fill="none" stroke="rgba(167,139,250,0.45)" stroke-width="2"/>
        <ellipse cx="945" cy="375" rx="56" ry="145" fill="none" stroke="rgba(251,113,133,0.4)" stroke-width="2"/>
        <path d="M815 350 Q945 205 1075 340" fill="none" stroke="url(#violetTrend)" stroke-width="5" stroke-linecap="round"/>
        <circle cx="815" cy="350" r="9" fill="#a78bfa"/>
        <circle cx="1075" cy="340" r="11" fill="#fbbf24"/>
        <circle cx="945" cy="445" r="8" fill="#fb7185"/>
      </svg>
    `,
  },
  // ===== GAME STREAMER PILLAR (4 types, copyright-safe vector editorial artwork) =====
  {
    name: 'game-streamer-popular',
    badge: 'STREAMER TOP 10',
    rightTag: 'GAME STREAMER RADAR',
    subtitle: '配信で今人気のゲーム',
    accent: '#38bdf8',
    accentSoft: '#34d399',
    glow: 'rgba(14, 165, 233, 0.34)',
    secondaryGlow: 'rgba(16, 185, 129, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gameCyan" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
          <linearGradient id="gameEmerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#059669"/>
          </linearGradient>
        </defs>
        <!-- Minimalist Geometric Controller Silhouette (Left) -->
        <g transform="translate(105, 185)">
          <rect x="35" y="75" width="445" height="225" rx="95" fill="rgba(15,23,42,0.92)" stroke="url(#gameCyan)" stroke-width="5"/>
          <!-- D-Pad -->
          <rect x="128" y="160" width="90" height="28" rx="8" fill="#38bdf8"/>
          <rect x="159" y="129" width="28" height="90" rx="8" fill="#38bdf8"/>
          <!-- Action Buttons -->
          <circle cx="356" cy="146" r="16" fill="#34d399"/>
          <circle cx="394" cy="178" r="16" fill="#fbbf24"/>
          <circle cx="356" cy="210" r="16" fill="#38bdf8"/>
          <circle cx="318" cy="178" r="16" fill="#f472b6"/>
          <!-- Center Live Signal -->
          <circle cx="258" cy="145" r="9" fill="#ef4444"/>
          <rect x="235" y="170" width="46" height="10" rx="5" fill="#64748b"/>
          <!-- Live Equalizer Under Controller -->
          <g transform="translate(95, 330)">
            <rect x="0" y="25" width="22" height="40" rx="6" fill="#0284c7"/>
            <rect x="36" y="8" width="22" height="57" rx="6" fill="#38bdf8"/>
            <rect x="72" y="0" width="22" height="65" rx="6" fill="#34d399"/>
            <rect x="108" y="18" width="22" height="47" rx="6" fill="#38bdf8"/>
            <rect x="144" y="4" width="22" height="61" rx="6" fill="#fbbf24"/>
            <rect x="180" y="22" width="22" height="43" rx="6" fill="#34d399"/>
            <rect x="216" y="10" width="22" height="55" rx="6" fill="#38bdf8"/>
            <rect x="252" y="28" width="22" height="37" rx="6" fill="#0284c7"/>
            <rect x="288" y="14" width="22" height="51" rx="6" fill="#34d399"/>
          </g>
        </g>
        <!-- Steam Concurrent Player Gauge Card (Right) -->
        <rect x="690" y="145" width="490" height="430" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(56,189,248,0.45)" stroke-width="2.5"/>
        <text x="730" y="198" fill="#7dd3fc" font-size="18" font-weight="800" letter-spacing="2">STREAM × CONCURRENT PLAYERS</text>
        <path d="M735 450 L805 405 L875 420 L950 340 L1025 310 L1120 245" fill="none" stroke="url(#gameCyan)" stroke-width="6" stroke-linecap="round"/>
        <rect x="735" y="495" width="380" height="22" rx="11" fill="#1e293b"/>
        <rect x="735" y="495" width="310" height="22" rx="11" fill="url(#gameEmerald)"/>
        <rect x="735" y="532" width="380" height="22" rx="11" fill="#1e293b"/>
        <rect x="735" y="532" width="245" height="22" rx="11" fill="url(#gameCyan)"/>
        <circle cx="1120" cy="245" r="11" fill="#34d399" stroke="#ffffff" stroke-width="3"/>
      </svg>
    `,
  },
  {
    name: 'game-hidden-gems-and-sales',
    badge: 'HIDDEN GEMS',
    rightTag: 'GAME STREAMER RADAR',
    subtitle: '隠れた名作＆セール特集',
    accent: '#10b981',
    accentSoft: '#38bdf8',
    glow: 'rgba(16, 185, 129, 0.34)',
    secondaryGlow: 'rgba(245, 158, 11, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="gemFacet1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#059669"/>
          </linearGradient>
          <linearGradient id="gemFacet2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
        </defs>
        <!-- Faceted Gem Diamond (Left) -->
        <g transform="translate(150, 175)">
          <polygon points="180,20 330,130 180,355 30,130" fill="rgba(16,185,129,0.22)" stroke="#34d399" stroke-width="4"/>
          <polygon points="180,20 265,130 180,130" fill="url(#gemFacet1)"/>
          <polygon points="180,20 95,130 180,130" fill="url(#gemFacet2)"/>
          <polygon points="30,130 95,130 180,355" fill="rgba(14,165,233,0.45)"/>
          <polygon points="330,130 265,130 180,355" fill="rgba(16,185,129,0.55)"/>
          <polygon points="95,130 265,130 180,355" fill="rgba(110,231,183,0.38)" stroke="#a7f3d0" stroke-width="1.5"/>
          <!-- Discount Tag -->
          <rect x="235" y="18" width="125" height="52" rx="14" fill="#f59e0b" transform="rotate(8 297 44)"/>
          <text x="297" y="53" text-anchor="middle" fill="#0f172a" font-size="24" font-weight="900" transform="rotate(8 297 44)">SALE</text>
        </g>
        <!-- Positive Review Bars (Right) -->
        <rect x="615" y="150" width="565" height="420" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(52,211,153,0.45)" stroke-width="2.5"/>
        <text x="655" y="204" fill="#6ee7b7" font-size="18" font-weight="800" letter-spacing="2">HIGH REVIEW RATIO &amp; DISCOUNTS</text>
        <g transform="translate(655, 245)">
          <rect x="0" y="0" width="480" height="40" rx="10" fill="#1e293b"/>
          <rect x="0" y="0" width="450" height="40" rx="10" fill="url(#gemFacet1)"/>
          <rect x="0" y="68" width="480" height="40" rx="10" fill="#1e293b"/>
          <rect x="0" y="68" width="415" height="40" rx="10" fill="url(#gemFacet2)"/>
          <rect x="0" y="136" width="480" height="40" rx="10" fill="#1e293b"/>
          <rect x="0" y="136" width="380" height="40" rx="10" fill="#fbbf24"/>
          <rect x="0" y="204" width="480" height="40" rx="10" fill="#1e293b"/>
          <rect x="0" y="204" width="340" height="40" rx="10" fill="#34d399"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'game-want-to-play-radar',
    badge: 'NEW & DEMO',
    rightTag: 'GAME STREAMER RADAR',
    subtitle: 'やってみたい新作・体験版',
    accent: '#06b6d4',
    accentSoft: '#a78bfa',
    glow: 'rgba(6, 182, 212, 0.34)',
    secondaryGlow: 'rgba(139, 92, 246, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Concentric Sonar Radar (Center-Left) -->
        <g transform="translate(360, 360)">
          <circle cx="0" cy="0" r="220" fill="rgba(6,182,212,0.06)" stroke="rgba(34,211,238,0.35)" stroke-width="2.5"/>
          <circle cx="0" cy="0" r="165" fill="rgba(6,182,212,0.08)" stroke="rgba(34,211,238,0.45)" stroke-width="2"/>
          <circle cx="0" cy="0" r="110" fill="rgba(6,182,212,0.12)" stroke="#22d3ee" stroke-width="2"/>
          <circle cx="0" cy="0" r="55" fill="rgba(6,182,212,0.18)" stroke="#67e8f9" stroke-width="2"/>
          <line x1="-220" y1="0" x2="220" y2="0" stroke="rgba(148,163,184,0.22)" stroke-width="1.5"/>
          <line x1="0" y1="-220" x2="0" y2="220" stroke="rgba(148,163,184,0.22)" stroke-width="1.5"/>
          <!-- Sweep Wedge -->
          <path d="M0 0 L155 -155 A220 220 0 0 1 220 0 Z" fill="rgba(34,211,238,0.22)"/>
          <line x1="0" y1="0" x2="155" y2="-155" stroke="#67e8f9" stroke-width="4" stroke-linecap="round"/>
          <!-- Target Blips -->
          <circle cx="95" cy="-95" r="12" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
          <circle cx="-110" cy="-65" r="10" fill="#34d399" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="135" cy="70" r="9" fill="#a78bfa" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="-55" cy="125" r="8" fill="#22d3ee" stroke="#ffffff" stroke-width="2"/>
        </g>
        <!-- Upcoming Release Cards (Right) -->
        <g transform="translate(665, 165)">
          <rect x="0" y="0" width="510" height="110" rx="18" fill="rgba(15,23,42,0.88)" stroke="#22d3ee" stroke-width="2.5"/>
          <rect x="26" y="28" width="96" height="32" rx="16" fill="#0891b2"/>
          <text x="74" y="49" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">DEMO</text>
          <rect x="142" y="30" width="335" height="18" rx="6" fill="#e2e8f0" opacity="0.86"/>
          <rect x="142" y="62" width="245" height="14" rx="6" fill="#94a3b8" opacity="0.65"/>

          <rect x="0" y="138" width="510" height="110" rx="18" fill="rgba(15,23,42,0.86)" stroke="#fbbf24" stroke-width="2.5"/>
          <rect x="26" y="166" width="96" height="32" rx="16" fill="#d97706"/>
          <text x="74" y="187" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">NEW</text>
          <rect x="142" y="168" width="315" height="18" rx="6" fill="#e2e8f0" opacity="0.86"/>
          <rect x="142" y="200" width="220" height="14" rx="6" fill="#94a3b8" opacity="0.65"/>

          <rect x="0" y="276" width="510" height="110" rx="18" fill="rgba(15,23,42,0.84)" stroke="#a78bfa" stroke-width="2.5"/>
          <rect x="26" y="304" width="96" height="32" rx="16" fill="#7c3aed"/>
          <text x="74" y="325" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">SOON</text>
          <rect x="142" y="306" width="340" height="18" rx="6" fill="#e2e8f0" opacity="0.82"/>
          <rect x="142" y="338" width="260" height="14" rx="6" fill="#94a3b8" opacity="0.6"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'game-streamer-buzz-digest',
    badge: 'STREAMER BUZZ',
    rightTag: 'GAME STREAMER RADAR',
    subtitle: '配信者話題ゲームまとめ',
    accent: '#2dd4bf',
    accentSoft: '#38bdf8',
    glow: 'rgba(45, 212, 191, 0.32)',
    secondaryGlow: 'rgba(56, 189, 248, 0.24)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- Broadcast Mic Glyph (Left) -->
        <g transform="translate(215, 165)">
          <rect x="55" y="20" width="110" height="190" rx="55" fill="rgba(45,212,191,0.22)" stroke="#2dd4bf" stroke-width="5"/>
          <line x1="78" y1="80" x2="142" y2="80" stroke="#99f6e4" stroke-width="4" stroke-linecap="round"/>
          <line x1="78" y1="112" x2="142" y2="112" stroke="#99f6e4" stroke-width="4" stroke-linecap="round"/>
          <line x1="78" y1="144" x2="142" y2="144" stroke="#99f6e4" stroke-width="4" stroke-linecap="round"/>
          <path d="M25 145 A85 95 0 0 0 195 145" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>
          <line x1="110" y1="240" x2="110" y2="320" stroke="#38bdf8" stroke-width="8"/>
          <rect x="55" y="315" width="110" height="18" rx="9" fill="#2dd4bf"/>
        </g>
        <!-- Audio Waveform & Signal Nodes (Right) -->
        <rect x="515" y="150" width="665" height="420" rx="24" fill="rgba(15,23,42,0.88)" stroke="rgba(45,212,191,0.45)" stroke-width="2.5"/>
        <text x="560" y="204" fill="#99f6e4" font-size="18" font-weight="800" letter-spacing="2">STREAM SIGNAL WAVEFORM</text>
        <g transform="translate(565, 250)">
          <rect x="0" y="95" width="22" height="90" rx="11" fill="#0d9488"/>
          <rect x="42" y="55" width="22" height="170" rx="11" fill="#2dd4bf"/>
          <rect x="84" y="10" width="22" height="260" rx="11" fill="#38bdf8"/>
          <rect x="126" y="70" width="22" height="140" rx="11" fill="#2dd4bf"/>
          <rect x="168" y="30" width="22" height="220" rx="11" fill="#fbbf24"/>
          <rect x="210" y="85" width="22" height="110" rx="11" fill="#38bdf8"/>
          <rect x="252" y="0" width="22" height="280" rx="11" fill="#2dd4bf"/>
          <rect x="294" y="45" width="22" height="190" rx="11" fill="#34d399"/>
          <rect x="336" y="80" width="22" height="120" rx="11" fill="#38bdf8"/>
          <rect x="378" y="22" width="22" height="236" rx="11" fill="#2dd4bf"/>
          <rect x="420" y="65" width="22" height="150" rx="11" fill="#fbbf24"/>
          <rect x="462" y="95" width="22" height="90" rx="11" fill="#0d9488"/>
          <rect x="504" y="48" width="22" height="184" rx="11" fill="#38bdf8"/>
          <rect x="546" y="78" width="22" height="124" rx="11" fill="#2dd4bf"/>
        </g>
      </svg>
    `,
  },
  // ===== CROSS PILLAR (1 type, tri-color Anime x Game x Pokeca) =====
  {
    name: 'weekly-anime-game-wrapup',
    badge: 'WEEKLY WRAP-UP',
    rightTag: 'ANIME × GAME × POKECA',
    subtitle: '週次アニメ×ゲーム総まとめ',
    accent: '#f59e0b',
    accentSoft: '#38bdf8',
    glow: 'rgba(129, 140, 248, 0.30)',
    secondaryGlow: 'rgba(56, 189, 248, 0.28)',
    svgArtwork: `
      <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
        <!-- 3 Pillar Cards -->
        <!-- Pillar 1: Anime -->
        <rect x="90" y="155" width="335" height="400" rx="22" fill="rgba(15,23,42,0.88)" stroke="#818cf8" stroke-width="3.5"/>
        <rect x="122" y="190" width="125" height="32" rx="16" fill="#4f46e5"/>
        <text x="184" y="212" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">ANIME</text>
        <rect x="122" y="255" width="60" height="220" rx="10" fill="#6366f1"/>
        <rect x="200" y="305" width="60" height="170" rx="10" fill="#818cf8"/>
        <rect x="278" y="235" width="60" height="240" rx="10" fill="#c084fc"/>
        <circle cx="370" cy="206" r="10" fill="#a5b4fc"/>

        <!-- Pillar 2: Game -->
        <rect x="472" y="155" width="335" height="400" rx="22" fill="rgba(15,23,42,0.88)" stroke="#38bdf8" stroke-width="3.5"/>
        <rect x="504" y="190" width="125" height="32" rx="16" fill="#0284c7"/>
        <text x="566" y="212" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">GAME</text>
        <path d="M510 435 L580 375 L645 395 L710 295 L770 250" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
        <circle cx="710" cy="295" r="10" fill="#34d399" stroke="#ffffff" stroke-width="3"/>
        <circle cx="770" cy="250" r="12" fill="#38bdf8" stroke="#ffffff" stroke-width="3"/>
        <rect x="504" y="470" width="270" height="18" rx="9" fill="#1e293b"/>
        <rect x="504" y="470" width="215" height="18" rx="9" fill="#34d399"/>

        <!-- Pillar 3: Pokemon -->
        <rect x="854" y="155" width="335" height="400" rx="22" fill="rgba(15,23,42,0.88)" stroke="#fbbf24" stroke-width="3.5"/>
        <rect x="886" y="190" width="145" height="32" rx="16" fill="#d97706"/>
        <text x="958" y="212" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">POKEMON</text>
        <rect x="945" y="255" width="155" height="220" rx="16" fill="#1e293b" stroke="#fbbf24" stroke-width="3.5"/>
        <rect x="965" y="275" width="115" height="95" rx="10" fill="rgba(245,158,11,0.18)" stroke="#fde68a"/>
        <polygon points="1022,295 1048,322 1022,350 996,322" fill="#fbbf24"/>
        <line x1="968" y1="402" x2="1076" y2="402" stroke="#fde68a" stroke-width="6" stroke-linecap="round"/>
        <line x1="968" y1="428" x2="1048" y2="428" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
      </svg>
    `,
  },
  // ===== WIDE EDITORIAL SECTION BANNERS (1280x360, copyright-safe) =====
  {
    name: 'banner-anime-ranking',
    isBanner: true,
    width: 1280,
    height: 360,
    badge: 'ANIME DATA ANALYTICS',
    title: '独自アニメランキング集計ロジック',
    subtitle: 'Netflix公式Top 10・ニコニコ熱量・国内RSS・Kitsu評価をベイズ平均×Zスコアで統合',
    accent: '#818cf8',
    accentSoft: '#c4b5fd',
    glow: 'rgba(99, 102, 241, 0.36)',
    svgArtwork: `
      <svg viewBox="0 0 1280 360" width="1280" height="360" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(880, 55)">
          <rect x="0" y="120" width="58" height="130" rx="10" fill="#6366f1" opacity="0.85"/>
          <rect x="78" y="45" width="58" height="205" rx="10" fill="#fbbf24"/>
          <rect x="156" y="95" width="58" height="155" rx="10" fill="#a855f7" opacity="0.85"/>
          <rect x="234" y="145" width="58" height="105" rx="10" fill="#38bdf8" opacity="0.8"/>
          <path d="M10 110 L106 32 L185 82 L270 25" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
          <circle cx="106" cy="32" r="8" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
          <circle cx="270" cy="25" r="8" fill="#c084fc" stroke="#ffffff" stroke-width="3"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'banner-anime-goods',
    isBanner: true,
    width: 1280,
    height: 360,
    badge: 'ANIME SHOPPING GUIDE',
    title: '話題アニメの原作・円盤・フィギュア特集',
    subtitle: 'Yahoo!ショッピング＆Amazon公式検索で在庫・価格・限定版をまとめて比較',
    accent: '#c084fc',
    accentSoft: '#f5d0fe',
    glow: 'rgba(192, 132, 252, 0.34)',
    svgArtwork: `
      <svg viewBox="0 0 1280 360" width="1280" height="360" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(885, 70)">
          <rect x="0" y="25" width="105" height="165" rx="12" fill="rgba(129,140,248,0.28)" stroke="#a5b4fc" stroke-width="3"/>
          <rect x="16" y="48" width="73" height="68" rx="6" fill="#6366f1"/>
          <line x1="16" y1="138" x2="89" y2="138" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>
          <line x1="16" y1="158" x2="68" y2="158" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
          <circle cx="195" cy="108" r="72" fill="rgba(192,132,252,0.25)" stroke="#e879f9" stroke-width="3.5"/>
          <circle cx="195" cy="108" r="24" fill="#0f172a" stroke="#fbbf24" stroke-width="3"/>
          <rect x="275" y="42" width="60" height="145" rx="10" fill="rgba(245,158,11,0.32)" stroke="#fbbf24" stroke-width="3"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'banner-game-radar',
    isBanner: true,
    width: 1280,
    height: 360,
    badge: 'STREAMER × STEAM RADAR',
    title: '3軸ゲーム発掘｜人気・新作・隠れた良ゲー',
    subtitle: '配信トレンド × Steam実同接 × レビュー好評率でハズレなしの1本を発見',
    accent: '#38bdf8',
    accentSoft: '#7dd3fc',
    glow: 'rgba(14, 165, 233, 0.36)',
    svgArtwork: `
      <svg viewBox="0 0 1280 360" width="1280" height="360" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(880, 62)">
          <circle cx="130" cy="118" r="98" fill="rgba(14,165,233,0.08)" stroke="rgba(56,189,248,0.45)" stroke-width="2.5"/>
          <circle cx="130" cy="118" r="64" fill="rgba(16,185,129,0.10)" stroke="rgba(52,211,153,0.55)" stroke-width="2.5"/>
          <circle cx="130" cy="118" r="30" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2"/>
          <line x1="130" y1="118" x2="205" y2="52" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
          <circle cx="182" cy="76" r="8" fill="#fbbf24"/>
          <circle cx="88" cy="82" r="7" fill="#34d399"/>
          <circle cx="165" cy="165" r="7" fill="#38bdf8"/>
          <rect x="255" y="55" width="76" height="22" rx="11" fill="#38bdf8"/>
          <rect x="255" y="96" width="58" height="22" rx="11" fill="#34d399"/>
          <rect x="255" y="137" width="84" height="22" rx="11" fill="#fbbf24"/>
        </g>
      </svg>
    `,
  },
  {
    name: 'banner-buyback-guide',
    isBanner: true,
    width: 1280,
    height: 360,
    badge: 'BUYBACK & RECYCLE GUIDE',
    title: '読み終えた漫画・円盤・ゲーム・トレカ宅配買取',
    subtitle: '送料無料の宅配キット対応サービスを比較してコレクションを賢く整理',
    accent: '#f59e0b',
    accentSoft: '#fde68a',
    glow: 'rgba(245, 158, 11, 0.34)',
    svgArtwork: `
      <svg viewBox="0 0 1280 360" width="1280" height="360" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(885, 72)">
          <rect x="18" y="38" width="165" height="145" rx="16" fill="rgba(245,158,11,0.18)" stroke="#fbbf24" stroke-width="3.5"/>
          <line x1="18" y1="78" x2="183" y2="78" stroke="#fbbf24" stroke-width="3"/>
          <rect x="75" y="95" width="50" height="30" rx="6" fill="#fbbf24"/>
          <path d="M210 112 L270 112 M250 86 L276 112 L250 138" fill="none" stroke="#34d399" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="315" cy="112" r="42" fill="rgba(16,185,129,0.22)" stroke="#34d399" stroke-width="3.5"/>
          <text x="315" y="124" text-anchor="middle" fill="#6ee7b7" font-size="38" font-weight="900">¥</text>
        </g>
      </svg>
    `,
  },
];

function hasExistingAsset(outDir, name) {
  return ['.png', '.jpg', '.jpeg', '.webp'].some((ext) =>
    fs.existsSync(path.join(outDir, `${name}${ext}`)),
  );
}

function main() {
  const onlyMissing = process.argv.includes('--only-missing');
  const filterArg = process.argv.find((arg) => arg.startsWith('--filter='));
  const filterSet = filterArg
    ? new Set(
        filterArg
          .slice('--filter='.length)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      )
    : null;

  const browserPath = findHeadlessBrowser();
  const outDir = path.join(process.cwd(), 'assets', 'thumbnails');
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-thumbs-'));

  let generatedCount = 0;
  let skippedCount = 0;

  try {
    for (const spec of THUMBNAIL_SPECS) {
      if (filterSet && !filterSet.has(spec.name)) {
        continue;
      }
      if (onlyMissing && hasExistingAsset(outDir, spec.name)) {
        console.log(`⏭ Skipped existing asset for ${spec.name}`);
        skippedCount += 1;
        continue;
      }

      const htmlPath = path.join(tmpDir, `${spec.name}.html`);
      const pngPath = path.join(outDir, `${spec.name}.png`);
      const width = spec.width ?? 1280;
      const height = spec.height ?? 720;
      const htmlContent = spec.isBanner ? buildBannerPageHtml(spec) : buildPageHtml(spec);
      fs.writeFileSync(htmlPath, htmlContent, 'utf8');

      const fileUri = pathToFileURL(htmlPath).href;
      execFileSync(
        browserPath,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          `--window-size=${width},${height}`,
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
      generatedCount += 1;
      console.log(`✅ Generated ${spec.name}.png (${stat.size} bytes)`);
    }
    console.log(`完了: 生成 ${generatedCount} 件 / スキップ ${skippedCount} 件`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
