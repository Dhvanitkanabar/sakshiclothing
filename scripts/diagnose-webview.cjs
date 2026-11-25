/**
 * Chrome DevTools Protocol inspector for Android WebView over adb forward
 */
const http = require('http');

async function getPages() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9223/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function runDiagnosis() {
  const pages = await getPages();
  console.log('Available WebView targets:', pages.length);
  const activePage = pages.find(p => p.url && p.url.includes('sakshiclothing.store')) || pages[0];
  if (!activePage) {
    console.error('No active WebView target found!');
    process.exit(1);
  }
  console.log(`Connecting to: ${activePage.title} (${activePage.url})`);

  const ws = new WebSocket(activePage.webSocketDebuggerUrl);
  let id = 1;
  const callbacks = new Map();

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = id++;
      callbacks.set(msgId, { resolve, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && callbacks.has(data.id)) {
      const cb = callbacks.get(data.id);
      callbacks.delete(data.id);
      if (data.error) {
        cb.reject(data.error);
      } else {
        cb.resolve(data.result);
      }
    }
  };

  ws.onopen = async () => {
    console.log('Connected to CDP via WebSocket!');
    try {
      // 1. Evaluate layout dimensions & safe-areas
      const evalExpr = `
        (() => {
          const docEl = document.documentElement;
          const body = document.body;

          const header = document.querySelector('header');
          const headerRect = header ? header.getBoundingClientRect() : null;

          const bottomNav = document.querySelector('nav[aria-label="Mobile Navigation"]');
          const bottomNavRect = bottomNav ? bottomNav.getBoundingClientRect() : null;

          const whatsapp = document.querySelector('aside[aria-label="Quick Customer Support"]');
          const whatsappRect = whatsapp ? whatsapp.getBoundingClientRect() : null;

          const cookieBanner = document.querySelector('aside[aria-label="Cookie and Privacy Consent Banner"]');
          const cookieRect = cookieBanner ? cookieBanner.getBoundingClientRect() : null;

          // Check hit-testing on BottomNav items
          const navHits = [];
          if (bottomNavRect && bottomNav) {
            const items = bottomNav.querySelectorAll('button, a');
            items.forEach((item, idx) => {
              const r = item.getBoundingClientRect();
              const cx = r.left + r.width / 2;
              const cy = r.top + r.height / 2;
              const hit = document.elementFromPoint(cx, cy);
              navHits.push({
                index: idx,
                text: item.innerText.trim() || item.getAttribute('aria-label'),
                rect: { left: r.left, top: r.top, width: r.width, height: r.height },
                hitElement: hit ? (hit.tagName + (hit.className ? '.' + hit.className.slice(0, 30) : '')) : null,
                hitItemOrChild: item.contains(hit)
              });
            });
          }

          // Check hit-testing on WhatsApp button
          let whatsappHit = null;
          if (whatsappRect && whatsapp) {
            const btn = whatsapp.querySelector('a');
            if (btn) {
              const r = btn.getBoundingClientRect();
              const cx = r.left + r.width / 2;
              const cy = r.top + r.height / 2;
              const hit = document.elementFromPoint(cx, cy);
              whatsappHit = {
                rect: { left: r.left, top: r.top, width: r.width, height: r.height },
                hitElement: hit ? (hit.tagName + '.' + (hit.className || '').slice(0, 30)) : null,
                hitBtn: btn.contains(hit)
              };
            }
          }

          // Check horizontal overflow rails
          const allEls = document.querySelectorAll('*');
          const rails = [];
          allEls.forEach(el => {
            const cs = window.getComputedStyle(el);
            if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth) {
              rails.push({
                tag: el.tagName,
                class: el.className ? el.className.slice(0, 50) : '',
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                touchAction: cs.touchAction,
                overflowX: cs.overflowX
              });
            }
          });

          // Compute safe areas
          const div = document.createElement('div');
          div.style.paddingTop = 'env(safe-area-inset-top, 0px)';
          div.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
          div.style.position = 'fixed';
          div.style.visibility = 'hidden';
          document.body.appendChild(div);
          const compDiv = window.getComputedStyle(div);
          const envTop = compDiv.paddingTop;
          const envBottom = compDiv.paddingBottom;
          div.remove();

          return {
            window: {
              innerWidth: window.innerWidth,
              innerHeight: window.innerHeight,
              devicePixelRatio: window.devicePixelRatio,
              scrollWidth: docEl.scrollWidth,
              clientWidth: docEl.clientWidth,
              hasHorizontalPageOverflow: docEl.scrollWidth > docEl.clientWidth
            },
            envSafeAreas: {
              envTop,
              envBottom,
              cssSafeTop: getComputedStyle(docEl).getPropertyValue('--safe-top') || 'unset',
              cssSafeBottom: getComputedStyle(docEl).getPropertyValue('--safe-bottom') || 'unset'
            },
            header: headerRect,
            bottomNav: bottomNavRect,
            whatsapp: whatsappRect,
            cookieBanner: cookieRect,
            navHits,
            whatsappHit,
            railsCount: rails.length,
            rails: rails.slice(0, 10),
            userAgent: navigator.userAgent
          };
        })()
      `;

      const result = await sendCommand('Runtime.evaluate', {
        expression: evalExpr,
        returnByValue: true
      });

      console.log('\n=== REAL WEBVIEW DIAGNOSTIC RESULTS ===');
      console.log(JSON.stringify(result.result.value, null, 2));

      ws.close();
      process.exit(0);
    } catch (err) {
      console.error('Diagnostic error:', err);
      ws.close();
      process.exit(1);
    }
  };

  ws.onerror = (e) => {
    console.error('WebSocket error:', e);
    process.exit(1);
  };
}

runDiagnosis().catch(e => {
  console.error(e);
  process.exit(1);
});
