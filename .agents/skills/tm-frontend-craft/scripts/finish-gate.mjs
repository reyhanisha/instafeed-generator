#!/usr/bin/env node
/**
 * TM Frontend Craft — Local Multi-Viewport Finish Gate Checker
 * Zero external dependencies (uses Node 22+/25 built-in WebSocket + fetch against local Chrome/Edge CDP).
 * Security invariant: strictly restricts target URLs to localhost / 127.0.0.1 / [::1].
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function parseArgs(argv) {
    const urls = [];
    let viewportsRaw = '1440x900,768x1024,375x812';
    let jsonMode = false;
    let timeoutMs = 15000;

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--url' && argv[i + 1]) {
            urls.push(argv[++i]);
        } else if (arg.startsWith('--url=')) {
            urls.push(arg.slice('--url='.length));
        } else if (arg === '--viewports' && argv[i + 1]) {
            viewportsRaw = argv[++i];
        } else if (arg.startsWith('--viewports=')) {
            viewportsRaw = arg.slice('--viewports='.length);
        } else if (arg === '--timeout' && argv[i + 1]) {
            timeoutMs = Math.max(3000, Number(argv[++i]) || 15000);
        } else if (arg === '--json') {
            jsonMode = true;
        } else if (arg === '--help' || arg === '-h') {
            printUsage();
            process.exit(0);
        }
    }

    const viewports = viewportsRaw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => {
            const m = /^(\d{3,4})x(\d{3,4})$/i.exec(v);
            if (!m) {
                throw new Error(`Invalid viewport "${v}". Expected WxH such as 1440x900.`);
            }
            return { width: Number(m[1]), height: Number(m[2]), label: `${m[1]}x${m[2]}` };
        });

    if (urls.length === 0) {
        printUsage();
        throw new Error('At least one --url http://localhost:... argument is required.');
    }

    const validatedUrls = urls.map(assertLocalUrl);
    return { urls: validatedUrls, viewports, jsonMode, timeoutMs };
}

function printUsage() {
    console.log(
        [
            'Usage:',
            '  node .agents/skills/tm-frontend-craft/scripts/finish-gate.mjs --url http://localhost:8000/blogs [--url ...] [--viewports 1440x900,768x1024,375x812] [--timeout 15000] [--json]',
            '',
            'Security: Only localhost / 127.0.0.1 / [::1] HTTP(S) URLs are allowed.',
        ].join('\n')
    );
}

function assertLocalUrl(rawUrl) {
    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new Error(`Invalid URL: "${rawUrl}"`);
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Disallowed protocol "${parsed.protocol}" for "${rawUrl}". Only http/https is supported.`);
    }

    const host = parsed.hostname.toLowerCase();
    if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
        throw new Error(
            `Security policy violation: "${rawUrl}" is non-local. Finish Gate only inspects localhost / 127.0.0.1 / [::1].`
        );
    }

    return parsed.toString();
}

function findBrowserExecutable() {
    const candidates = [
        process.env.CHROME_PATH,
        process.env.PUPPETEER_EXECUTABLE_PATH,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(os.homedir(), 'AppData\\Local\\Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ].filter(Boolean);

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }

    throw new Error(
        'No local Chrome/Chromium/Edge binary found. Install Chrome or set CHROME_PATH env variable.'
    );
}

async function launchBrowserWithCdp(chromePath) {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-finish-gate-'));
    const args = [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        'about:blank',
    ];

    const proc = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });

    const wsEndpoint = await new Promise((resolve, reject) => {
        let stderrBuf = '';
        const timer = setTimeout(() => {
            reject(new Error(`Timed out waiting for Chrome CDP endpoint. Output: ${stderrBuf.slice(0, 500)}`));
        }, 12000);

        const onData = (chunk) => {
            stderrBuf += chunk.toString('utf8');
            const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuf);
            if (m) {
                clearTimeout(timer);
                proc.stderr.off('data', onData);
                resolve(m[1].trim());
            }
        };

        proc.stderr.on('data', onData);
        proc.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`Chrome exited prematurely with code ${code}. ${stderrBuf.slice(0, 500)}`));
        });
    });

    // Query /json/list to get an existing page target WebSocket URL
    const httpBase = wsEndpoint.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/browser\/.*$/, '');
    const res = await fetch(`${httpBase}/json/list`);
    const targets = await res.json();
    let pageTarget = Array.isArray(targets) ? targets.find((t) => t.type === 'page') : null;
    if (!pageTarget) {
        const created = await fetch(`${httpBase}/json/new?about:blank`, { method: 'PUT' });
        pageTarget = await created.json();
    }

    if (!pageTarget?.webSocketDebuggerUrl) {
        throw new Error('Failed to acquire CDP page WebSocket target.');
    }

    const cleanup = () => {
        try {
            if (!proc.killed) proc.kill();
        } catch {}
        try {
            fs.rmSync(userDataDir, { recursive: true, force: true });
        } catch {}
    };

    return { wsUrl: pageTarget.webSocketDebuggerUrl, cleanup };
}

class CdpClient {
    constructor(wsUrl) {
        this.wsUrl = wsUrl;
        this.nextId = 1;
        this.pending = new Map();
        this.listeners = new Map();
        this.ws = null;
    }

    async connect() {
        await new Promise((resolve, reject) => {
            const ws = new globalThis.WebSocket(this.wsUrl);
            this.ws = ws;
            ws.addEventListener('open', () => resolve());
            ws.addEventListener('error', (err) => reject(new Error(`CDP WebSocket error: ${err?.message || 'unknown'}`)));
            ws.addEventListener('message', (event) => {
                const msg = JSON.parse(String(event.data));
                if (msg.id && this.pending.has(msg.id)) {
                    const { resolve: res, reject: rej } = this.pending.get(msg.id);
                    this.pending.delete(msg.id);
                    if (msg.error) {
                        rej(new Error(`CDP error (${msg.error.code}): ${msg.error.message}`));
                    } else {
                        res(msg.result);
                    }
                } else if (msg.method) {
                    const set = this.listeners.get(msg.method);
                    if (set) {
                        for (const fn of set) fn(msg.params || {});
                    }
                }
            });
        });
    }

    on(method, fn) {
        if (!this.listeners.has(method)) {
            this.listeners.set(method, new Set());
        }
        this.listeners.get(method).add(fn);
    }

    offAll(method) {
        this.listeners.delete(method);
    }

    send(method, params = {}, timeoutMs = 15000) {
        return new Promise((resolve, reject) => {
            const id = this.nextId++;
            const timer = setTimeout(() => {
                this.pending.delete(id);
                reject(new Error(`CDP command timed out: ${method}`));
            }, timeoutMs);

            this.pending.set(id, {
                resolve: (val) => {
                    clearTimeout(timer);
                    resolve(val);
                },
                reject: (err) => {
                    clearTimeout(timer);
                    reject(err);
                },
            });

            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    close() {
        try {
            this.ws?.close();
        } catch {}
    }
}

/**
 * In-page deterministic DOM & CSS metric audit script.
 * Returns only structured numeric stats, rule verdicts, and CSS selector identifiers (never dumps full text).
 */
function buildInPageAuditScript(expectedWidth, expectedHeight) {
    return `(() => {
    const expectedVw = ${Number(expectedWidth)};
    const expectedVh = ${Number(expectedHeight)};
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = expectedVw <= 480;
    const isMobileOrTablet = expectedVw <= 991;

    const describeEl = (el) => {
        if (!el || !el.tagName) return 'unknown';
        const tag = el.tagName.toLowerCase();
        const id = el.id ? '#' + el.id : '';
        const cls = typeof el.className === 'string' && el.className.trim()
            ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.')
            : '';
        return tag + id + cls;
    };

    const isVisible = (el) => {
        if (!el) return false;
        if (el.closest('[aria-hidden="true"]')) return false;
        const closedDetails = el.closest('details:not([open])');
        if (closedDetails && !el.closest('summary')) return false;
        if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
            return false;
        }
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0.5 && r.height > 0.5;
    };

    const results = [];
    const addResult = (rule, status, detail, samples = []) => {
        results.push({ rule, status, detail, samples: samples.slice(0, 5) });
    };

    // 1. Horizontal spill & viewport meta sanity
    const docScroll = Math.ceil(document.documentElement.scrollWidth);
    const hasViewportMeta = Boolean(document.querySelector('meta[name="viewport"][content*="width=device-width"]'));
    if (isMobile && !hasViewportMeta) {
        addResult('mobile-viewport-meta', 'FAIL', 'Missing <meta name="viewport" content="width=device-width, initial-scale=1">');
    } else {
        addResult('mobile-viewport-meta', 'PASS', 'Viewport meta configured');
    }

    if (docScroll > expectedVw + 2 || vw > expectedVw + 2) {
        const culprits = [];
        for (const el of document.querySelectorAll('body *')) {
            if (!isVisible(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.right > expectedVw + 2) {
                culprits.push(describeEl(el) + ' (right=' + Math.round(r.right) + 'px > ' + expectedVw + 'px)');
                if (culprits.length >= 5) break;
            }
        }
        addResult('spill-horizontal', 'FAIL', 'scrollWidth=' + docScroll + 'px, innerWidth=' + vw + 'px exceeds target ' + expectedVw + 'px', culprits);
    } else {
        addResult('spill-horizontal', 'PASS', 'scrollWidth ' + docScroll + 'px <= target ' + expectedVw + 'px');
    }

    // 2. Negative margin collision (guards tm-web base.blade.php <=991px -3rem section pull-up bug)
    if (isMobileOrTablet) {
        const badSections = [];
        const sections = Array.from(document.querySelectorAll('section, .tm-contributors-section'));
        sections.forEach((sec, idx) => {
            if (idx === 0 || !isVisible(sec)) return;
            const mt = parseFloat(getComputedStyle(sec).marginTop);
            if (mt < -8) {
                badSections.push(describeEl(sec) + ' (margin-top=' + mt.toFixed(1) + 'px)');
            }
        });
        if (badSections.length > 0) {
            addResult('negative-margin-collision', 'FAIL', badSections.length + ' inner section(s) have negative margin-top <= -8px on mobile/tablet', badSections);
        } else {
            addResult('negative-margin-collision', 'PASS', 'No inner sections pulled up with negative margin');
        }
    } else {
        addResult('negative-margin-collision', 'PASS', 'Desktop viewport (>991px)');
    }

    // 3. Block & section overlap check
    const blockCandidates = Array.from(document.querySelectorAll('main > *, article > section, article > div, article > aside, section, .tm-author, .tm-contributors-section, .tm-engagement-card'));
    const flowBlocks = blockCandidates.filter((el) => {
        if (!isVisible(el)) return false;
        const st = getComputedStyle(el);
        if (['fixed', 'sticky', 'absolute'].includes(st.position)) return false;
        const r = el.getBoundingClientRect();
        return r.height >= 24 && r.width >= 100;
    });
    const overlaps = [];
    for (let i = 0; i < flowBlocks.length; i++) {
        const a = flowBlocks[i];
        const ra = a.getBoundingClientRect();
        for (let j = i + 1; j < flowBlocks.length; j++) {
            const b = flowBlocks[j];
            if (a.contains(b) || b.contains(a)) continue;
            const rb = b.getBoundingClientRect();
            const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
            const iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
            if (ix > 8 && iy > 6) {
                overlaps.push(describeEl(a) + ' <-> ' + describeEl(b) + ' (overlap ' + Math.round(iy) + 'px)');
                if (overlaps.length >= 5) break;
            }
        }
        if (overlaps.length >= 5) break;
    }
    if (overlaps.length > 0) {
        addResult('no-element-overlap', 'FAIL', overlaps.length + ' unintended layout overlap(s) detected', overlaps);
    } else {
        addResult('no-element-overlap', 'PASS', 'No colliding flow blocks');
    }

    // 3b. Sticky sidebar overflow & bottom-band overlap check
    const stickySidebar = document.querySelector('.tm-post-sidebar');
    if (stickySidebar && isVisible(stickySidebar)) {
        const sbStyle = getComputedStyle(stickySidebar);
        const sbOverflow = stickySidebar.scrollHeight > stickySidebar.clientHeight + 4 && sbStyle.overflowY === 'visible';
        const prevY = window.scrollY;
        window.scrollTo(0, document.body.scrollHeight);
        const sbRect = stickySidebar.getBoundingClientRect();
        const relatedBand = document.querySelector('.tm-related-band');
        const relRect = relatedBand && isVisible(relatedBand) ? relatedBand.getBoundingClientRect() : null;
        const clipsVertical = ['auto', 'scroll', 'hidden', 'clip'].includes(sbStyle.overflowY);
        const cardSpill = Array.from(stickySidebar.children).some((child) => {
            if (!isVisible(child)) return false;
            const cr = child.getBoundingClientRect();
            const effectiveBottom = clipsVertical ? Math.min(cr.bottom, sbRect.bottom) : cr.bottom;
            return relRect && effectiveBottom > relRect.top + 4 && cr.right > relRect.left;
        });
        window.scrollTo(0, prevY);

        if (sbOverflow || cardSpill || (relRect && sbRect.bottom > relRect.top + 4)) {
            addResult(
                'sticky-sidebar-overflow',
                'FAIL',
                'Sticky sidebar overflows bounds (scrollH=' + stickySidebar.scrollHeight + ', clientH=' + stickySidebar.clientHeight + ', overflowY=' + sbStyle.overflowY + ')'
            );
        } else {
            addResult('sticky-sidebar-overflow', 'PASS', 'Sticky sidebar contained inside layout bounds');
        }
    } else {
        addResult('sticky-sidebar-overflow', 'PASS', 'No active sticky sidebar');
    }

    // 4. Container overflow clip check
    const clipped = [];
    for (const el of document.querySelectorAll('.card, [class*="tm-"], article, section h1, section h2, section h3')) {
        if (!isVisible(el)) continue;
        const st = getComputedStyle(el);
        if (['auto', 'scroll'].includes(st.overflowX) || st.textOverflow === 'ellipsis' || el.classList.contains('text-truncate')) continue;
        if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 6 && st.overflowX !== 'visible') {
            clipped.push(describeEl(el) + ' (scroll=' + el.scrollWidth + ' > client=' + el.clientWidth + ')');
            if (clipped.length >= 5) break;
        }
    }
    if (clipped.length > 0) {
        addResult('container-overflow-clip', 'WARN', clipped.length + ' element(s) clipping horizontal inner width', clipped);
    } else {
        addResult('container-overflow-clip', 'PASS', 'No unintentional container width clipping');
    }

    // 5. Images loaded, alt, & aspect distortion
    const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
        const st = getComputedStyle(img);
        return st.display !== 'none' && st.visibility !== 'hidden';
    });
    const brokenImgs = [];
    const missingAlt = [];
    const aspectIssues = [];
    for (const img of imgs) {
        const r = img.getBoundingClientRect();
        if (r.width < 1 && r.height < 1 && img.loading === 'lazy') {
            continue;
        }
        if (img.loading === 'lazy' && (!img.complete || img.naturalWidth === 0)) {
            // Skip below-fold un-scrolled lazy images only if outside current viewport + not started
            if (r.top > vh * 1.5 && img.naturalWidth === 0 && !img.complete) continue;
        }
        if (img.complete && img.naturalWidth === 0) {
            brokenImgs.push(describeEl(img) + ' src=' + (img.getAttribute('src') || '').slice(0, 60));
        }
        if (img.getAttribute('aria-hidden') !== 'true' && !img.hasAttribute('alt')) {
            missingAlt.push(describeEl(img));
        }
        if (img.complete && img.naturalWidth > 20 && r.width > 40 && r.height > 40) {
            const st = getComputedStyle(img);
            if (!['cover', 'contain', 'scale-down'].includes(st.objectFit)) {
                const natRatio = img.naturalWidth / img.naturalHeight;
                const renRatio = r.width / r.height;
                const distortion = Math.max(natRatio / renRatio, renRatio / natRatio);
                if (distortion > 1.8) {
                    aspectIssues.push(describeEl(img) + ' (distortion ' + distortion.toFixed(2) + 'x)');
                }
            }
        }
    }
    addResult('images-loaded', brokenImgs.length ? 'FAIL' : 'PASS', brokenImgs.length ? brokenImgs.length + ' broken image(s)' : imgs.length + ' active image(s) healthy', brokenImgs);
    addResult('images-alt', missingAlt.length ? 'WARN' : 'PASS', missingAlt.length ? missingAlt.length + ' image(s) missing alt attribute' : 'All visible images carry alt attribute', missingAlt);
    addResult('images-aspect-sanity', aspectIssues.length ? 'WARN' : 'PASS', aspectIssues.length ? aspectIssues.length + ' stretched image(s)' : 'Aspect ratios healthy', aspectIssues);

    // 6. Heading hierarchy & single H1
    const h1s = Array.from(document.querySelectorAll('h1')).filter(isVisible);
    if (h1s.length > 1) {
        addResult('heading-single-h1', 'FAIL', 'Multiple visible <h1> elements (' + h1s.length + ')', h1s.map(describeEl));
    } else if (h1s.length === 0) {
        addResult('heading-single-h1', 'WARN', 'No visible <h1> detected');
    } else {
        addResult('heading-single-h1', 'PASS', 'Single <h1> present');
    }

    const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(isVisible);
    const skippedHeadings = [];
    let prevLevel = 0;
    for (const h of headings) {
        const level = Number(h.tagName.slice(1));
        if (prevLevel > 0 && level > prevLevel + 1) {
            skippedHeadings.push('h' + prevLevel + ' -> h' + level + ' (' + describeEl(h) + ')');
        }
        prevLevel = level;
    }
    addResult('heading-hierarchy', skippedHeadings.length ? 'WARN' : 'PASS', skippedHeadings.length ? 'Heading level jump(s) found' : headings.length + ' visible heading(s) sequential', skippedHeadings);

    // 7. Accessible control names & mobile tap targets
    const interactives = Array.from(document.querySelectorAll('button, a[href], input[type="submit"], input[type="button"]')).filter(isVisible);
    const unnamedControls = [];
    const tinyControls = [];
    const sub44Controls = [];
    for (const ctrl of interactives) {
        const text = (ctrl.textContent || ctrl.innerText || ctrl.value || '').trim();
        const label = (ctrl.getAttribute('aria-label') || ctrl.getAttribute('title') || '').trim();
        const imgAlt = ctrl.querySelector('img[alt]')?.getAttribute('alt')?.trim() || '';
        const hasLabelledBy = ctrl.hasAttribute('aria-labelledby');
        if (!text && !label && !imgAlt && !hasLabelledBy) {
            unnamedControls.push(describeEl(ctrl));
        }

        if (isMobile) {
            const r = ctrl.getBoundingClientRect();
            const st = getComputedStyle(ctrl);
            const inBreadcrumb = Boolean(ctrl.closest('nav[aria-label="breadcrumb"], .tm-editorial-crumbs'));
            const isInlineLink = ctrl.tagName === 'A' && !ctrl.className.includes('btn') && !ctrl.className.includes('tm-share') && !ctrl.className.includes('tm-toc');
            if (!inBreadcrumb && !isInlineLink && r.height > 0 && r.width > 0) {
                if (r.height < 30 && !ctrl.classList.contains('btn-close') && !ctrl.classList.contains('tm-banner-close') && !ctrl.classList.contains('cnvs-hamburger')) {
                    tinyControls.push(describeEl(ctrl) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
                } else if (r.height < 40 && (ctrl.tagName === 'BUTTON' || ctrl.className.includes('btn') || ctrl.className.includes('tm-share')) && !ctrl.classList.contains('tm-banner-close') && !ctrl.classList.contains('cnvs-hamburger')) {
                    sub44Controls.push(describeEl(ctrl) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
                }
            }
        }
    }
    addResult('interactive-accessible-name', unnamedControls.length ? 'FAIL' : 'PASS', unnamedControls.length ? unnamedControls.length + ' control(s) missing accessible name' : 'All visible interactive controls named', unnamedControls);
    if (isMobile) {
        const tapStatus = tinyControls.length ? 'FAIL' : (sub44Controls.length ? 'WARN' : 'PASS');
        const tapSamples = [...tinyControls, ...sub44Controls];
        addResult('tap-targets-mobile', tapStatus, tapStatus === 'PASS' ? 'Mobile touch controls well-sized' : tinyControls.length + ' <30px, ' + sub44Controls.length + ' <42px controls', tapSamples);
    } else {
        addResult('tap-targets-mobile', 'PASS', 'Desktop/tablet viewport');
    }

    // 8. Text contrast spot check (WCAG AA)
    const parseRgb = (str) => {
        const m = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(str);
        if (!m) return null;
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const relLum = ({ r, g, b }) => {
        const t = [r, g, b].map((c) => {
            const s = c / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
    };
    const resolveBg = (el) => {
        let cur = el;
        while (cur) {
            const bg = parseRgb(getComputedStyle(cur).backgroundColor);
            if (bg && bg.a > 0.2) return bg;
            cur = cur.parentElement;
        }
        return { r: 255, g: 255, b: 255, a: 1 };
    };
    const lowContrast = [];
    const textEls = Array.from(document.querySelectorAll('h1, h2, h3, p, .btn, button')).filter(isVisible).slice(0, 60);
    for (const el of textEls) {
        if (!(el.innerText || '').trim()) continue;
        const st = getComputedStyle(el);
        const fg = parseRgb(st.color);
        const bg = resolveBg(el);
        if (!fg || !bg || fg.a < 0.5) continue;
        const l1 = relLum(fg);
        const l2 = relLum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const fs = parseFloat(st.fontSize) || 16;
        const fw = parseInt(st.fontWeight, 10) || 400;
        const isLarge = fs >= 24 || (fs >= 18.66 && fw >= 700);
        const minRatio = isLarge ? 3.0 : 4.5;
        if (ratio < minRatio) {
            lowContrast.push(describeEl(el) + ' (' + ratio.toFixed(2) + ':1 < ' + minRatio + ')');
            if (lowContrast.length >= 5) break;
        }
    }
    addResult('contrast-check', lowContrast.length ? 'WARN' : 'PASS', lowContrast.length ? lowContrast.length + ' low-contrast text sample(s)' : 'Sampled text meets WCAG AA', lowContrast);

    // 9. Placeholder copy detection
    const bodyTextLower = (document.body?.innerText || '').toLowerCase();
    const placeholders = ['lorem ipsum', 'your headline here', 'insert text here', '[placeholder]'];
    const foundPlaceholders = placeholders.filter((p) => bodyTextLower.includes(p));
    addResult('zero-placeholder-copy', foundPlaceholders.length ? 'FAIL' : 'PASS', foundPlaceholders.length ? 'Placeholder copy detected' : 'No template placeholder copy', foundPlaceholders);

    // 10. Hero fold presence (check main hero heading or action above fold)
    const primaryTarget = document.querySelector('h1, .tm-pillar-hero, .tm-blog-topbar, main');
    if (primaryTarget && isVisible(primaryTarget)) {
        const pr = primaryTarget.getBoundingClientRect();
        addResult('hero-fold-visible', pr.top < vh ? 'PASS' : 'WARN', 'Primary anchor starts at y=' + Math.round(pr.top) + 'px (fold=' + vh + 'px)');
    } else {
        addResult('hero-fold-visible', 'WARN', 'No primary heading/hero anchor found');
    }

    return results;
})()`;
}

async function auditReducedMotion(cdp) {
    await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    const evalRes = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
            const stuck = [];
            for (const el of document.querySelectorAll('h1, h2, main, section, article')) {
                const st = getComputedStyle(el);
                if (st.display === 'none') continue;
                if (Number(st.opacity) === 0 || st.visibility === 'hidden') {
                    stuck.push(el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\\s+/)[0] : ''));
                    if (stuck.length >= 5) break;
                }
            }
            return stuck;
        })()`,
        returnByValue: true,
    });
    await cdp.send('Emulation.setEmulatedMedia', { features: [] });
    const stuck = evalRes?.result?.value || [];
    return {
        rule: 'reduced-motion-safe',
        status: stuck.length ? 'FAIL' : 'PASS',
        detail: stuck.length ? `${stuck.length} section/heading element(s) hidden under reduced-motion` : 'All core sections remain visible under reduced motion',
        samples: stuck,
    };
}

async function run() {
    const config = parseArgs(process.argv.slice(2));
    const chromePath = findBrowserExecutable();
    const { wsUrl, cleanup } = await launchBrowserWithCdp(chromePath);
    const cdp = new CdpClient(wsUrl);

    const report = {
        checkedAt: new Date().toISOString(),
        urls: [],
        summary: { pass: 0, warn: 0, fail: 0 },
    };

    try {
        await cdp.connect();
        await cdp.send('Page.enable');
        await cdp.send('Runtime.enable');
        await cdp.send('Network.enable');

        for (const url of config.urls) {
            const urlEntry = { url, viewports: [] };
            const origin = new URL(url).origin;

            for (const vp of config.viewports) {
                const runtimeErrors = [];
                const failedNetwork = [];
                const onException = (p) => {
                    const desc = p?.exceptionDetails?.exception?.description || p?.exceptionDetails?.text || 'Runtime exception';
                    runtimeErrors.push(String(desc).split('\n')[0].slice(0, 120));
                };
                const onResponse = (p) => {
                    const st = p?.response?.status;
                    const resUrl = p?.response?.url || '';
                    if (st >= 400 && resUrl.startsWith(origin)) {
                        failedNetwork.push(`HTTP ${st}: ${resUrl.slice(0, 100)}`);
                    }
                };

                cdp.on('Runtime.exceptionThrown', onException);
                cdp.on('Network.responseReceived', onResponse);

                await cdp.send('Emulation.setDeviceMetricsOverride', {
                    width: vp.width,
                    height: vp.height,
                    deviceScaleFactor: vp.width <= 480 ? 2 : 1,
                    mobile: vp.width <= 480,
                });

                const loadPromise = new Promise((resolve) => {
                    const timer = setTimeout(resolve, config.timeoutMs);
                    const onLoad = () => {
                        clearTimeout(timer);
                        resolve();
                    };
                    cdp.on('Page.loadEventFired', onLoad);
                });

                await cdp.send('Page.navigate', { url });
                await loadPromise;
                await new Promise((r) => setTimeout(r, 500));

                const evalRes = await cdp.send('Runtime.evaluate', {
                    expression: buildInPageAuditScript(vp.width, vp.height),
                    returnByValue: true,
                });
                const rules = Array.isArray(evalRes?.result?.value) ? evalRes.result.value : [];
                rules.push(await auditReducedMotion(cdp));

                const totalNetAndJsErrors = runtimeErrors.length + failedNetwork.length;
                rules.push({
                    rule: 'console-and-network-errors',
                    status: totalNetAndJsErrors > 0 ? 'FAIL' : 'PASS',
                    detail:
                        totalNetAndJsErrors > 0
                            ? `${runtimeErrors.length} JS exception(s), ${failedNetwork.length} failed same-origin request(s)`
                            : 'Zero JS runtime exceptions & same-origin HTTP >= 400 errors',
                    samples: [...runtimeErrors, ...failedNetwork].slice(0, 5),
                });

                cdp.offAll('Runtime.exceptionThrown');
                cdp.offAll('Network.responseReceived');
                cdp.offAll('Page.loadEventFired');

                for (const r of rules) {
                    if (r.status === 'PASS') report.summary.pass++;
                    else if (r.status === 'WARN') report.summary.warn++;
                    else report.summary.fail++;
                }

                urlEntry.viewports.push({ viewport: vp.label, rules });
            }

            report.urls.push(urlEntry);
        }
    } finally {
        cdp.close();
        cleanup();
    }

    if (config.jsonMode) {
        console.log(JSON.stringify(report, null, 2));
    } else {
        for (const u of report.urls) {
            console.log(`\n=== ${u.url} ===`);
            for (const vp of u.viewports) {
                console.log(`\n  [${vp.viewport}]`);
                for (const r of vp.rules) {
                    const icon = r.status === 'PASS' ? 'PASS' : r.status === 'WARN' ? 'WARN' : 'FAIL';
                    console.log(`    ${icon.padEnd(4)}  ${r.rule.padEnd(28)}  ${r.detail}`);
                    if (r.samples && r.samples.length > 0) {
                        for (const s of r.samples) {
                            console.log(`          -> ${s}`);
                        }
                    }
                }
            }
        }
        console.log(`\nSummary: ${report.summary.pass} PASS | ${report.summary.warn} WARN | ${report.summary.fail} FAIL`);
        console.log(report.summary.fail === 0 ? 'GATE: PASS' : 'GATE: FAIL');
    }

    process.exit(report.summary.fail === 0 ? 0 : 1);
}

run().catch((err) => {
    console.error(`FINISH GATE ERROR: ${err.message}`);
    process.exit(2);
});
