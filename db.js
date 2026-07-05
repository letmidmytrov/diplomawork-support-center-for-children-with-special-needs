/* =============================================================
 * Largerthan JSON DB
 * --------------------------------------------------------------
 * Гібридна "база даних" для статичного сайту:
 *   - Сід-дані (services, programs, gallery, blog, faq, ...)
 *     завантажуються з data/db.json (read-only).
 *   - Користувацькі дані (donations, volunteers, contacts,
 *     subscribers, likes, comments, achievements, prefs)
 *     зберігаються у localStorage у JSON-форматі.
 *
 * API:
 *   await DB.ready()                – чекаємо завантаження seed
 *   DB.seed.services / programs ... – read-only
 *   DB.add(table, item)             – додає у localStorage таблицю
 *   DB.list(table)                  – повертає [] усі записи
 *   DB.clear(table)                 – очищає таблицю
 *   DB.totals.donationsUah()        – сума ₴
 *   DB.like(id) / DB.likes(id)      – лайки
 *   DB.comment(postId, item)        – коментар
 *   DB.comments(postId)             – список коментарів
 *   DB.checkAchievements()          – перевіряє і повертає нові
 *   DB.exportJson() / importJson()  – експорт/імпорт як JSON-файл
 *
 * Експортується як глобальний `window.DB`.
 * ============================================================= */

(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'lt_';
  const TABLES = [
    'donations',
    'volunteers',
    'contacts',
    'subscribers',
    'likes',
    'comments',
    'achievements',
    'shares',
    'easterEggs',
    'reactions',
  ];

  function readTable(name) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + name);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn('DB read error', name, e);
      return [];
    }
  }

  function writeTable(name, rows) {
    try {
      localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(rows));
    } catch (e) {
      console.warn('DB write error', name, e);
    }
  }

  function uid() {
    return 'r_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  const seed = {
    meta: { version: 0, name: 'empty' },
    stats: {},
    services: [],
    features: [],
    programs: [],
    projects: [],
    gallery: [],
    blog: [],
    testimonials: [],
    faq: [],
    achievements: [],
  };

  let readyPromise = null;

  function loadSeed() {
    if (readyPromise) return readyPromise;
    readyPromise = fetch('data/db.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('fetch failed: ' + r.status);
        return r.json();
      })
      .then((data) => {
        Object.assign(seed, data);
        return seed;
      })
      .catch((err) => {
        // Графічний фолбек — працюємо з порожнім сідом, нічого не падає
        console.warn('[DB] не вдалося завантажити data/db.json:', err);
        return seed;
      });
    return readyPromise;
  }

  function add(table, item) {
    if (!TABLES.includes(table)) {
      console.warn('[DB] unknown table:', table);
      return null;
    }
    const rows = readTable(table);
    const stamped = Object.assign(
      { id: uid(), createdAt: new Date().toISOString() },
      item || {}
    );
    rows.push(stamped);
    writeTable(table, rows);
    return stamped;
  }

  function list(table) {
    if (!TABLES.includes(table)) return [];
    return readTable(table);
  }

  function clear(table) {
    if (!TABLES.includes(table)) return;
    localStorage.removeItem(STORAGE_PREFIX + table);
  }

  function clearAll() {
    TABLES.forEach(clear);
  }

  // -------- лічильники / агрегати ---------------------------------
  const totals = {
    donationsUah() {
      return list('donations').reduce(
        (sum, d) => sum + (Number(d.amount) || 0),
        0
      );
    },
    donationsCount() {
      return list('donations').length;
    },
    volunteersCount() {
      return list('volunteers').length;
    },
    contactsCount() {
      return list('contacts').length;
    },
    subscribersCount() {
      return list('subscribers').length;
    },
    fundsRaisedUah() {
      // комбінуємо seed-початковий пул + поточні пожертви
      return (seed.stats.fundsRaisedUah || 0) + this.donationsUah();
    },
  };

  // -------- лайки -------------------------------------------------
  function like(itemId) {
    const rows = readTable('likes');
    const i = rows.findIndex((r) => r.itemId === itemId);
    if (i >= 0) {
      rows[i].count = (rows[i].count || 1) + 1;
    } else {
      rows.push({ id: uid(), itemId, count: 1, createdAt: new Date().toISOString() });
    }
    writeTable('likes', rows);
    return likes(itemId);
  }
  function likes(itemId) {
    const r = readTable('likes').find((x) => x.itemId === itemId);
    return r ? r.count : 0;
  }

  // -------- коментарі ---------------------------------------------
  function comment(postId, payload) {
    return add('comments', Object.assign({ postId }, payload));
  }
  function comments(postId) {
    return list('comments').filter((c) => c.postId === postId);
  }

  // -------- досягнення --------------------------------------------
  function getAchievementMap() {
    const earned = list('achievements');
    const set = new Set(earned.map((a) => a.aid));
    return { earned, set };
  }

  function checkAchievements(extra) {
    extra = extra || {};
    const ctx = {
      donations: totals.donationsCount(),
      totalDonatedUah: totals.donationsUah(),
      volunteers: totals.volunteersCount(),
      shares: list('shares').length,
      likes: list('likes').reduce((s, x) => s + (x.count || 0), 0),
      easterEgg: list('easterEggs').length,
    };
    Object.assign(ctx, extra);

    const newly = [];
    const { set } = getAchievementMap();
    (seed.achievements || []).forEach((a) => {
      if (set.has(a.id)) return;
      try {
        const safe = a.rule.match(/^[a-zA-Z]+\s*(>=|>|==)\s*\d+(\.\d+)?$/);
        if (!safe) return;
        // eslint-disable-next-line no-new-func
        const fn = new Function(
          'donations',
          'totalDonatedUah',
          'volunteers',
          'shares',
          'likes',
          'easterEgg',
          'return (' + a.rule + ');'
        );
        if (
          fn(
            ctx.donations,
            ctx.totalDonatedUah,
            ctx.volunteers,
            ctx.shares,
            ctx.likes,
            ctx.easterEgg
          )
        ) {
          add('achievements', { aid: a.id, name: a.name, icon: a.icon });
          newly.push(a);
        }
      } catch (e) {
        /* ignore */
      }
    });
    return newly;
  }

  function getEarnedAchievements() {
    const { earned } = getAchievementMap();
    const seedMap = new Map((seed.achievements || []).map((a) => [a.id, a]));
    return earned.map((e) => Object.assign({}, seedMap.get(e.aid) || {}, e));
  }

  // -------- prefs (тема, перший вхід тощо) ------------------------
  const prefs = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(STORAGE_PREFIX + 'pref_' + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      localStorage.setItem(STORAGE_PREFIX + 'pref_' + key, JSON.stringify(value));
    },
  };

  // -------- експорт / імпорт --------------------------------------
  function exportJson() {
    const dump = { exportedAt: new Date().toISOString(), data: {} };
    TABLES.forEach((t) => (dump.data[t] = readTable(t)));
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'largerthan-db-' + Date.now() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 0);
  }

  function importJson(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !parsed.data) throw new Error('Invalid file');
          TABLES.forEach((t) => {
            if (Array.isArray(parsed.data[t])) writeTable(t, parsed.data[t]);
          });
          resolve(parsed);
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  const DB = {
    ready: loadSeed,
    seed,
    add,
    list,
    clear,
    clearAll,
    totals,
    like,
    likes,
    comment,
    comments,
    checkAchievements,
    getEarnedAchievements,
    prefs,
    exportJson,
    importJson,
    TABLES,
  };

  global.DB = DB;
})(window);
