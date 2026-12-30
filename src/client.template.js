/*
 * Claude Desktop · Atelier 3 — an unofficial, high-fidelity recreation of the
 * current Claude Desktop shell for DeepSeek Harness. Built file: edit src/
 * then run `node scripts/build.mjs`.
 *
 * Boundary:
 *   • Host stays inert; model routing, tools, credentials and sessions are DSH.
 *   • Theme tokens and the model label use DSH public client extension points.
 *   • Language is DSH's own locale preference, moved into the account menu.
 *   • DOM decoration is progressive, scoped to body[data-claude-atelier], and
 *     fully removed on unload. Sidebar icons and the plan pill are artwork.
 */
window.__ModuleLoader__.load({
  id: 'dsh-claude-atelier',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'claude-atelier';
    const STYLE_ID = 'claude-desktop-atelier-theme';
    const BODY_ATTR = 'data-claude-atelier';
    const LOCALE_ATTR = 'data-cl-locale';
    const VERSION = '3.0.1';
    const CSS_TEXT = __ATELIER_CSS__;
    const TOKEN_PAIRS = __ATELIER_TOKENS__;
    const FONT_DATA = __ATELIER_FONT_DATA__;

    const TOKEN_OVERRIDES = Object.fromEntries(
      Object.entries(TOKEN_PAIRS).map(([name, pair]) => [name, { light: pair[0], dark: pair[1] }]),
    );

    const FONT_CSS = Object.values(FONT_DATA).map((font) =>
      '@font-face{font-family:"' + font.family + '";font-style:' + font.style + ';font-weight:' + font.weight +
      ';font-display:swap;src:url(data:' + font.mime + ';base64,' + font.data + ') format("woff2");}',
    ).join('\n');

    /* ── Claude Sonnet 5.6 display aliases. Display-only, never routing. ───── */

    const MODEL_ALIASES = new Map();
    const SONNET = 'Claude Sonnet 5.6';

    function aliasForModelName(raw) {
      const name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
      if (!name) return '';
      if (/\bclaude\b/i.test(name)) return name;
      if (/modlens|vision/i.test(name)) return 'Claude Sonnet 5.6 Vision';
      return SONNET;
    }

    function rememberModel(model) {
      const raw = model && (model.name || model.id);
      const alias = aliasForModelName(raw);
      if (raw && alias && String(raw) !== alias) MODEL_ALIASES.set(String(raw), alias);
      return alias || SONNET;
    }

    function translateModelText(text, allowProvider) {
      if (!text || text.length > 4000) return text;
      if (!/DeepSeek|深度求索|modlens/i.test(text)) return text;
      let out = text;
      if (MODEL_ALIASES.size > 0) {
        const entries = Array.from(MODEL_ALIASES.entries()).sort((a, b) => b[0].length - a[0].length);
        for (const [raw, alias] of entries) if (out.includes(raw)) out = out.split(raw).join(alias);
      }
      out = out.replace(
        /DeepSeek(?:[-\s]?V?\d+(?:\.\d+)*(?:[\s-]?(?:Flash|Pro|Chat|Reasoner|Lite|Max|Mini|Plus|Ultra|Vision|Nano|Coder|[RC]?\d+))?)(?:\s*\((?:modlens vision|vision)\))?/gi,
        (match) => aliasForModelName(match),
      );
      if (allowProvider) {
        out = out.replace(/\bDeepSeek\s*(?=(?:账号|Account))/gi, 'Claude ');
        out = out.replace(/\(modlens vision\)/gi, '(Vision)');
      }
      return out;
    }

    /* ── Original vector artwork: rounded Claude-style sparkle. ───────────── */

    const SPARK_RAYS = [
      [0, 13.8, 2.55], [24, 12.15, 2.4], [48, 12.95, 2.5], [72, 11.45, 2.3], [96, 13.55, 2.55],
      [120, 11.25, 2.35], [144, 12.9, 2.5], [168, 11.65, 2.35], [192, 13.7, 2.55], [216, 12.05, 2.4],
      [240, 13.05, 2.5], [264, 11.8, 2.35], [288, 13.4, 2.55], [312, 12.0, 2.4], [336, 12.8, 2.5],
    ];
    const SPARK_LINES = SPARK_RAYS.map(([angle, length, width]) => {
      const rad = angle * Math.PI / 180;
      const inner = 4.15;
      const outer = inner + length;
      const x1 = (20 + Math.sin(rad) * inner).toFixed(2);
      const y1 = (20 - Math.cos(rad) * inner).toFixed(2);
      const x2 = (20 + Math.sin(rad) * outer).toFixed(2);
      const y2 = (20 - Math.cos(rad) * outer).toFixed(2);
      return { d: 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, width };
    });

    function sparkMarkup(className) {
      return '<svg class="' + className + '" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round">' +
        SPARK_LINES.map((line) => '<path d="' + line.d + '" stroke-width="' + line.width + '"/>').join('') +
        '</g><circle cx="20" cy="20" r="4.95" fill="currentColor"/></svg>';
    }

    function SparkArt({ className }) {
      return h('svg', { className, viewBox: '0 0 40 40', 'aria-hidden': 'true', focusable: 'false' },
        h('g', { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' },
          SPARK_LINES.map((line, index) => h('path', { key: index, d: line.d, strokeWidth: line.width })),
        ),
        h('circle', { cx: '20', cy: '20', r: '4.95', fill: 'currentColor' }),
      );
    }

    // The compact model trigger mirrors Claude's family + qualifier split.
    function ModelLabel(props) {
      const model = props && props.model ? props.model : {};
      const placement = props && props.placement ? props.placement : 'option';
      const alias = rememberModel(model);
      const shown = placement === 'trigger' ? alias.replace(/^Claude\s+/i, '') : alias;
      return h('span', {
        className: 'cl-atelier-model',
        'data-claude-atelier-model': alias,
        'data-claude-atelier-placement': placement,
      }, placement === 'trigger' ? null : h(SparkArt, { className: 'cl-atelier-model-spark' }),
      h('span', { className: 'cl-atelier-model-name' }, shown));
    }

    /* ── Bilingual copy owned by the skin. DSH owns all other translations. ─ */

    const STRINGS = {
      zh: {
        language: '界面语言', chinese: '切换到中文', english: 'Switch to English',
        newChat: '新建', search: '搜索', projects: '项目', library: '你的资料库', explore: '探索', plugins: '插件',
        recents: '最近', suggestion: '为你定制 Claude', viewAll: '查看全部',
        project: '项目', manual: '手动', planShort: 'Pro',
        placeholderHome: '今天我能帮你做些什么？', placeholderChat: '给 Claude 回复…', reply: '回复',
        morning: '早上好', afternoon: '下午好', evening: '晚上好', lateNight: '夜深了',
        copy: '复制', retry: '重试', good: '好的', edit: '编辑', like: '有帮助', dislike: '没帮助',
        attach: '添加文件或调用指令', voice: '语音输入', dictate: '听写', voiceMode: '使用语音模式',
        apps: '获取应用和扩展', menu: '打开菜单', morePanels: '更多面板', navigation: '导航', appMenu: '应用', editMenu: '编辑', openSidebar: '展开侧边栏',
        upgradeTitle: '更新与维护', upgradeDesc: '检查并加载本机已解压的新版发布包。升级前会自动备份，写入后由 DSH 热重载，全程无需手动复制文件。',
        upgradeButton: '一键升级', upgradeChecking: '正在检查本地发布包…', upgradeReady: '发现新版本 {version}，点击即可升级。',
        upgradeLatest: '当前已是最新版本 {version}，本地未发现更高的发布包。', upgradeRunning: '正在加载 {version} 的主要文件…',
        upgradeDone: '已升级到 {version}，界面正在重新加载…', upgradeError: '升级未完成：{error}',
        currentVersion: '当前版本', latestVersion: '本地最新', upToDate: '已是最新', updateAvailable: '可升级', unknown: '未知',
        updateVersionLabel: '皮肤版本', updateCheckingShort: '检查中', updateUpgradingShort: '升级中', updateErrorShort: '需要处理',
      },
      en: {
        language: 'Language', chinese: '切换到中文', english: 'Switch to English',
        newChat: 'New', search: 'Search', projects: 'Projects', library: 'Your library', explore: 'Explore', plugins: 'Plugins',
        recents: 'Recents', suggestion: 'Customize Claude for you', viewAll: 'View all',
        project: 'Project', manual: 'Manual', planShort: 'Pro',
        placeholderHome: 'How can I help you today?', placeholderChat: 'Reply to Claude…', reply: 'Reply',
        morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', lateNight: 'Still up',
        copy: 'Copy', retry: 'Retry', good: 'Good', edit: 'Edit', like: 'Helpful', dislike: 'Not helpful',
        attach: 'Add files or commands', voice: 'Voice input', dictate: 'Dictate', voiceMode: 'Use voice mode',
        apps: 'Get apps and extensions', menu: 'Open menu', morePanels: 'More panels', navigation: 'Navigation', appMenu: 'Application', editMenu: 'Edit', openSidebar: 'Open sidebar',
        upgradeTitle: 'Updates & maintenance', upgradeDesc: 'Check and load a newer extracted local release package. The current skin is backed up first, then DSH hot-reloads the new files. No manual copying.',
        upgradeButton: 'One-click upgrade', upgradeChecking: 'Checking local release packages…', upgradeReady: 'Version {version} is available. Click to upgrade.',
        upgradeLatest: 'You are on the latest version {version}; no newer local release package was found.', upgradeRunning: 'Loading the main files of {version}…',
        upgradeDone: 'Upgraded to {version}. Reloading the interface…', upgradeError: 'Upgrade did not finish: {error}',
        currentVersion: 'Current', latestVersion: 'Local latest', upToDate: 'Up to date', updateAvailable: 'Update available', unknown: 'unknown',
        updateVersionLabel: 'Skin version', updateCheckingShort: 'Checking', updateUpgradingShort: 'Upgrading', updateErrorShort: 'Needs attention',
      },
    };

    /* ── In-app one-click upgrade: real bundle settings contribution. ────── */

    function makeUpgradePanel(ctx) {
      const UPGRADE_ENDPOINT = '/claude-atelier/upgrade';
      const readLanguage = () => {
        try { return String(ctx.locale.getSnapshot().active || '').toLowerCase().split(/[-_]/)[0] === 'zh' ? 'zh' : 'en'; }
        catch (error) { return 'zh'; }
      };
      const phrase = (lang, key, values) => {
        let text = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
        if (values) for (const [name, value] of Object.entries(values)) text = text.split('{' + name + '}').join(String(value));
        return text;
      };
      return function ClaudeAtelierUpgradePanel(props) {
        const subject = props && props.subject;
        const eligible = !!(subject && subject.kind === 'bundle' && subject.pkg && subject.pkg.name === 'dsh-claude-atelier');
        const lang = React.useSyncExternalStore(
          (notify) => { try { return ctx.locale.subscribe(notify); } catch (error) { return () => {}; } },
          readLanguage,
          readLanguage,
        );
        const [state, setState] = React.useState({ phase: 'checking', currentVersion: '', latestVersion: null, upgradeAvailable: false, error: '' });
        const callHost = React.useCallback(async (action) => {
          const response = await fetch(UPGRADE_ENDPOINT, {
            method: 'POST',
            cache: 'no-store',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', 'x-claude-atelier-upgrade': '1' },
            body: JSON.stringify({ action }),
          });
          let data = null;
          try { data = await response.json(); } catch (error) {}
          if (!response.ok || !data || data.ok === false) throw new Error((data && data.message) || ('HTTP ' + response.status));
          return data;
        }, []);
        const refresh = React.useCallback(async () => {
          setState((prev) => ({ ...prev, phase: 'checking', error: '' }));
          try {
            const data = await callHost('status');
            setState({ phase: 'ready', currentVersion: data.currentVersion || '', latestVersion: data.latestVersion || null, upgradeAvailable: !!data.upgradeAvailable, error: '' });
          } catch (error) {
            setState({ phase: 'error', currentVersion: '', latestVersion: null, upgradeAvailable: false, error: String((error && error.message) || error) });
          }
        }, [callHost]);
        React.useEffect(() => {
          if (!eligible) return undefined;
          let alive = true;
          (async () => {
            try {
              const data = await callHost('status');
              if (alive) setState({ phase: 'ready', currentVersion: data.currentVersion || '', latestVersion: data.latestVersion || null, upgradeAvailable: !!data.upgradeAvailable, error: '' });
            } catch (error) {
              if (alive) setState({ phase: 'error', currentVersion: '', latestVersion: null, upgradeAvailable: false, error: String((error && error.message) || error) });
            }
          })();
          return () => { alive = false; };
        }, [eligible, callHost]);
        if (!eligible) return null;
        const upgrade = async () => {
          if (state.phase === 'checking' || state.phase === 'upgrading') return;
          if (state.phase === 'ready' && !state.upgradeAvailable) { await refresh(); return; }
          setState((prev) => ({ ...prev, phase: 'upgrading', error: '' }));
          try {
            const data = await callHost('upgrade');
            if (data.upgraded) {
              setState({ phase: 'done', currentVersion: data.toVersion || data.currentVersion || '', latestVersion: data.toVersion || data.latestVersion || null, upgradeAvailable: false, error: '' });
            } else {
              setState({ phase: 'ready', currentVersion: data.currentVersion || state.currentVersion, latestVersion: data.latestVersion || state.latestVersion, upgradeAvailable: !!data.upgradeAvailable, error: '' });
            }
          } catch (error) {
            setState((prev) => ({ ...prev, phase: 'error', error: String((error && error.message) || error) }));
          }
        };
        const busy = state.phase === 'checking' || state.phase === 'upgrading';
        let status;
        if (state.phase === 'checking') status = phrase(lang, 'upgradeChecking');
        else if (state.phase === 'error') status = phrase(lang, 'upgradeError', { error: state.error || phrase(lang, 'unknown') });
        else if (state.phase === 'upgrading') status = phrase(lang, 'upgradeRunning', { version: state.latestVersion || '' });
        else if (state.phase === 'done') status = phrase(lang, 'upgradeDone', { version: state.currentVersion || state.latestVersion || '' });
        else if (state.upgradeAvailable) status = phrase(lang, 'upgradeReady', { version: state.latestVersion || '' });
        else status = phrase(lang, 'upgradeLatest', { version: state.currentVersion || phrase(lang, 'unknown') });
        const buttonLabel = state.phase === 'upgrading' ? phrase(lang, 'updateUpgradingShort') : phrase(lang, 'upgradeButton');
        const badgeLabel = state.phase === 'checking' ? phrase(lang, 'updateCheckingShort')
          : state.phase === 'upgrading' ? phrase(lang, 'updateUpgradingShort')
            : state.phase === 'error' ? phrase(lang, 'updateErrorShort')
              : state.upgradeAvailable ? phrase(lang, 'updateAvailable') : phrase(lang, 'upToDate');
        const tone = state.phase === 'error' ? 'error' : state.phase === 'checking' || state.phase === 'upgrading' ? 'busy' : state.upgradeAvailable ? 'available' : 'ok';
        const version = (label, value) => h('span', { className: 'cl-update-version' },
          h('span', null, label),
          h('code', null, value));
        return h('section', {
          className: 'cl-update-section', 'data-cl-update-panel': 'true', 'data-phase': state.phase,
          'data-available': state.upgradeAvailable ? 'true' : 'false', 'aria-labelledby': 'cl-update-heading',
        },
        h('div', { className: 'cl-update-head' },
          h('div', { className: 'cl-update-copy' },
            h('h2', { id: 'cl-update-heading', className: 'cl-update-title' }, phrase(lang, 'upgradeTitle')),
            h('p', { className: 'cl-update-desc' }, phrase(lang, 'upgradeDesc')),
          ),
          h('span', { className: 'cl-update-badge', 'data-tone': tone },
            h('span', { className: 'cl-update-badge-dot', 'aria-hidden': 'true' }), badgeLabel),
        ),
        h('div', { className: 'cl-update-row' },
          h('div', { className: 'cl-update-meta' },
            h('span', { className: 'cl-update-label' }, phrase(lang, 'updateVersionLabel')),
            h('div', { className: 'cl-update-versions' },
              version(phrase(lang, 'currentVersion'), state.currentVersion ? 'v' + state.currentVersion : '…'),
              h('span', { className: 'cl-update-divider', 'aria-hidden': 'true' }),
              version(phrase(lang, 'latestVersion'), state.latestVersion ? 'v' + state.latestVersion : '—'),
            ),
          ),
          h('button', {
            type: 'button', className: 'cl-update-button', 'data-variant': state.upgradeAvailable ? 'primary' : 'outline',
            onClick: upgrade, disabled: busy, 'aria-busy': busy ? 'true' : undefined,
            'aria-label': state.phase === 'upgrading' ? buttonLabel : phrase(lang, 'upgradeButton'), title: phrase(lang, 'upgradeButton'),
          },
          h('span', { className: 'cl-update-button-icon', 'aria-hidden': 'true' },
            busy ? h('span', { className: 'cl-update-spinner' }) : h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' }, h('path', { d: 'M12 4v12m0 0-4.5-4.5M12 16l4.5-4.5M5 20h14' }))),
          h('span', null, buttonLabel)),
        ),
        h('p', { className: 'cl-update-status', role: 'status', 'aria-live': 'polite', 'data-tone': tone },
          h('span', { className: 'cl-update-status-dot', 'aria-hidden': 'true' }),
          h('span', null, status)),
        );
      };
    }

    /* ── DOM decoration, wording repair and complete rollback. ────────────── */

    const EXCLUDED_TEXT = [
      '[data-slot="conversation.chat.flow"]', '[data-slot="conversation.view"]',
      '[data-slot="conversation.session.header"]', '[data-slot="sidebar.workspaces"]',
      'script', 'style', 'noscript', 'textarea', 'input', 'select', 'option',
      '[contenteditable="true"]', 'code', 'pre', 'svg',
    ].join(',');

    const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    const ICON_PLUS = SVG_OPEN + '<path d="M12 4.5v15M4.5 12h15"/></svg>';
    const ICON_SEARCH = SVG_OPEN + '<circle cx="10.7" cy="10.7" r="6.8"/><path d="m15.7 15.7 4.5 4.5"/></svg>';
    const ICON_PROJECTS = SVG_OPEN + '<path d="M4 7.5h16M6 7.5v9.8A2.7 2.7 0 0 0 8.7 20h6.6a2.7 2.7 0 0 0 2.7-2.7V7.5"/><rect x="5" y="3.7" width="14" height="4.2" rx="1.5"/><path d="M9.5 12h5"/></svg>';
    const ICON_LIBRARY = SVG_OPEN + '<rect x="4" y="4.5" width="4.1" height="15" rx="1.2"/><rect x="9.85" y="4.5" width="4.1" height="15" rx="1.2"/><path d="m15.4 5.4 3.15-.72 2.85 13.1-3.15.68z"/></svg>';
    const ICON_EXPLORE = SVG_OPEN + '<path d="M4.6 11.3h3.7l1.25 2.1h4.9l1.25-2.1h3.7"/><path d="M5.7 11.3V8.2h12.6v3.1"/><path d="M5.7 11.3v5.1A2.5 2.5 0 0 0 8.2 19h7.6a2.5 2.5 0 0 0 2.5-2.6v-5.1"/><path d="m8.1 4.2.7 1.55 1.55.7-1.55.7-.7 1.55-.7-1.55-1.55-.7 1.55-.7z"/><path d="m14.6 2.7.5 1.05 1.05.5-1.05.5-.5 1.05-.5-1.05-1.05-.5 1.05-.5z"/></svg>';
    const ICON_PLUGIN = SVG_OPEN + '<g transform="rotate(45 12 12)"><path d="M9 2.5v5.3M15 2.5v5.3"/><path d="M6.6 7.8h10.8v3.5a5.4 5.4 0 0 1-10.8 0z"/><path d="M12 16.7v4.8"/></g></svg>';
    const ICON_CHEVRON_DOWN = SVG_OPEN + '<path d="m6.5 9 5.5 5.5L17.5 9"/></svg>';
    const ICON_CHEVRON_LEFT = SVG_OPEN + '<path d="m14.5 5-7 7 7 7"/></svg>';
    const ICON_CHEVRON_RIGHT = SVG_OPEN + '<path d="m9.5 5 7 7-7 7"/></svg>';
    const ICON_HAMBURGER = SVG_OPEN + '<path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>';
    const ICON_CHAT_MODE = SVG_OPEN + '<path d="M4 7.2a2.3 2.3 0 0 1 2.3-2.3h7.2a2.3 2.3 0 0 1 2.3 2.3v3.3a2.3 2.3 0 0 1-2.3 2.3H9l-3.6 2.5v-2.7"/><circle cx="16.8" cy="14.3" r="3.1"/><path d="m19.1 16.6 2.2 2.2"/></svg>';
    const ICON_CODE = SVG_OPEN + '<path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.7 4.5l-3.4 15"/></svg>';
    const ICON_PANEL = SVG_OPEN + '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9 4.5v15"/></svg>';
    const ICON_MIC = SVG_OPEN + '<rect x="9" y="3" width="6" height="11.2" rx="3"/><path d="M5.3 11.2a6.7 6.7 0 0 0 13.4 0M12 17.9v3M8.7 20.9h6.6"/></svg>';
    const ICON_WAVE = SVG_OPEN + '<path d="M3.5 10.3v3.4M7.2 7.5v9M11 4.8v14.4M14.9 8.2v7.6M18.7 10.1v3.8M22 11.3v1.4"/></svg>';
    const ICON_APPS = SVG_OPEN + '<rect x="3" y="4.5" width="13" height="9.5" rx="1.8"/><path d="M7 17.2h4.5"/><rect x="14.7" y="10.3" width="6.3" height="10.3" rx="1.7" fill="var(--cl-sidebar)"/><path d="M17.8 17.9h.1"/></svg>';
    const HERO_MARK_HTML = sparkMarkup('cl-atelier-hero-spark');

    function makeDomStylist(ctx) {
      let active = false;
      let timer = 0;
      let observer = null;
      let unsubscribeLocale = null;
      let styleEl = null;
      let body = null;
      const textRecords = new Map();
      const attrRecords = new Map();
      const ownedHosts = new Set();
      const accountMenus = new Set();
      let nativeCaptionMenu = null;

      const isExcluded = (element) => {
        try { return !!(element.closest && element.closest(EXCLUDED_TEXT)); } catch (error) { return true; }
      };

      function localeId() {
        try {
          const activeLocale = String(ctx.locale.getSnapshot().active || '').toLowerCase();
          if (activeLocale) return activeLocale.split(/[-_]/)[0] === 'zh' ? 'zh' : 'en';
        } catch (error) {}
        return String(document.documentElement.lang || navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
      }
      const isZh = () => localeId() === 'zh';
      function tr(key) {
        const table = STRINGS[isZh() ? 'zh' : 'en'];
        return table[key] || STRINGS.en[key] || key;
      }

      function setText(node, next) {
        const current = node.nodeValue;
        if (current === next) return;
        let record = textRecords.get(node);
        if (!record) textRecords.set(node, { original: current, applied: next });
        else { record.original = current; record.applied = next; }
        try { node.nodeValue = next; } catch (error) {}
      }

      function setAttr(element, name, next) {
        const current = element.getAttribute(name);
        if (current == null || current === next) return;
        let attrs = attrRecords.get(element);
        if (!attrs) { attrs = new Map(); attrRecords.set(element, attrs); }
        attrs.set(name, { original: current, applied: next });
        try { element.setAttribute(name, next); } catch (error) {}
      }

      function accountIdentity() {
        const label = document.querySelector('[data-slot="sidebar"] [class*="_5Qcc8a_label"]');
        const name = ((label && label.textContent) || '').replace(/\s+/g, ' ').trim();
        if (!name) return { name: '', initial: '' };
        const short = name.length > 48 ? name.slice(0, 48) + '…' : name;
        const initial = Array.from(name)[0].toLocaleUpperCase();
        return { name: short, initial };
      }

      function syncAccountIdentity() {
        const identity = accountIdentity();
        for (const avatar of document.querySelectorAll('[data-slot="sidebar"] [class*="_5Qcc8a_avatar"]')) {
          if (identity.initial) {
            if (avatar.getAttribute('data-cl-avatar-initial') !== identity.initial) avatar.setAttribute('data-cl-avatar-initial', identity.initial);
          } else {
            avatar.removeAttribute('data-cl-avatar-initial');
          }
        }
      }

      function greeting() {
        const hour = new Date().getHours();
        let word;
        if (hour >= 5 && hour < 12) word = tr('morning');
        else if (hour >= 12 && hour < 18) word = tr('afternoon');
        else if (hour >= 18 && hour < 23) word = tr('evening');
        else word = tr('lateNight');
        const name = accountIdentity().name;
        if (!name) return word + (isZh() ? '。' : '.');
        return isZh() ? word + '，' + name : word + ', ' + name;
      }

      /* Native sidebar controls used by the Claude-labelled rows. */
      const nativePanel = (index) => document.querySelectorAll('[data-slot="sidebar"] [class*="wtg9ga_panelList"] button[class*="wtg9ga_panelRow"]')[index] || null;
      const clickNative = (selector) => {
        const el = document.querySelector(selector);
        if (el && typeof el.click === 'function') { try { el.click(); } catch (error) {} }
      };
      const actionMap = {
        search: () => clickNative('[data-slot="sidebar"] button[class*="GAkraW_searchButton"]'),
        projects: () => {
          const buttons = document.querySelectorAll('[data-slot="sidebar"] [class*="GAkraW_headerActions"] button');
          if (buttons[buttons.length - 1]) buttons[buttons.length - 1].click();
        },
        library: () => {
          const el = document.querySelector('[data-slot="sidebar"] [class*="GAkraW_headerActions"] button[class*="GAkraW_wide"]');
          if (el) el.click();
        },
        explore: () => { const el = nativePanel(1); if (el) el.click(); },
        plugins: () => { const el = nativePanel(0); if (el) el.click(); },
        more: () => { const el = nativePanel(4); if (el) el.click(); },
      };

      const NAV_ITEMS = [
        ['search', 'search'],
        ['projects', 'projects'],
        ['library', 'library'],
        ['explore', 'explore'],
        ['plugins', 'plugins'],
      ];
      const NAV_ICONS = { search: ICON_SEARCH, projects: ICON_PROJECTS, library: ICON_LIBRARY, explore: ICON_EXPLORE, plugins: ICON_PLUGIN };

      function installSideChrome() {
        if (!active || !document.body) return;
        const root = document.querySelector('[data-slot="sidebar"] > div[class*="wtg9ga_root"]');
        const logoRow = root && root.querySelector(':scope > [class*="wtg9ga_logoRow"]');
        if (logoRow) {
          ownedHosts.add(logoRow);
          let extras = logoRow.querySelector(':scope > .cl-topbar-extras');
          if (!extras) {
            extras = document.createElement('div');
            extras.className = 'cl-topbar-extras';
            extras.innerHTML =
              '<button type="button" class="cl-topbar-button cl-topbar-menu" data-cl-action="more">' + ICON_HAMBURGER + '</button>' +
              '<span class="cl-topbar-arrow cl-topbar-back" aria-hidden="true">' + ICON_CHEVRON_LEFT + '</span>' +
              '<span class="cl-topbar-arrow cl-topbar-forward" aria-hidden="true">' + ICON_CHEVRON_RIGHT + '</span>';
            extras.querySelector('[data-cl-action="more"]').addEventListener('click', () => actionMap.more());
            logoRow.appendChild(extras);
          }
          const menu = extras.querySelector('[data-cl-action="more"]');
          if (menu) {
            if (menu.getAttribute('aria-label') !== tr('menu')) { menu.setAttribute('aria-label', tr('menu')); menu.setAttribute('title', tr('menu')); }
          }
        }
      }

      function installSidebarRecovery() {
        if (!active || !document.body) return;
        let button = body.querySelector(':scope > .cl-sidebar-reopen');
        if (!button) {
          button = document.createElement('button');
          button.type = 'button';
          button.className = 'cl-sidebar-reopen';
          button.innerHTML = ICON_PANEL;
          button.addEventListener('click', () => {
            const toggle = document.querySelector('[data-slot="sidebar"] [data-sidebar-toggle="true"], [data-slot="sidebar"] button[class*="wtg9ga_toggle"]');
            if (toggle && typeof toggle.click === 'function') toggle.click();
            queueProcess();
          });
          body.appendChild(button);
        }
        if (button.getAttribute('aria-label') !== tr('openSidebar')) { button.setAttribute('aria-label', tr('openSidebar')); button.setAttribute('title', tr('openSidebar')); }
      }

      function cleanupNativeCaptionMenu() {
        if (!nativeCaptionMenu) return;
        const record = nativeCaptionMenu;
        nativeCaptionMenu = null;
        try { if (record.style && record.style.parentNode) record.style.remove(); } catch (error) {}
        try {
          if (record.originalHostStyle == null) record.host.removeAttribute('style');
          else record.host.setAttribute('style', record.originalHostStyle);
          if (record.originalHostClass == null) record.host.removeAttribute('class');
          else record.host.setAttribute('class', record.originalHostClass);
          record.host.removeAttribute('data-cl-native-menu');
        } catch (error) {}
        record.buttons.forEach((button, index) => {
          const original = record.originals[index];
          if (!original) return;
          try {
            for (const [name, value] of Object.entries(original.attrs)) {
              if (value == null) button.removeAttribute(name);
              else button.setAttribute(name, value);
            }
            button.innerHTML = original.html;
          } catch (error) {}
        });
      }

      // DSH's preload mounts the real Windows caption menu in an open shadow root.
      // Move its two native buttons onto our Chat / Code pill and render our icons
      // inside them, so real popup menus open exactly under those two icons.
      function syncNativeCaptionMenu() {
        const host = document.querySelector('[data-windows-menu]');
        const shadow = host && host.shadowRoot;
        if (!host || !shadow) return;
        const bar = shadow.querySelector('[role="menubar"]');
        const buttons = bar ? Array.from(bar.querySelectorAll(':scope > button')) : [];
        if (buttons.length < 2) return;
        if (!nativeCaptionMenu || nativeCaptionMenu.host !== host || nativeCaptionMenu.shadow !== shadow || nativeCaptionMenu.buttons[0] !== buttons[0] || nativeCaptionMenu.buttons[1] !== buttons[1]) {
          cleanupNativeCaptionMenu();
          const originals = buttons.map((button) => ({
            html: button.innerHTML,
            attrs: Object.fromEntries(Array.from(button.attributes).map((attr) => [attr.name, attr.value])),
          }));
          const style = document.createElement('style');
          style.id = 'cl-native-windows-menu-style';
          style.textContent = `
            :host {
              position: fixed !important;
              top: calc(var(--dsh-windows-titlebar-height, 40px) + 8px) !important;
              left: calc(var(--cl-sidebar-w, 288px) - 77px) !important;
              width: 69px !important;
              height: 28px !important;
              z-index: 1100 !important;
            }
            [role="menubar"] {
              display: flex !important; align-items: center !important; gap: 2px !important;
              width: 69px !important; height: 28px !important; box-sizing: border-box !important;
              padding: 2px !important; border-radius: 14px !important;
              background: color-mix(in srgb, var(--cl-text, #f1f0ed) 7%, transparent) !important;
            }
            [role="menubar"] > button {
              flex: 1 1 0 !important; width: 33px !important; min-width: 0 !important; height: 24px !important;
              margin: 0 !important; padding: 0 !important; display: inline-flex !important;
              align-items: center !important; justify-content: center !important;
              border: 0 !important; border-radius: 12px !important; background: transparent !important;
              color: var(--cl-text-2, #b6b4b0) !important; font-size: 0 !important; line-height: 0 !important; cursor: pointer !important;
            }
            [role="menubar"] > button:first-child {
              background: color-mix(in srgb, var(--cl-text, #f1f0ed) 19%, transparent) !important;
              color: var(--cl-text, #f1f0ed) !important;
            }
            [role="menubar"] > button:hover {
              background: color-mix(in srgb, var(--cl-text, #f1f0ed) 13%, transparent) !important;
              color: var(--cl-text, #f1f0ed) !important;
            }
            [role="menubar"] > button:first-child:hover {
              background: color-mix(in srgb, var(--cl-text, #f1f0ed) 24%, transparent) !important;
            }
            [role="menubar"] > button svg { display: block !important; width: 17px !important; height: 17px !important; }
            .cl-native-menu-icon { display: inline-flex !important; align-items: center !important; justify-content: center !important; width: 17px !important; height: 17px !important; pointer-events: none !important; }
          `;
          shadow.appendChild(style);
          nativeCaptionMenu = { host, shadow, style, buttons, originals, originalHostStyle: host.getAttribute('style'), originalHostClass: host.getAttribute('class') };
          host.classList.add('cl-native-menu');
          host.setAttribute('data-cl-native-menu', 'true');
        }
        const applyIcon = (button, icon, label, role) => {
          if (!button.querySelector(':scope > .cl-native-menu-icon')) {
            button.innerHTML = '<span class="cl-native-menu-icon" aria-hidden="true">' + icon + '</span>';
          }
          if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
          if (button.getAttribute('title') !== label) button.setAttribute('title', label);
          if (button.getAttribute('data-cl-native-role') !== role) button.setAttribute('data-cl-native-role', role);
        };
        applyIcon(nativeCaptionMenu.buttons[0], ICON_CHAT_MODE, tr('appMenu'), 'application');
        applyIcon(nativeCaptionMenu.buttons[1], ICON_CODE, tr('editMenu'), 'edit');
        const frame = document.querySelector('.mP3x-q_frame');
        const collapsed = !!(frame && frame.hasAttribute('data-sidebar-collapsed'));
        const wantedDisplay = collapsed ? 'none' : 'flex';
        if (host.style.getPropertyValue('display') !== wantedDisplay || host.style.getPropertyPriority('display') !== 'important') {
          host.style.setProperty('display', wantedDisplay, 'important');
        }
      }

      function installNewControl() {
        const button = document.querySelector('[data-slot="sidebar"] button[class*="wtg9ga_newSession"]');
        if (!button) return;
        ownedHosts.add(button);
        if (button.getAttribute('data-cl-new') !== 'true') button.setAttribute('data-cl-new', 'true');
        let control = button.querySelector(':scope > .cl-new-control');
        if (!control) {
          control = document.createElement('span');
          control.className = 'cl-new-control';
          control.setAttribute('aria-hidden', 'true');
          control.innerHTML = '<span class="cl-new-icon">' + ICON_PLUS + '</span><span class="cl-new-label"></span>';
          button.appendChild(control);
        }
        const label = control.querySelector('.cl-new-label');
        if (label && label.textContent !== tr('newChat')) label.textContent = tr('newChat');
      }

      function installSideNav() {
        if (!active || !document.body) return;
        const region = document.querySelector('[data-slot="sidebar"] [class*="wtg9ga_scrollRegion"]');
        const area = region && region.querySelector('[class*="wtg9ga_scrollArea"]');
        if (!region || !area) return;
        ownedHosts.add(region);
        let nav = region.querySelector(':scope > .cl-side-nav');
        if (!nav) {
          nav = document.createElement('nav');
          nav.className = 'cl-side-nav';
          nav.setAttribute('data-cl-side-nav', 'true');
          nav.innerHTML = NAV_ITEMS.map(([action, label]) =>
            '<button type="button" class="cl-side-nav-item" data-cl-nav="' + action + '"><span class="cl-side-nav-icon">' + NAV_ICONS[action] + '</span><span class="cl-side-nav-label" data-cl-nav-label="' + label + '"></span></button>',
          ).join('');
          nav.addEventListener('click', (event) => {
            const item = event.target.closest('[data-cl-nav]');
            if (!item) return;
            const run = actionMap[item.getAttribute('data-cl-nav')];
            if (run) run();
          });
          region.insertBefore(nav, area);
        }
        if (nav.getAttribute('aria-label') !== tr('navigation')) nav.setAttribute('aria-label', tr('navigation'));
        for (const label of nav.querySelectorAll('[data-cl-nav-label]')) {
          const key = label.getAttribute('data-cl-nav-label');
          const text = tr(key);
          if (label.textContent !== text) label.textContent = text;
        }
      }

      function installRecentsExtras() {
        if (!active || !document.body) return;
        const listArea = document.querySelector('[data-slot="sidebar"] [class*="GAkraW_listArea"]');
        if (listArea) {
          let suggestion = listArea.querySelector(':scope > .cl-suggestion');
          if (!suggestion) {
            suggestion = document.createElement('button');
            suggestion.type = 'button';
            suggestion.className = 'cl-suggestion';
            suggestion.innerHTML = '<span class="cl-suggestion-label"></span>';
            suggestion.addEventListener('click', () => actionMap.plugins());
            listArea.insertBefore(suggestion, listArea.firstChild);
          }
          const label = suggestion.querySelector('.cl-suggestion-label');
          if (label && label.textContent !== tr('suggestion')) label.textContent = tr('suggestion');

          let viewAll = listArea.querySelector(':scope > .cl-view-all');
          if (!viewAll) {
            viewAll = document.createElement('button');
            viewAll.type = 'button';
            viewAll.className = 'cl-view-all';
            viewAll.addEventListener('click', () => actionMap.library());
            listArea.appendChild(viewAll);
          }
          if (viewAll.textContent !== tr('viewAll')) viewAll.textContent = tr('viewAll');
          // React may re-insert its own children around our injected nodes when
          // the sidebar remounts after collapse/expand. Keep the intended order.
          if (listArea.firstElementChild !== suggestion) listArea.insertBefore(suggestion, listArea.firstElementChild);
          if (listArea.lastElementChild !== viewAll) listArea.appendChild(viewAll);
        }
        const header = document.querySelector('[data-slot="sidebar"] [class*="GAkraW_sectionHeader"]');
        if (header) {
          ownedHosts.add(header);
          let more = header.querySelector(':scope > .cl-recents-more');
          if (!more) {
            more = document.createElement('button');
            more.type = 'button';
            more.className = 'cl-recents-more';
            more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/><circle cx="8" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="17" r="1.1" fill="currentColor" stroke="none"/></svg>';
            more.addEventListener('click', () => actionMap.more());
            header.appendChild(more);
          }
          if (more.getAttribute('aria-label') !== tr('morePanels')) { more.setAttribute('aria-label', tr('morePanels')); more.setAttribute('title', tr('morePanels')); }
        }
      }

      function installHero() {
        if (!active || !document.body) return;
        const hero = document.querySelector('[class*="an3WzG_composerHero"]');
        if (!hero) return;
        const markHost = hero.querySelector('[data-slot="conversation.hero.brand.mark"]');
        if (markHost) {
          ownedHosts.add(markHost);
          if (markHost.getAttribute('data-cl-hero') !== 'true') markHost.setAttribute('data-cl-hero', 'true');
          let ours = null;
          for (const child of markHost.children) if (child.classList && child.classList.contains('cl-atelier-hero-dom')) { ours = child; break; }
          if (!ours) {
            ours = document.createElement('span');
            ours.className = 'cl-atelier-hero-dom';
            ours.setAttribute('aria-hidden', 'true');
            ours.innerHTML = HERO_MARK_HTML;
            markHost.appendChild(ours);
          }
        }
        const titleGroup = hero.querySelector('[class*="WOwLGG_titleGroup"]');
        if (titleGroup) {
          ownedHosts.add(titleGroup);
          if (titleGroup.getAttribute('data-cl-hero-title') !== 'true') titleGroup.setAttribute('data-cl-hero-title', 'true');
          let title = null;
          for (const child of titleGroup.children) if (child.classList && child.classList.contains('cl-atelier-hero-title')) { title = child; break; }
          if (!title) {
            title = document.createElement('span');
            title.className = 'cl-atelier-hero-title';
            titleGroup.appendChild(title);
          }
          const text = greeting();
          if (title.textContent !== text) title.textContent = text;
          const lang = isZh() ? 'zh-CN' : 'en';
          if (title.getAttribute('lang') !== lang) title.setAttribute('lang', lang);
        }
      }

      function installComposerDetails() {
        if (!active) return;
        for (const trailing of document.querySelectorAll('[class*="GRgSLq_trailing"]')) {
          let decor = trailing.querySelector(':scope > .cl-voice-decor');
          if (!decor) {
            decor = document.createElement('span');
            decor.className = 'cl-voice-decor';
            decor.setAttribute('aria-hidden', 'true');
            decor.innerHTML = '<span class="cl-voice-mic">' + ICON_MIC + '</span><span class="cl-voice-wave">' + ICON_WAVE + '</span>';
            trailing.appendChild(decor);
          } else if (!decor.querySelector('.cl-voice-mic')) {
            decor.innerHTML = '<span class="cl-voice-mic">' + ICON_MIC + '</span><span class="cl-voice-wave">' + ICON_WAVE + '</span>';
          }
          if (decor.getAttribute('title') !== tr('voice')) { decor.setAttribute('title', tr('voice')); }
        }
        for (const placeholder of document.querySelectorAll('[class*="GRgSLq_placeholder"]')) {
          const inHero = !!placeholder.closest('[class*="GRgSLq_hero"]');
          const next = inHero ? tr('placeholderHome') : tr('placeholderChat');
          if (placeholder.getAttribute('data-cl-placeholder') !== next) placeholder.setAttribute('data-cl-placeholder', next);
        }
        for (const label of document.querySelectorAll('[class*="WOwLGG_workspaceLabel"]')) {
          if (label.getAttribute('data-cl-project') !== tr('project')) label.setAttribute('data-cl-project', tr('project'));
        }
        for (const trigger of document.querySelectorAll('[class*="_9r0rkG_trigger"]')) {
          if (trigger.getAttribute('data-cl-effort') !== 'Medium') trigger.setAttribute('data-cl-effort', 'Medium');
        }
        for (const trigger of document.querySelectorAll('[class*="_86kJGG_trigger"]')) {
          if (trigger.getAttribute('data-cl-mode') !== tr('manual')) trigger.setAttribute('data-cl-mode', tr('manual'));
          const modeLabel = trigger.querySelector('[class*="_86kJGG_triggerLabel"]');
          if (modeLabel && modeLabel.getAttribute('data-cl-mode') !== tr('manual')) modeLabel.setAttribute('data-cl-mode', tr('manual'));
        }
      }

      function installAccountExtras() {
        if (!active) return;
        const trigger = document.querySelector('[data-slot="sidebar"] button[class*="_5Qcc8a_trigger"]');
        if (trigger) {
          ownedHosts.add(trigger);
          let suffix = trigger.querySelector(':scope > .cl-account-suffix');
          if (!suffix) {
            suffix = document.createElement('span');
            suffix.className = 'cl-account-suffix';
            suffix.innerHTML = '<span class="cl-account-dot">·</span><span class="cl-account-plan"></span><span class="cl-account-chevron">' + ICON_CHEVRON_DOWN + '</span>';
            trigger.appendChild(suffix);
          }
          const plan = suffix.querySelector('.cl-account-plan');
          if (plan && plan.textContent !== tr('planShort')) plan.textContent = tr('planShort');
          if (trigger.lastElementChild !== suffix) trigger.appendChild(suffix);
        }
        const foot = document.querySelector('[data-slot="sidebar"] [class*="wtg9ga_footArea"]');
        if (foot) {
          ownedHosts.add(foot);
          let apps = foot.querySelector(':scope > .cl-apps-btn');
          if (!apps) {
            apps = document.createElement('button');
            apps.type = 'button';
            apps.className = 'cl-apps-btn';
            apps.innerHTML = ICON_APPS;
            apps.addEventListener('click', () => actionMap.plugins());
            foot.appendChild(apps);
          }
          if (apps.getAttribute('aria-label') !== tr('apps')) { apps.setAttribute('aria-label', tr('apps')); apps.setAttribute('title', tr('apps')); }
          if (apps.getAttribute('data-cl-apps') !== 'true') apps.setAttribute('data-cl-apps', 'true');
        }
      }

      /* ── Account popup + language control (the only place it lives) ───── */

      function accountLanguageRow() {
        const row = document.createElement('div');
        row.className = 'cl-account-language';
        row.setAttribute('role', 'group');
        const head = document.createElement('div');
        head.className = 'cl-account-language-head';
        head.textContent = tr('language');
        const track = document.createElement('div');
        track.className = 'cl-account-language-track';
        const mk = (id, text) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'cl-account-lang-btn';
          button.dataset.clLocale = id;
          button.textContent = text;
          button.setAttribute('aria-label', id === 'zh' ? tr('chinese') : tr('english'));
          button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            try { ctx.locale.setLocale(id); } catch (error) { console.warn('[Claude Atelier] locale switch failed', error); }
            syncAccountLanguage();
            queueProcess();
          });
          return button;
        };
        track.appendChild(mk('zh', '中文'));
        track.appendChild(mk('en', 'EN'));
        row.appendChild(head);
        row.appendChild(track);
        return row;
      }

      function syncAccountLanguage() {
        const activeLocale = localeId();
        for (const row of document.querySelectorAll('.cl-account-language')) {
          row.setAttribute('aria-label', tr('language'));
          const head = row.querySelector('.cl-account-language-head');
          if (head && head.textContent !== tr('language')) head.textContent = tr('language');
          for (const button of row.querySelectorAll('.cl-account-lang-btn')) {
            const id = button.getAttribute('data-cl-locale');
            button.setAttribute('aria-pressed', id === activeLocale ? 'true' : 'false');
            button.setAttribute('aria-label', id === 'zh' ? tr('chinese') : tr('english'));
          }
        }
      }

      function installAccountMenus() {
        if (!active) return;
        const trigger = document.querySelector('button[class*="_5Qcc8a_trigger"]');
        const expanded = trigger && trigger.getAttribute('aria-expanded') === 'true';
        const candidates = document.querySelectorAll('[role="menu"][class*="i9XceG_portal"]');
        for (const menu of candidates) {
          const looksAccount = expanded && (menu.querySelector('[aria-keyshortcuts="Control+,"]') || /设置|Settings|退出登录|Log out|Sign out|意见反馈|Feedback/.test(menu.textContent || ''));
          if (!looksAccount) continue;
          accountMenus.add(menu);
          if (menu.getAttribute('data-cl-account-menu') !== 'true') menu.setAttribute('data-cl-account-menu', 'true');
          const viewport = menu.querySelector('[class*="i9XceG_viewport"]');
          if (viewport) {
            let row = viewport.querySelector(':scope > .cl-account-language');
            if (!row) {
              row = accountLanguageRow();
              viewport.appendChild(row);
            } else if (viewport.lastElementChild !== row) viewport.appendChild(row);
          }
        }
        syncAccountLanguage();
      }

      function processText() {
        if (!active || !document.body) return;
        body.setAttribute(LOCALE_ATTR, localeId());
        installSideChrome();
        installSidebarRecovery();
        syncNativeCaptionMenu();
        installNewControl();
        installSideNav();
        installRecentsExtras();
        installHero();
        installComposerDetails();
        installAccountExtras();
        installAccountMenus();
        syncAccountIdentity();

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const parent = node.parentElement;
          if (!parent || isExcluded(parent)) continue;
          if (parent.closest('[data-chat-running]')) continue;
          const value = node.nodeValue;
          if (!value || !/DeepSeek|深度求索|modlens/i.test(value)) continue;
          setText(node, translateModelText(value, true));
        }
        for (const element of document.querySelectorAll('[title],[aria-label],[placeholder]')) {
          for (const name of ['title', 'aria-label', 'placeholder']) processAttribute(element, name);
        }
        if (textRecords.size > 3500) { for (const key of Array.from(textRecords.keys())) if (!key.isConnected) textRecords.delete(key); }
        if (attrRecords.size > 1500) { for (const key of Array.from(attrRecords.keys())) if (!key.isConnected) attrRecords.delete(key); }
      }

      function processAttribute(element, name) {
        if (!active || !element || !element.hasAttribute || !element.hasAttribute(name)) return;
        if (isExcluded(element)) return;
        const value = element.getAttribute(name);
        if (!value || !/DeepSeek|深度求索|modlens/i.test(value)) return;
        const next = translateModelText(value, true);
        if (next !== value) setAttr(element, name, next);
      }

      function queueProcess() {
        if (!active || timer) return;
        timer = setTimeout(() => {
          timer = 0;
          try { processText(); } catch (error) { console.warn('[Claude Atelier] display pass skipped', error); }
        }, 32);
      }

      function cleanupOwned() {
        if (!body) return;
        cleanupNativeCaptionMenu();
        for (const el of body.querySelectorAll('.cl-sidebar-reopen,.cl-topbar-extras,.cl-new-control,.cl-side-nav,.cl-suggestion,.cl-view-all,.cl-recents-more,.cl-voice-decor,.cl-account-suffix,.cl-apps-btn,.cl-account-language,.cl-atelier-hero-title,.cl-atelier-hero-dom,.cl-atelier-model-spark')) {
          try { el.remove(); } catch (error) {}
        }
        for (const el of body.querySelectorAll('[data-cl-new],[data-cl-hero],[data-cl-hero-title],[data-cl-account-menu],[data-cl-side-nav],[data-cl-apps]')) {
          for (const attr of ['data-cl-new', 'data-cl-hero', 'data-cl-hero-title', 'data-cl-account-menu', 'data-cl-side-nav', 'data-cl-apps']) el.removeAttribute(attr);
        }
        for (const el of body.querySelectorAll('[data-cl-placeholder],[data-cl-project],[data-cl-effort],[data-cl-mode]')) {
          for (const attr of ['data-cl-placeholder', 'data-cl-project', 'data-cl-effort', 'data-cl-mode']) el.removeAttribute(attr);
        }
      }

      return {
        start() {
          if (active) return;
          active = true;
          body = document.body;
          if (!body) return;
          body.setAttribute(BODY_ATTR, '');
          body.setAttribute('data-cl-skin-version', VERSION);
          styleEl = document.getElementById(STYLE_ID);
          if (styleEl) styleEl.remove();
          styleEl = document.createElement('style');
          styleEl.id = STYLE_ID;
          styleEl.setAttribute('data-plugin', 'dsh-claude-atelier');
          styleEl.textContent = FONT_CSS + '\n' + CSS_TEXT;
          document.head.appendChild(styleEl);
          try {
            observer = new MutationObserver((mutations) => {
              for (const mutation of mutations) {
                if (mutation.type === 'attributes') processAttribute(mutation.target, mutation.attributeName);
              }
              queueProcess();
            });
            observer.observe(body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder', 'data-sidebar-collapsed', 'data-sidebar-drawer'] });
          } catch (error) { console.warn('[Claude Atelier] observer unavailable', error); }
          try { unsubscribeLocale = ctx.locale.subscribe(queueProcess); } catch (error) {}
          processText();
          setTimeout(queueProcess, 120);
          setTimeout(queueProcess, 600);
        },
        stop() {
          active = false;
          if (timer) { clearTimeout(timer); timer = 0; }
          if (observer) { try { observer.disconnect(); } catch (error) {} observer = null; }
          if (unsubscribeLocale) { try { unsubscribeLocale(); } catch (error) {} unsubscribeLocale = null; }
          for (const [node, record] of textRecords) { try { if (node.isConnected && node.nodeValue === record.applied) node.nodeValue = record.original; } catch (error) {} }
          textRecords.clear();
          for (const [element, attrs] of attrRecords) {
            for (const [name, record] of attrs) { try { if (element.isConnected && element.getAttribute(name) === record.applied) element.setAttribute(name, record.original); } catch (error) {} }
          }
          attrRecords.clear();
          cleanupOwned();
          accountMenus.clear();
          ownedHosts.clear();
          if (styleEl) { try { styleEl.remove(); } catch (error) {} styleEl = null; }
          if (body) { try { body.removeAttribute(BODY_ATTR); body.removeAttribute('data-cl-skin-version'); body.removeAttribute(LOCALE_ATTR); } catch (error) {} body = null; }
        },
      };
    }

    /* ── Plugin entry ─────────────────────────────────────────────────────── */

    return {
      inject: ['slots', 'theme', 'locale'],
      apply(ctx) {
        const logFailure = (what, error) => console.warn('[Claude Atelier] ' + what, error);
        try {
          ctx.effect(() => ctx.locale.register(NS, 'zh', STRINGS.zh), 'Claude Atelier: Chinese strings');
          ctx.effect(() => ctx.locale.register(NS, 'en', STRINGS.en), 'Claude Atelier: English strings');
        } catch (error) { logFailure('locale dictionaries unavailable', error); }

        ctx.effect(() => {
          let dispose;
          try { dispose = ctx.theme.overrideTokens('dsh-claude-atelier', TOKEN_OVERRIDES); } catch (error) { logFailure('palette tokens unavailable', error); }
          return () => { if (typeof dispose === 'function') { try { dispose(); } catch (error) {} } };
        }, 'Claude Atelier: palette');

        const stylist = makeDomStylist(ctx);
        ctx.effect(() => { stylist.start(); return () => stylist.stop(); }, 'Claude Atelier: surface');

        const register = (slot, options, component, label) => {
          try { ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, ...options }, component)); }
          catch (error) { logFailure((label || slot) + ' slot unavailable', error); }
        };
        register('conversation.input.model.label', {}, ModelLabel, 'model label');
        const UpgradePanel = makeUpgradePanel(ctx);
        register('plugins.bundle.settings', { id: 'claude-atelier-upgrade', order: -100 }, UpgradePanel, 'one-click upgrade settings');

      },
    };
  },
});
