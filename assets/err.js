// Сборщик ошибок страницы → событие Umami "js-error" {t, msg, src, page}.
// Изолирован: всё внутри try/catch, чужой код не трогает, при своей поломке молчит.
// Подключать defer сразу после скрипта Umami. Имена файлов юзера и query-строки в событие не пишутся.
(() => {
  try {
    const MAX = 5, seen = new Set(), q = [];
    const own = (u) => { try { return new URL(u, location.href).origin === location.origin; } catch { return false; } };
    const path = (u) => { try { const x = new URL(u, location.href); return x.origin === location.origin ? x.pathname : x.origin; } catch { return ''; } };
    const clean = (s) => String(s ?? '')
      .replace(/^Uncaught /, '')
      .replace(/\S+\.(mov|mp4|mkv|webm|ts|mts|m2ts|avi|wmv|mpg|mpeg|m4v|3gp|flv|ogg|mp3|wav|aac|flac|m4a|mka|srt|ass|vtt|zip)\b/gi, '[file]')
      .replace(/\s+/g, ' ').slice(0, 400);
    let timer = 0, tries = 0;
    const flush = () => {
      try {
        if (!q.length) return;
        if (window.umami && typeof window.umami.track === 'function') {
          for (const e of q.splice(0)) window.umami.track('js-error', e);
          return;
        }
        if (tries++ > 20) { q.length = 0; return; } // Umami не пришёл за 10 с — не копим
        clearTimeout(timer); timer = setTimeout(flush, 500);
      } catch { /* молчим */ }
    };
    const send = (e) => {
      try {
        const key = e.t + '|' + e.msg + '|' + e.src + '|' + e.page;
        if (seen.has(key) || seen.size >= MAX) return;
        seen.add(key); q.push(e); flush();
      } catch { /* молчим */ }
    };
    addEventListener('error', (ev) => {
      try {
        if (ev.target && ev.target !== window) { // не загрузился наш ресурс (script, стиль, картинка)
          const u = ev.target.src || ev.target.href || '';
          if (!u || !own(u)) return;
          send({ t: 'res', msg: (ev.target.tagName || 'resource').toLowerCase() + ' failed to load', src: path(u), page: location.pathname });
          return;
        }
        const f = ev.filename || '';
        if ((f && !own(f)) || ev.message === 'Script error.') return; // чужой скрипт: блокировщики, расширения
        send({ t: 'err', msg: clean(ev.message || (ev.error && ev.error.message) || ''), src: f ? path(f) + ':' + ev.lineno + ':' + ev.colno : '', page: location.pathname });
      } catch { /* молчим */ }
    }, true);
    addEventListener('unhandledrejection', (ev) => {
      try {
        const r = ev.reason;
        send({ t: 'prom', msg: clean(r && r.message ? (r.name || 'Error') + ': ' + r.message : r), src: '', page: location.pathname });
      } catch { /* молчим */ }
    });
  } catch { /* молчим */ }
})();
