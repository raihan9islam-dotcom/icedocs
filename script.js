
/* ============================================================
   DATA
   ============================================================ */
const CAT_DESC = {
  'Self-Growth': 'Attention, habit, solitude, and the examined life.',
  'Marriage': 'Repair, ritual, and the ordinary work of staying close.',
  'Painting': 'Abstraction, color, and aesthetic emotion.',
  'Psychology': 'Granularity, spotlight, inner critic, awe.',
  'Neuroscience': 'Sleep, default mode, plasticity, connection.',
  'Philosophy': 'Socrates, Stoicism, Camus, Simone Weil.'
};
try { Object.assign(CAT_DESC, JSON.parse(localStorage.getItem('icedocs-topic-overrides') || '{}')); }
catch (e) { /* Ignore malformed topic drafts. */ }

const AUTHORS = {
  'icedocs-editor': { name:'IceDocs Editor', bio:'Independent editor and author at IceDocs. Writing about ideas, research, society and the examined life.' }
};

const P = (en, bn) => ({ type:'p', en, bn });
const H = (en, bn) => ({ type:'h3', en, bn });
const Q = (en, bn) => ({ type:'quote', en, bn });
const F = (cap, capBn) => ({ type:'figure', cap, capBn });
const D = () => ({ type:'divider' });

// Public writings are loaded from articles.json. No demo articles are embedded here.
let ARTICLES = [];

function normalizeArticle(item) {
  if (!item || typeof item !== 'object') return null;
  const id = String(item.id || '').trim();
  const title = String(item.title || '').trim();
  const url = String(item.url || '').trim();
  if (!id || !title || !url) return null;
  return {
    id,
    cat: String(item.cat || item.category || 'Essays'),
    title,
    titleBn: String(item.titleBn || title),
    dek: String(item.dek || item.description || ''),
    dekBn: String(item.dekBn || item.descriptionBn || item.dek || item.description || ''),
    author: String(item.author || 'icedocs-editor'),
    date: String(item.date || ''),
    read: String(item.read || ''),
    image: String(item.image || ''),
    url,
    body: Array.isArray(item.body) ? item.body : [],
    refs: Array.isArray(item.refs) ? item.refs : []
  };
}

async function loadArticles() {
  try {
    const response = await fetch('./articles.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load articles.json');
    const data = await response.json();
    ARTICLES = Array.isArray(data) ? data.map(normalizeArticle).filter(Boolean) : [];
  } catch (error) {
    ARTICLES = [];
    console.error('IceDocs writings could not be loaded:', error);
  }
}

/* ============================================================
   STATE & HELPERS
   ============================================================ */
const state = { cat:'all', q:'', visible:9, PER:9 };
const $ = (s,r=document) => r.querySelector(s);
const $$ = (s,r=document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const author = id => AUTHORS[id] || { name:'IceDocs', bio:'' };

/* ---- SAVE SYSTEM ---- */
function getSaved() {
  try { return JSON.parse(localStorage.getItem('icedocs-saved') || '[]'); } catch(e){ return []; }
}
function setSaved(arr) {
  try { localStorage.setItem('icedocs-saved', JSON.stringify(arr)); } catch(e){}
  updateSavedUI();
}
function isSaved(id) { return getSaved().includes(id); }
function toggleSave(id, silent) {
  let s = getSaved();
  if (s.includes(id)) { s = s.filter(x => x !== id); if (!silent) toast('Removed from saved'); }
  else { s.push(id); if (!silent) toast('Saved for later'); }
  setSaved(s);
}
function updateSavedUI() {
  const n = getSaved().length;
  const top = document.getElementById('savedCountTop');
  const dot = document.getElementById('savedDot');
  if (top) top.textContent = `(${n})`;
  if (dot) dot.style.display = n > 0 ? 'block' : 'none';

  // Update all bookmark buttons
  $$('[data-bookmark]').forEach(b => {
    const id = b.dataset.bookmark;
    const saved = isSaved(id);
    b.classList.toggle('saved', saved);
    b.innerHTML = `<i class="fa-${saved?'solid':'regular'} fa-bookmark"></i>`;
    if (b.classList.contains('art-action')) {
      b.innerHTML = `<i class="fa-${saved?'solid':'regular'} fa-bookmark"></i> <span class="lang-en">${saved?'Saved':'Save'}</span><span class="lang-bn">${saved?'সংরক্ষিত':'সংরক্ষণ'}</span>`;
    }
  });

  // Refresh saved page if open
  if (!document.getElementById('savedPage').classList.contains('hidden')) {
    renderSavedPage();
  }
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = `<i class="fa-solid fa-check-circle"></i>${msg}`;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

function getFiltered() {
  let list = ARTICLES.slice();
  if (state.cat !== 'all') list = list.filter(a => a.cat === state.cat);
  const q = state.q.trim().toLowerCase();
  if (q) {
    list = list.filter(a =>
      (a.title + ' ' + a.titleBn + ' ' + a.dek + ' ' + a.dekBn + ' ' + a.cat + ' ' + author(a.author).name).toLowerCase().includes(q)
    );
  }
  return list;
}

/* ============================================================
   RENDER HOMEPAGE
   ============================================================ */
function render() {
  const list = getFiltered();
  const shown = list.slice(0, state.visible);
  const grid = $('#grid');
  const more = $('#moreBtn');

  $('#resultsCount').textContent = list.length;
  $('#resultsTitle').textContent = state.cat === 'all' ? (state.q ? `Search: "${state.q}"` : 'All Writings') : state.cat;

  const hero = $('#heroSection');
  if (state.cat === 'all' && !state.q && ARTICLES.length) {
    const lead = ARTICLES[0];
    const side = ARTICLES.slice(1, 4);
    hero.innerHTML = `
      <a class="hero-lead" href="${esc(lead.url || ('#/article/' + lead.id))}" onclick="showArticle(event,'${lead.id}')" aria-label="Open featured writing">
        <div class="home-feature-title"><span class="eyebrow">THE EDITOR'S SELECTION</span><h2><span class="lang-en">${esc(lead.title)}</span><span class="lang-bn">${esc(lead.titleBn)}</span></h2></div>
        <figure class="hero-fig"><img src="${esc(lead.image || './images/editorial-cover.jpg')}" alt="${esc(lead.title)}" loading="eager" width="1600" height="650" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1800&q=85'"></figure>
      </a>`;
    hero.style.display = '';
  } else {
    hero.innerHTML = '';
    hero.style.display = 'none';
  }

  if (!shown.length) {
    grid.innerHTML = `<div class="empty"><i class="fa-regular fa-folder-open"></i><h3><span class="lang-en">No writings found</span><span class="lang-bn">কোনো প্রবন্ধ পাওয়া যায়নি</span></h3><p><span class="lang-en">Try a different keyword or topic.</span><span class="lang-bn">অন্য কীওয়ার্ড বা বিষয় চেষ্টা করুন।</span></p></div>`;
  } else {
    grid.innerHTML = shown.map((a, i) => {
      const isFeature = (state.cat === 'all' && !state.q && i === 3);
      const variant = (i % 7 === 5) ? ' textonly' : '';
      const saved = isSaved(a.id);
      const bm = `<button class="card-bookmark ${saved?'saved':''}" data-bookmark="${a.id}" onclick="event.stopPropagation();event.preventDefault();toggleSave('${a.id}')" aria-label="Save"><i class="fa-${saved?'solid':'regular'} fa-bookmark"></i></button>`;
      if (isFeature) {
        return `
          <a class="story feature" href="${esc(a.url || ('#/article/' + a.id))}" onclick="showArticle(event,'${a.id}')">
            ${bm}
            <div>
              <div class="kicker">${esc(displayTopic(a.cat))}</div>
              <h3><span class="lang-en">${esc(a.title)}</span><span class="lang-bn">${esc(a.titleBn)}</span></h3>
              <p class="dek"><span class="lang-en">${esc(a.dek)}</span><span class="lang-bn">${esc(a.dekBn)}</span></p>
              <div class="bylines"><span class="who">By ${esc(author(a.author).name)}</span><span>${a.date}</span><span>${a.read}</span></div>
            </div>
            <figure><img src="${esc(a.image || '')}" alt="${esc(a.title)}" loading="lazy" width="600" height="300"></figure>
          </a>`;
      }
      return `
        <a class="story${variant}" href="${esc(a.url || ('#/article/' + a.id))}" onclick="showArticle(event,'${a.id}')">
          ${bm}
          ${variant ? '' : `<figure><img src="${esc(a.image || '')}" alt="${esc(a.title)}" loading="lazy" width="400" height="180"></figure>`}
          <div class="kicker">${esc(displayTopic(a.cat))}</div>
          <h3><span class="lang-en">${esc(a.title)}</span><span class="lang-bn">${esc(a.titleBn)}</span></h3>
          <p class="dek"><span class="lang-en">${esc(a.dek)}</span><span class="lang-bn">${esc(a.dekBn)}</span></p>
          <div class="bylines"><span class="who">By ${esc(author(a.author).name)}</span><span>${a.date}</span></div>
        </a>`;
    }).join('');
  }

  const moreWrap = $('#moreWrap');
  if (more && moreWrap) {
    const hasMore = list.length > shown.length;
    moreWrap.style.display = hasMore ? 'block' : 'none';
    more.hidden = !hasMore;
  }

  updateSavedUI();
}

function cardHTML(a) {
  const saved = isSaved(a.id);
  return `
    <a class="story" href="${esc(a.url || ('#/article/' + a.id))}" onclick="showArticle(event,'${a.id}')">
      <button class="card-bookmark ${saved?'saved':''}" data-bookmark="${a.id}" onclick="event.stopPropagation();event.preventDefault();toggleSave('${a.id}')" aria-label="Save"><i class="fa-${saved?'solid':'regular'} fa-bookmark"></i></button>
      <div class="writing-row"><img class="writing-thumb" src="${esc(a.image || '')}" alt="" loading="lazy"><div class="writing-row-copy"><div class="writing-card-top"><span class="kicker">${esc(displayTopic(a.cat))}</span><span class="writing-card-read">${a.read}</span></div>
      <h3><span class="lang-en">${esc(a.title)}</span><span class="lang-bn">${esc(a.titleBn)}</span></h3>
      <p class="dek"><span class="lang-en">${esc(a.dek)}</span><span class="lang-bn">${esc(a.dekBn)}</span></p>
      <div class="bylines"><span class="who">By ${esc(author(a.author).name)}</span><span>${a.date}</span><span class="read-link">Read writing ↗</span></div></div></div>
    </a>`;
}

function renderSavedPage() {
  const ids = getSaved();
  const list = ARTICLES.filter(a => ids.includes(a.id));
  const grid = document.getElementById('savedGrid');
  if (!grid) return;
  grid.innerHTML = list.map(a => cardHTML(a)).join('') || `<div class="empty"><i class="fa-regular fa-bookmark"></i><h3><span class="lang-en">No saved writings yet</span><span class="lang-bn">এখনও কোনো সংরক্ষিত প্রবন্ধ নেই</span></h3><p><span class="lang-en">Tap the bookmark icon on any essay to save it here.</span><span class="lang-bn">এখানে সংরক্ষণ করতে যেকোনো প্রবন্ধের বুকমার্ক আইকনে ট্যাপ করুন।</span></p></div>`;
}

/* ============================================================
   ARTICLE PAGES
   ============================================================ */
let pagesBuilt = false;
function slugify(s) {
  return String(s).toLowerCase().replace(/[^\w\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'').slice(0,60);
}

function buildPages() {
  if (pagesBuilt) return;
  const root = $('#articleRoot');

  root.innerHTML = ARTICLES.map(a => {
    const au = author(a.author);
    const isSavedNow = isSaved(a.id);

    const headings = [];
    const bodyHTML = a.body.map(b => {
      if (b.type === 'p') return `<p><span class="lang-en">${b.en}</span><span class="lang-bn">${b.bn}</span></p>`;
      if (b.type === 'h3') {
        const id = 'h-' + slugify(b.en);
        headings.push({ id, en:b.en, bn:b.bn });
        return `<h3 id="${id}"><a class="anchor" href="#${id}" onclick="event.stopPropagation()"><span class="lang-en">${b.en}</span><span class="lang-bn">${b.bn}</span></a></h3>`;
      }
      if (b.type === 'quote') return `<blockquote><span class="lang-en">${b.en}</span><span class="lang-bn">${b.bn}</span></blockquote>`;
      if (b.type === 'divider') return `<div class="art-divider" aria-hidden="true">· · ·</div>`;
      if (b.type === 'figure') return `<figure class="inline"><img src="${a.image}" alt="${esc(b.cap)}" loading="lazy"><figcaption><span class="lang-en">${b.cap}</span><span class="lang-bn">${b.capBn}</span></figcaption></figure>`;
      return '';
    }).join('');

    const tocHTML = headings.length > 1 ? `
      <nav class="toc" aria-label="Table of contents">
        <h4><span class="lang-en">In this essay</span><span class="lang-bn">এই প্রবন্ধে</span></h4>
        <ol>${headings.map(h => `<li><a href="#${h.id}"><span class="lang-en">${esc(h.en)}</span><span class="lang-bn">${esc(h.bn)}</span></a></li>`).join('')}</ol>
      </nav>` : '';

    const refsHTML = (a.refs && a.refs.length) ? `
      <div class="refs">
        <h3><span class="lang-en">References &amp; Further Reading</span><span class="lang-bn">তথ্যসূত্র ও আরও পড়া</span></h3>
        <ol>${a.refs.map(r => {
          const text = typeof r === 'string' ? r : r.text;
          const url = typeof r === 'string' ? null : r.url;
          return `<li>${url ? `<a href="${url}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text)}</li>`;
        }).join('')}</ol>
      </div>` : '';

    const sameCat = ARTICLES.filter(x => x.cat === a.cat && x.id !== a.id);
    const next = sameCat.length ? sameCat[0] : ARTICLES[(ARTICLES.indexOf(a)+1) % ARTICLES.length];
    const nextHTML = `
      <div class="next-read">
        <div class="label"><span class="lang-en">Read Next</span><span class="lang-bn">পরবর্তী পড়ুন</span></div>
        <a href="#/article/${next.id}" onclick="showArticle(event,'${next.id}')">
          <h3><span class="lang-en">${esc(next.title)}</span><span class="lang-bn">${esc(next.titleBn)}</span></h3>
          <div class="bylines"><span class="who">By ${esc(author(next.author).name)}</span><span>${next.date}</span></div>
        </a>
      </div>`;

    return `
      <article class="article-page" id="page-${a.id}" aria-labelledby="title-${a.id}">
        <div class="article-shell">
          <a class="backlink" href="#" onclick="showHome(event)">
            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
            <span class="lang-en">Back</span><span class="lang-bn">ফিরুন</span>
          </a>
          <div class="art-kicker">${esc(displayTopic(a.cat))}</div>
          <h1 class="art-title" id="title-${a.id}">
            <span class="lang-en">${esc(a.title)}</span>
            <span class="lang-bn">${esc(a.titleBn)}</span>
          </h1>
          <p class="art-dek">
            <span class="lang-en">${esc(a.dek)}</span>
            <span class="lang-bn">${esc(a.dekBn)}</span>
          </p>
          <hr class="art-rule">
          <div class="art-meta">
            <span class="who">By <a href="#/author/${a.author}" onclick="showAuthor(event,'${a.author}')">${esc(au.name)}</a></span>
            <span>${a.date}</span>
            <span>${a.read}</span>
          </div>

          <div class="art-actions">
            <button class="art-action ${isSavedNow?'saved':''}" data-bookmark="${a.id}" onclick="toggleSave('${a.id}')" aria-label="Save">
              <i class="fa-${isSavedNow?'solid':'regular'} fa-bookmark"></i>
              <span class="lang-en">${isSavedNow?'Saved':'Save'}</span><span class="lang-bn">${isSavedNow?'সংরক্ষিত':'সংরক্ষণ'}</span>
            </button>
            <div style="position:relative;display:inline-block">
              <button class="art-action" onclick="toggleShareMenu(event,'${a.id}')" aria-label="Share">
                <i class="fa-solid fa-share-nodes"></i>
                <span class="lang-en">Share</span><span class="lang-bn">শেয়ার</span>
              </button>
              <div class="share-menu" id="share-${a.id}">
                <button onclick="copyLink('${a.id}')"><i class="fa-solid fa-link"></i>Copy link</button>
                <a href="#" onclick="shareTo(event,'${a.id}','x')"><span class="x-mark" aria-hidden="true">𝕏</span>X (Twitter)</a>
                <a href="#" onclick="shareTo(event,'${a.id}','facebook')"><i class="fa-brands fa-facebook-f"></i>Facebook</a>
                <a href="#" onclick="shareTo(event,'${a.id}','linkedin')"><i class="fa-brands fa-linkedin-in"></i>LinkedIn</a>
                <a href="#" onclick="shareTo(event,'${a.id}','whatsapp')"><i class="fa-brands fa-whatsapp"></i>WhatsApp</a>
                <button onclick="shareTo(event,'${a.id}','email')"><i class="fa-solid fa-envelope"></i>Email</button>
              </div>
            </div>
            <button class="art-action" onclick="minimizeArticle('${a.id}')" aria-label="Minimize this writing"><i class="fa-solid fa-window-minimize"></i><span class="lang-en">Minimize</span><span class="lang-bn">ছোট করুন</span></button>
            <button class="art-action" onclick="printArticle()" aria-label="Print">
              <i class="fa-solid fa-print"></i>
              <span class="lang-en">Print</span><span class="lang-bn">প্রিন্ট</span>
            </button>
          </div>

          <div class="audio-card" data-audio="${a.id}">
            <button class="audio-play" type="button" aria-label="Listen" data-act="toggle">
              <i class="fa-solid fa-play" aria-hidden="true"></i>
            </button>
            <div class="audio-body">
              <div class="audio-top">
                <span><span class="lang-en">Listen</span><span class="lang-bn">শুনুন</span></span>
                <div class="audio-options"><select class="audio-language" data-audio-lang aria-label="Audio language"><option value="en">English</option><option value="bn">বাংলা</option></select><button class="audio-speed" data-speed type="button" aria-label="Change playback speed">1×</button></div>
              </div>
              <div class="audio-track" role="slider" tabindex="0" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <div class="audio-fill" data-fill></div>
              </div>
            </div>
            <div class="audio-time" data-time>0:00 / 0:00</div>
          </div>

          ${tocHTML}

          <figure class="art-hero">
            <img src="${a.image}" alt="${esc(a.title)}" loading="eager" width="800" height="440">
            <figcaption>
              <span class="lang-en">${esc(a.heroCaption)}</span>
              <span class="lang-bn">${esc(a.heroCaptionBn)}</span>
            </figcaption>
          </figure>

          <div class="art-body">${bodyHTML}</div>

          <div class="citebox">
            <strong>How to cite:</strong>
            ${esc(au.name)} (2025). "<span class="lang-en">${esc(a.title)}</span><span class="lang-bn">${esc(a.titleBn)}</span>." <em>IceDocs</em>, Vol. 12, No. 4.
            DOI: <span class="doi">${a.doi}</span><br>
            <strong>License:</strong> CC BY 4.0
          </div>

          ${refsHTML}

          <div class="author-bio">
            <div class="avatar" aria-hidden="true">${esc(au.name.charAt(0))}</div>
            <div>
              <h4>About <a href="#/author/${a.author}" onclick="showAuthor(event,'${a.author}')">${esc(au.name)}</a></h4>
              <p>${esc(au.bio)}</p>
            </div>
          </div>

          ${nextHTML}
        </div>
      </article>
    `;
  }).join('');

  pagesBuilt = true;
  wireAudio();
}

/* ============================================================
   ROUTING
   ============================================================ */
function parseHash() {
  const h = location.hash || '';
  let m;
  if ((m = h.match(/^#\/article\/([\w-]+)$/))) return { type:'article', id:m[1] };
  if ((m = h.match(/^#\/category\/([\w-]+)$/))) return { type:'category', cat:decodeURIComponent(m[1]) };
  if ((m = h.match(/^#\/author\/([\w-]+)$/))) return { type:'author', id:m[1] };
  if (h === '#/articles') return { type:'articles' };
  if (h === '#/topics' || h === '#/discover') return { type:'articles' };
  if (h === '#/authors') return { type:'about' };
  if (h === '#/library') return { type:'library' };
  if (h === '#/admin') return { type:'admin' };
  if (h === '#/about') return { type:'about' };
  if (h === '#/saved') return { type:'saved' };
  if (h === '#rss') return { type:'rss' };
  return { type:'home' };
}

function hideAll() {
  $('#homepage').classList.add('hidden');
  $('#categoryPage').classList.add('hidden');
  $('#authorPage').classList.add('hidden');
  $('#savedPage').classList.add('hidden');
  $('#rssPage').classList.add('hidden');
  ['articlesPage','topicsPage','discoverPage','authorsPage','aboutPage','libraryPage','adminPage'].forEach(id => $('#'+id).classList.add('hidden'));
  $$('.article-page').forEach(p => p.classList.remove('active'));
  document.body.classList.remove('reading');
}

function route() {
  const r = parseHash();
  hideAll();
  updatePrimaryNav();

  if (r.type === 'article') {
    buildPages();
    const page = document.getElementById('page-' + r.id);
    const a = ARTICLES.find(x => x.id === r.id);
    if (page) {
      page.classList.add('active');
      document.body.classList.add('reading');
      const lang = document.documentElement.getAttribute('lang');
      document.title = (lang === 'bn' ? a.titleBn : a.title) + ' — IceDocs';
      window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
      initReadProgress(page);
      initTocObserver(page);
    } else {
      location.hash = '#/';
    }
  } else if (r.type === 'category') {
    buildPages();
    const cat = r.cat;
    const list = ARTICLES.filter(a => a.cat === cat);
    $('#catTitle').innerHTML = `<span class="lang-en">${esc(cat)}</span><span class="lang-bn">${esc(cat)}</span>`;
    $('#catDesc').innerHTML = `<span class="lang-en">${esc(CAT_DESC[cat]||'')}</span><span class="lang-bn">${esc(CAT_DESC[cat]||'')}</span>`;
    $('#catGrid').innerHTML = list.map(a => cardHTML(a)).join('') || `<div class="empty"><h3>No writings yet</h3></div>`;
    $('#categoryPage').classList.remove('hidden');
    document.title = cat + ' — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'author') {
    buildPages();
    const au = AUTHORS[r.id];
    if (!au) { location.hash = '#/'; return; }
    const list = ARTICLES.filter(a => a.author === r.id);
    $('#authorTitle').textContent = au.name;
    $('#authorCard').innerHTML = `
      <div class="avatar-lg">${esc(au.name.charAt(0))}</div>
      <div>
        <h2>${esc(au.name)}</h2>
        <p>${esc(au.bio)}</p>
      </div>`;
    $('#authorGrid').innerHTML = list.map(a => cardHTML(a)).join('');
    $('#authorPage').classList.remove('hidden');
    document.title = au.name + ' — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'articles') {
    buildPages();
    $('#articlesGrid').innerHTML = ARTICLES.map(a => cardHTML(a)).join('');
    renderWritingTopics();
    $('#articlesPage').classList.remove('hidden');
    document.title = 'All Writings — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'topics') {
    const topics = Object.keys(CAT_DESC);
    $('#topicsGrid').innerHTML = topics.map(cat => {
      const count = ARTICLES.filter(a => a.cat === cat).length;
      return `<a class="topic-card" href="#/category/${encodeURIComponent(cat)}" onclick="showCategory(event,'${cat}')">
        <h2>${esc(cat)}</h2><p>${esc(CAT_DESC[cat] || 'Explore writings on this subject.')}</p>
        <span class="topic-meta">${count} ${count === 1 ? 'essay' : 'writings'} · Explore topic</span></a>`;
    }).join('');
    $('#topicsPage').classList.remove('hidden');
    document.title = 'Topics — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'discover') {
    buildPages();
    $('#featuredGrid').innerHTML = ARTICLES.slice(0,3).map(a => cardHTML(a)).join('');
    $('#discoverGrid').innerHTML = ARTICLES.slice(3).map(a => cardHTML(a)).join('');
    $('#discoverPage').classList.remove('hidden');
    document.title = 'Discover — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'authors') {
    const authorEntries = Object.entries(AUTHORS);
    $('#authorsGrid').innerHTML = authorEntries.map(([id, au]) => {
      const count = ARTICLES.filter(a => a.author === id).length;
      return `<a class="author-directory-card" href="#/author/${id}" onclick="showAuthor(event,'${id}')">
        <div class="avatar-lg">${esc(au.name.charAt(0))}</div><div><h2>${esc(au.name)}</h2>
        <p>${esc(au.bio)}</p><span class="author-count">${count} ${count === 1 ? 'essay' : 'writings'}</span></div></a>`;
    }).join('');
    $('#authorsPage').classList.remove('hidden');
    document.title = 'Authors — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'about') {
    $('#aboutPage').classList.remove('hidden');
    document.title = 'About — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'library') {
    $('#libraryPage').classList.remove('hidden');
    document.title = 'Library — IceDocs';
    renderLibraryDrafts();
    window.scrollTo({ top:0, behavior:'auto' });
  } else if (r.type === 'admin') {
    $('#adminPage').classList.remove('hidden');
    document.title = 'Admin Workspace — IceDocs';
    initAdminWorkspace();
    window.scrollTo({ top:0, behavior:'auto' });
  } else if (r.type === 'saved') {
    buildPages();
    renderSavedPage();
    $('#savedPage').classList.remove('hidden');
    document.title = 'Saved — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else if (r.type === 'rss') {
    $('#rssPage').classList.remove('hidden');
    document.title = 'RSS — IceDocs';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  } else {
    buildPages();
    $('#homepage').classList.remove('hidden');
    document.title = 'IceDocs — Thoughts & Feelings';
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
  }
  renderMiniReader();
}

function updatePrimaryNav() {
  const type = parseHash().type;
  const active = type === 'category' ? 'articles' : type === 'author' ? 'about' : type === 'article' ? 'articles' : type === 'saved' ? 'library' : type;
  $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === active));
}
let minimizedArticleId = null;
function displayTopic(cat) { return ({'Essays':'Thoughts','Ideas':'Feelings','ESSAYS':'THOUGHTS','IDEAS':'FEELINGS'})[cat] || cat; }
function renderWritingTopics() {
  const el = document.getElementById('writingTopics');
  if (!el) return;
  const cats = Object.keys(CAT_DESC);
  el.innerHTML = `<button class="topic-chip active" onclick="filterWritings('all',this)">All writings</button>` + cats.map(cat => `<button class="topic-chip" onclick="filterWritings('${cat.replace(/'/g,"\\'")}',this)">${esc(displayTopic(cat))} <span>${ARTICLES.filter(a=>a.cat===cat).length}</span></button>`).join('');
}
function filterWritings(cat, btn) {
  $$('.topic-chip').forEach(x=>x.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const list = cat==='all' ? ARTICLES : ARTICLES.filter(a=>a.cat===cat);
  $('#articlesGrid').innerHTML = list.map(a=>cardHTML(a)).join('') || '<p class="empty">No writings in this topic yet.</p>';
}
function minimizeArticle(id) {
  minimizedArticleId = id;
  const a = ARTICLES.find(x=>x.id===id);
  if (!a) return;
  history.pushState(null,'','#/');
  route();
  renderMiniReader();
}
function renderMiniReader() {
  const el = document.getElementById('miniReader');
  if (!el) return;
  const a = ARTICLES.find(x=>x.id===minimizedArticleId);
  if (!a) { el.hidden=true; return; }
  el.hidden=false;
  el.innerHTML = `<div class="mini-reader-copy"><span class="eyebrow">CONTINUE READING</span><strong>${esc(a.title)}</strong><small>${esc(displayTopic(a.cat))} · ${a.read}</small></div><button onclick="restoreMiniArticle()"><i class="fa-solid fa-book-open"></i> Continue</button><button class="mini-close" aria-label="Close minimized writing" onclick="closeMiniReader()"><i class="fa-solid fa-xmark"></i></button>`;
}
function restoreMiniArticle() { if (!minimizedArticleId) return; const id=minimizedArticleId; minimizedArticleId=null; renderMiniReader(); history.pushState(null,'','#/article/'+id); route(); }
function closeMiniReader() { minimizedArticleId=null; renderMiniReader(); }

function showPage(e, page) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  stopAudio();
  const routes = { articles:'#/articles', writings:'#/articles', topics:'#/articles', discover:'#/articles', authors:'#/about', library:'#/library', about:'#/about' };
  history.pushState(null, '', routes[page] || '#/');
  $('#primaryNav')?.classList.remove('open');
  $('#navToggle')?.setAttribute('aria-expanded','false');
  route();
}
function showAdmin(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  stopAudio();
  history.pushState(null, '', '#/admin');
  $('#primaryNav')?.classList.remove('open');
  route();
}
function showCategory(e, cat) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  history.pushState(null, '', '#/category/' + encodeURIComponent(cat));
  route();
}
function showArticle(e, id) {
  const article = ARTICLES.find(x => x.id === id);
  if (article && article.url) {
    // Let the anchor open the standalone article HTML page normally.
    return;
  }
  if (e) { e.preventDefault(); e.stopPropagation(); }
  stopAudio();
  history.pushState(null, '', '#/article/' + id);
  route();
}
function showHome(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  stopAudio();
  history.pushState(null, '', '#/');
  route();
}
function showSaved(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  stopAudio();
  history.pushState(null, '', '#/saved');
  route();
}
function showRss(e) {
  if (e) { e.preventDefault(); }
  history.pushState(null, '', '#rss');
  route();
}
function showAuthor(e, id) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  history.pushState(null, '', '#/author/' + id);
  route();
}
window.addEventListener('popstate', route);
window.addEventListener('hashchange', route);

const navToggle = document.getElementById('navToggle');
if (navToggle) navToggle.addEventListener('click', () => {
  const menu = document.getElementById('primaryNav');
  if (!menu) return;
  const open = menu.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navToggle.innerHTML = `<i class="fa-solid ${open ? 'fa-xmark' : 'fa-bars'}"></i>`;
});
document.querySelectorAll('a[href="#newsletter"]').forEach(link => link.addEventListener('click', e => {
  if (!document.getElementById('newsletter')) return;
  if (parseHash().type !== 'home') {
    e.preventDefault();
    showHome();
    setTimeout(() => document.getElementById('newsletter')?.scrollIntoView({behavior:'smooth'}), 80);
  }
}));

/* ============================================================
   FILTERS + SEARCH
   ============================================================ */
function setCat(cat) {
  state.cat = cat;
  state.visible = 9;
  $$('#cats button').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.cat === cat));
  });
  if (parseHash().type !== 'home') { history.pushState(null, '', '#/'); }
  route();
  render();
  document.querySelector('#grid')?.scrollIntoView({ behavior:'smooth', block:'start' });
}

// Category navigation now lives on the Topics page; legacy category tabs removed.

const searchInput = $('#search');
const searchWrap = $('#searchwrap');
const searchClear = $('#searchClear');

let searchT;
searchInput.addEventListener('input', e => {
  const v = e.target.value;
  searchWrap.classList.toggle('has-value', !!v);
  clearTimeout(searchT);
  searchT = setTimeout(() => {
    state.q = v;
    state.visible = 9;
    if (parseHash().type !== 'home') { history.pushState(null, '', '#/'); }
    route();
    render();
  }, 150);
});
searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchWrap.classList.remove('has-value');
  state.q = '';
  state.visible = 9;
  if (parseHash().type !== 'home') { history.pushState(null, '', '#/'); }
  route();
  render();
  searchInput.focus();
});

document.querySelectorAll('[data-cat-link]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    history.pushState(null, '', '#/category/' + encodeURIComponent(a.dataset.catLink));
    route();
  });
});

/* ============================================================
   LOAD MORE
   ============================================================ */
function loadMore() {
  state.visible += state.PER;
  render();
}

/* ============================================================
   SETTINGS PANEL
   ============================================================ */
const settingsPanel = $('#settingsPanel');
const settingsOverlay = $('#settingsOverlay');
const settingsBtn = $('#settingsBtn');

function openSettings() {
  settingsPanel.classList.add('open');
  settingsOverlay.classList.add('open');
  settingsPanel.setAttribute('aria-hidden', 'false');
  settingsBtn.setAttribute('aria-expanded', 'true');
  syncSettingsUI();
  document.body.style.overflow = 'hidden';
}
function closeSettings() {
  settingsPanel.classList.remove('open');
  settingsOverlay.classList.remove('open');
  settingsPanel.setAttribute('aria-hidden', 'true');
  settingsBtn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}
settingsBtn.addEventListener('click', openSettings);
settingsOverlay.addEventListener('click', closeSettings);

function syncSettingsUI() {
  const theme = document.documentElement.getAttribute('data-theme') || 'light';
  const fs = document.documentElement.getAttribute('data-fontsize') || 'md';
  const fst = document.documentElement.getAttribute('data-fontstyle') || 'serif';
  const lang = document.documentElement.getAttribute('lang') || 'en';

  $$('[data-theme-opt]').forEach(b => {
    const on = b.dataset.themeOpt === theme;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
  $$('[data-fontsize-opt]').forEach(b => {
    const on = b.dataset.fontsizeOpt === fs;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
  $$('[data-fontstyle-opt]').forEach(b => {
    const on = b.dataset.fontstyleOpt === fst;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
  $$('[data-lang-opt]').forEach(b => {
    const on = b.dataset.langOpt === lang;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', String(on));
  });
}

/* Theme */
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('icedocs-theme', t); } catch(e){}
  syncSettingsUI();
}
$$('[data-theme-opt]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeOpt)));

/* Font size */
function setFontSize(s) {
  document.documentElement.setAttribute('data-fontsize', s);
  try { localStorage.setItem('icedocs-fontsize', s); } catch(e){}
  syncSettingsUI();
}
$$('[data-fontsize-opt]').forEach(b => b.addEventListener('click', () => setFontSize(b.dataset.fontsizeOpt)));

/* Font style */
function setFontStyle(s) {
  document.documentElement.setAttribute('data-fontstyle', s);
  try { localStorage.setItem('icedocs-fontstyle', s); } catch(e){}
  syncSettingsUI();
}
$$('[data-fontstyle-opt]').forEach(b => b.addEventListener('click', () => setFontStyle(b.dataset.fontstyleOpt)));

/* Language */
function setLang(lang) {
  document.documentElement.setAttribute('lang', lang);
  try { localStorage.setItem('icedocs-lang', lang); } catch(e){}
  syncSettingsUI();
  const r = parseHash();
  if (r.type === 'article') {
    const a = ARTICLES.find(x => x.id === r.id);
    if (a) document.title = (lang === 'bn' ? a.titleBn : a.title) + ' — IceDocs';
  }
  if (r.type === 'home') render();
  if (tts.id) {
    const wasPlaying = !tts.paused;
    const currentId = tts.id;
    stopAudio();
    if (wasPlaying) setTimeout(() => toggleAudio(currentId), 50);
  }
}
$$('[data-lang-opt]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.langOpt)));

/* Escape closes settings */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (settingsPanel.classList.contains('open')) { closeSettings(); return; }
    if (parseHash().type !== 'home') showHome();
    else stopAudio();
    $$('.share-menu').forEach(m => m.classList.remove('open'));
    $('#primaryNav')?.classList.remove('open');
    $('#navToggle')?.setAttribute('aria-expanded','false');
  }
});

/* ============================================================
   RESPONSIVE NAVIGATION — hide mobile dock on downward scroll
   ============================================================ */
(function responsiveNavigation() {
  const header = document.getElementById('siteHeader');
  const dock = document.getElementById('mobileBottomNav');
  let lastY = window.scrollY, ticking = false;
  function update() {
    const y = window.scrollY;
    header?.classList.toggle('compact', y > 40);
    if (dock && window.matchMedia('(max-width:760px)').matches) {
      const delta = y - lastY;
      if (y < 70 || delta < -5) dock.classList.remove('hidden-by-scroll');
      else if (delta > 5 && y > 100) dock.classList.add('hidden-by-scroll');
    } else dock?.classList.remove('hidden-by-scroll');
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, {passive:true});
  window.addEventListener('resize', update);
})();

/* ============================================================
   READING PROGRESS + TOC OBSERVER
   ============================================================ */
let tocObs = null;

function initReadProgress(page) {
  const bar = $('#readProgress');
  function update() {
    const rect = page.getBoundingClientRect();
    const total = page.offsetHeight - window.innerHeight;
    if (total <= 0) { bar.style.width = '100%'; return; }
    const scrolled = Math.min(total, Math.max(0, -rect.top));
    bar.style.width = ((scrolled / total) * 100).toFixed(1) + '%';
  }
  window.removeEventListener('scroll', update);
  window.addEventListener('scroll', update, { passive:true });
  update();
}

function initTocObserver(page) {
  if (tocObs) { tocObs.disconnect(); tocObs = null; }
  const links = page.querySelectorAll('.toc a');
  if (!links.length) return;
  const headings = page.querySelectorAll('.art-body h3[id]');
  tocObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('current'));
        const link = page.querySelector(`.toc a[href="#${entry.target.id}"]`);
        if (link) link.classList.add('current');
      }
    });
  }, { rootMargin:'-120px 0px -60% 0px', threshold:0 });
  headings.forEach(h => tocObs.observe(h));
}

/* ============================================================
   SHARE
   ============================================================ */
function toggleShareMenu(e, id) {
  e.stopPropagation();
  $$('.share-menu').forEach(m => m.classList.remove('open'));
  const menu = document.getElementById('share-' + id);
  if (menu) menu.classList.toggle('open');
}
document.addEventListener('click', () => {
  $$('.share-menu').forEach(m => m.classList.remove('open'));
});

function articleURL(id) {
  const base = location.origin + location.pathname;
  return base + '#/article/' + id;
}
function copyLink(id) {
  const url = articleURL(id);
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => toast('Link copied'));
  } else {
    const t = document.createElement('textarea');
    t.value = url; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Link copied'); } catch(e){}
    document.body.removeChild(t);
  }
  $$('.share-menu').forEach(m => m.classList.remove('open'));
}
function shareTo(e, id, network) {
  if (e) e.preventDefault();
  const a = ARTICLES.find(x => x.id === id);
  if (!a) return;
  const url = encodeURIComponent(articleURL(id));
  const text = encodeURIComponent(a.title);
  let u = '';
  switch(network) {
    case 'x': u = `https://twitter.com/intent/tweet?text=${text}&url=${url}`; break;
    case 'facebook': u = `https://www.facebook.com/sharer/sharer.php?u=${url}`; break;
    case 'linkedin': u = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`; break;
    case 'whatsapp': u = `https://wa.me/?text=${text}%20${url}`; break;
    case 'email': u = `mailto:?subject=${text}&body=${url}`; break;
  }
  if (u) window.open(u, '_blank', 'noopener');
  $$('.share-menu').forEach(m => m.classList.remove('open'));
}
function printArticle() { window.print(); }

/* ============================================================
   AUDIO PLAYER
   ============================================================ */
let tts = { utter:null, id:null, playing:false, paused:false, startedAt:0, pausedElapsed:0, totalMs:0, rate:1 };
let audioTicker = null;

function estimateMs(text, lang, rate) {
  const words = Math.max(20, text.length / 5.5);
  const wpm = (lang === 'bn' ? 130 : 165) * (rate || 1);
  return Math.max(20000, (words / wpm) * 60 * 1000);
}
function getArticlePlainText(id, lang) {
  const a = ARTICLES.find(x => x.id === id);
  if (!a) return '';
  const parts = [lang === 'bn' ? a.titleBn : a.title, lang === 'bn' ? a.dekBn : a.dek];
  a.body.forEach(b => {
    if (b.type === 'p' || b.type === 'h3' || b.type === 'quote') parts.push(lang === 'bn' ? b.bn : b.en);
  });
  return parts.join('. ');
}
function hasBengaliVoice() {
  if (!('speechSynthesis' in window)) return false;
  return speechSynthesis.getVoices().some(v => v.lang && v.lang.toLowerCase().startsWith('bn'));
}
function fmt(ms) {
  const s = Math.max(0, Math.round(ms/1000));
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
}
function wireAudio() {
  document.querySelectorAll('.audio-card').forEach(card => {
    const id = card.dataset.audio;
    const playBtn = card.querySelector('[data-act="toggle"]');
    const track = card.querySelector('.audio-track');
    const fill = card.querySelector('[data-fill]');
    const timeEl = card.querySelector('[data-time]');
    const speedBtn = card.querySelector('[data-speed]');
    const speed = [1, 1.25, 1.5, 2, 0.75];

    const langSelect = card.querySelector('[data-audio-lang]');
    if (langSelect) langSelect.value = document.documentElement.getAttribute('lang') || 'en';
    playBtn.addEventListener('click', () => toggleAudio(id, null, langSelect?.value));
    langSelect?.addEventListener('change', () => {
      if (tts.id === id) { stopAudio(); toggleAudio(id, null, langSelect.value); }
    });
    track.addEventListener('click', e => seekAudio(id, e, track));
    speedBtn.addEventListener('click', () => {
      const cur = parseFloat(speedBtn.textContent) || 1;
      const idx = speed.indexOf(cur);
      const next = speed[(idx + 1) % speed.length];
      speedBtn.textContent = next + '×';
      if (tts.id === id && !tts.paused) {
        const wasAt = (Date.now() - tts.startedAt) / tts.totalMs;
        stopAudio();
        toggleAudio(id, next, langSelect?.value);
        setTimeout(() => seekToPct(id, wasAt), 60);
      }
    });

    card._sync = () => {
      if (tts.id !== id) {
        playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        playBtn.setAttribute('aria-label','Play');
        fill.style.width = '0%';
        timeEl.textContent = '0:00 / 0:00';
        return;
      }
      const pct = tts.totalMs ? Math.min(1, Math.max(0, (Date.now() - tts.startedAt) / tts.totalMs)) : 0;
      fill.style.width = (pct*100).toFixed(2) + '%';
      track.setAttribute('aria-valuenow', String(Math.round(pct*100)));
      timeEl.textContent = `${fmt(pct*tts.totalMs)} / ${fmt(tts.totalMs)}`;
      playBtn.innerHTML = tts.paused
        ? '<i class="fa-solid fa-play"></i>'
        : '<i class="fa-solid fa-pause"></i>';
    };
  });
}

function tickAudioUI() {
  document.querySelectorAll('.audio-card').forEach(card => card._sync && card._sync());
}
function startTicker() {
  if (audioTicker) return;
  audioTicker = setInterval(tickAudioUI, 500);
}
function stopTicker() {
  if (audioTicker) { clearInterval(audioTicker); audioTicker = null; }
}

function toggleAudio(id, forceRate, chosenLang) {
  if (!('speechSynthesis' in window)) { alert('Your browser does not support audio.'); return; }
  const lang = chosenLang || document.documentElement.getAttribute('lang') || 'en';

  if (tts.id === id && !forceRate) {
    if (tts.paused) {
      speechSynthesis.resume();
      tts.paused = false;
      tts.startedAt = Date.now() - (tts.pausedElapsed || 0);
      tickAudioUI();
      startTicker();
    } else {
      speechSynthesis.pause();
      tts.paused = true;
      tts.pausedElapsed = Date.now() - tts.startedAt;
      stopTicker();
      tickAudioUI();
    }
    return;
  }

  stopAudio();
  const text = getArticlePlainText(id, lang);
  if (!text) return;

  if (lang === 'bn' && !hasBengaliVoice()) {
    if (!confirm('A Bengali voice is not available in this browser or device. Install a Bengali text-to-speech voice in your device settings and try again.')) return;
  }

  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
  u.rate = forceRate || 1;
  u.pitch = 1;
  const voices = speechSynthesis.getVoices();
  const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang === 'bn' ? 'bn' : 'en'));
  if (match) u.voice = match;

  u.onend = () => { stopAudio(); tickAudioUI(); };
  u.onerror = () => { stopAudio(); tickAudioUI(); };

  tts.utter = u;
  tts.id = id;
  tts.playing = true;
  tts.paused = false;
  tts.rate = u.rate;
  tts.totalMs = estimateMs(text, lang, u.rate);
  tts.startedAt = Date.now();
  tts.pausedElapsed = 0;

  speechSynthesis.speak(u);
  startTicker();
  tickAudioUI();
}

function seekAudio(id, e, track) {
  if (tts.id !== id) return;
  const rect = track.getBoundingClientRect();
  const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  seekToPct(id, pct);
}

function seekToPct(id, pct) {
  if (tts.id !== id) return;
  const selectedLang = document.querySelector(`.audio-card[data-audio="${id}"] [data-audio-lang]`)?.value;
  const text = getArticlePlainText(id, selectedLang || document.documentElement.getAttribute('lang') || 'en');
  const cut = Math.floor(text.length * pct);
  const tail = text.slice(cut);
  if (!tail) { stopAudio(); tickAudioUI(); return; }

  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tail);
  const selectedLangForVoice = document.querySelector(`.audio-card[data-audio="${id}"] [data-audio-lang]`)?.value || document.documentElement.getAttribute('lang');
  const lang = selectedLangForVoice === 'bn' ? 'bn-BD' : 'en-US';
  u.lang = lang;
  u.rate = tts.rate || 1;
  const voices = speechSynthesis.getVoices();
  const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang.split('-')[0]));
  if (match) u.voice = match;

  u.onend = () => { stopAudio(); tickAudioUI(); };
  u.onerror = () => { stopAudio(); tickAudioUI(); };

  tts.utter = u;
  tts.startedAt = Date.now() - (tts.totalMs * pct);
  tts.paused = false;
  speechSynthesis.speak(u);
  startTicker();
  tickAudioUI();
}

function stopAudio() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  tts = { utter:null, id:null, playing:false, paused:false, startedAt:0, pausedElapsed:0, totalMs:0, rate:1 };
  stopTicker();
  document.querySelectorAll('.audio-card').forEach(card => card._sync && card._sync());
}


/* ============================================================
   ADMIN PREVIEW + LIBRARY LOCAL DRAFTS
   ============================================================ */
let adminReady = false;
function initAdminWorkspace() {
  if (adminReady) { populateAdminArticleSelect(); return; }
  adminReady = true;
  populateAdminArticleSelect();
  document.getElementById('adminArticleSelect')?.addEventListener('change', loadAdminArticle);
  document.querySelectorAll('.admin-tab').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab').forEach(x => x.classList.toggle('active', x === btn));
    document.getElementById('adminArticles').classList.toggle('hidden', btn.dataset.adminTab !== 'articles');
    document.getElementById('adminLibrary').classList.toggle('hidden', btn.dataset.adminTab !== 'library');
    document.getElementById('adminTopics').classList.toggle('hidden', btn.dataset.adminTab !== 'topics');
    if (btn.dataset.adminTab === 'topics') renderAdminTopicDrafts();
    if (btn.dataset.adminTab === 'library') renderAdminResourceDrafts();
  }));
  document.querySelectorAll('.editor-toolbar button').forEach(btn => btn.addEventListener('click', () => {
    const editor = btn.closest('.admin-content').querySelector('.visual-editor');
    editor?.focus();
    const cmd = btn.dataset.command;
    if (cmd === 'formatBlock') document.execCommand(cmd, false, btn.dataset.value);
    else document.execCommand(cmd, false, null);
  }));
  document.getElementById('adminSaveArticle')?.addEventListener('click', saveAdminArticleDraft);
  document.getElementById('adminNewArticle')?.addEventListener('click', createAdminArticleDraft);
  document.getElementById('adminSaveTopic')?.addEventListener('click', saveAdminTopicDraft);
  document.getElementById('adminSaveResource')?.addEventListener('click', saveAdminResourceDraft);
  loadAdminArticle();
}
function populateAdminArticleSelect() {
  const select = document.getElementById('adminArticleSelect');
  if (!select || select.options.length) return;
  select.innerHTML = ARTICLES.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('');
}
function createAdminArticleDraft() {
  const id = 'new-' + Date.now().toString(36);
  const option = document.createElement('option');
  option.value = id; option.textContent = 'New writing draft';
  const select = document.getElementById('adminArticleSelect');
  select.appendChild(option); select.value = id;
  document.getElementById('adminTitleEn').value = '';
  document.getElementById('adminTitleBn').value = '';
  document.getElementById('adminCategory').value = Object.keys(CAT_DESC)[0] || 'General';
  document.getElementById('adminDekEn').value = '';
  document.getElementById('adminBodyEn').innerHTML = '';
  document.getElementById('adminBodyBn').innerHTML = '';
  document.getElementById('adminDraftStatus').textContent = 'New draft. Add a title and content, then save.';
}
function loadAdminArticle() {
  const id = document.getElementById('adminArticleSelect')?.value;
  const article = ARTICLES.find(a => a.id === id);
  if (!article) return;
  document.getElementById('adminTitleEn').value = article.title || '';
  document.getElementById('adminTitleBn').value = article.titleBn || '';
  document.getElementById('adminCategory').value = article.cat || '';
  document.getElementById('adminDekEn').value = article.dek || '';
  document.getElementById('adminBodyEn').innerHTML = (article.body || []).filter(b => b.type === 'p').map(b => `<p>${b.en || ''}</p>`).join('');
  document.getElementById('adminBodyBn').innerHTML = (article.body || []).filter(b => b.type === 'p').map(b => `<p>${b.bn || ''}</p>`).join('');
  document.getElementById('adminDraftStatus').textContent = '';
}
function cleanEditorHTML(input) {
  const parsed = new DOMParser().parseFromString(`<div>${input}</div>`, 'text/html');
  const allowed = new Set(['P','BR','STRONG','B','EM','I','H3','H4','UL','OL','LI','BLOCKQUOTE','A']);
  const walk = node => {
    [...node.children].forEach(child => {
      if (!allowed.has(child.tagName)) child.replaceWith(document.createTextNode(child.textContent || ''));
      else {
        [...child.attributes].forEach(attr => {
          if (child.tagName !== 'A' || !['href','title'].includes(attr.name.toLowerCase())) child.removeAttribute(attr.name);
        });
        if (child.tagName === 'A') {
          const href = child.getAttribute('href') || '';
          if (!/^https?:\/\//i.test(href)) child.removeAttribute('href');
          child.setAttribute('rel','noopener noreferrer');
          child.setAttribute('target','_blank');
        }
        walk(child);
      }
    });
  };
  walk(parsed.body.firstElementChild);
  return parsed.body.firstElementChild.innerHTML;
}
function editorParagraphs(html) {
  const clean = cleanEditorHTML(html);
  const parsed = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  const nodes = [...root.children].filter(el => ['P','DIV'].includes(el.tagName));
  return nodes.map(el => el.innerHTML).filter(value => value.trim());
}
function mergeEditedParagraphs(originalBody, enHTML, bnHTML) {
  const en = editorParagraphs(enHTML);
  const bn = editorParagraphs(bnHTML);
  let pIndex = 0;
  const merged = originalBody.map(block => {
    if (block.type !== 'p') return block;
    const next = { ...block };
    if (en[pIndex] !== undefined) next.en = en[pIndex];
    if (bn[pIndex] !== undefined) next.bn = bn[pIndex];
    pIndex++;
    return next;
  });
  while (pIndex < Math.max(en.length, bn.length)) {
    merged.push({ type:'p', en:en[pIndex] || '', bn:bn[pIndex] || '' });
    pIndex++;
  }
  return merged;
}
function saveAdminArticleDraft() {
  const id = document.getElementById('adminArticleSelect').value;
  const article = ARTICLES.find(a => a.id === id);
  const isNew = !article;
  const override = {
    title: document.getElementById('adminTitleEn').value.trim(),
    titleBn: document.getElementById('adminTitleBn').value.trim(),
    cat: document.getElementById('adminCategory').value.trim() || article?.cat || 'General',
    dek: document.getElementById('adminDekEn').value.trim(),
    body: isNew ? [{ type:'p', en:cleanEditorHTML(document.getElementById('adminBodyEn').innerHTML), bn:cleanEditorHTML(document.getElementById('adminBodyBn').innerHTML) }] : mergeEditedParagraphs(article.body || [],
      document.getElementById('adminBodyEn').innerHTML,
      document.getElementById('adminBodyBn').innerHTML),
    author:'icedocs-editor', id,
    date:new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),
    read:'5 min read', dekBn:''
  };
  try {
    if (isNew) {
      if (!override.title) { document.getElementById('adminTitleEn').focus(); return; }
      const fresh = JSON.parse(localStorage.getItem('icedocs-new-articles') || '[]');
      const index = fresh.findIndex(x => x.id === id);
      if (index >= 0) fresh[index] = override; else fresh.unshift(override);
      localStorage.setItem('icedocs-new-articles', JSON.stringify(fresh));
      ARTICLES.push(override);
      document.getElementById('adminArticleSelect').options[document.getElementById('adminArticleSelect').selectedIndex].textContent = override.title;
    } else {
      const all = JSON.parse(localStorage.getItem('icedocs-article-overrides') || '{}');
      all[id] = override;
      localStorage.setItem('icedocs-article-overrides', JSON.stringify(all));
    }
    document.getElementById('adminDraftStatus').textContent = 'Draft saved in this browser. It is not published.';
    toast('Local draft saved');
  } catch (e) {
    document.getElementById('adminDraftStatus').textContent = 'Could not save. Browser storage may be full or disabled.';
  }
}
function saveAdminTopicDraft() {
  const name = document.getElementById('topicName').value.trim();
  const description = document.getElementById('topicDescription').value.trim();
  if (!name) { document.getElementById('topicName').focus(); return; }
  try {
    const topics = JSON.parse(localStorage.getItem('icedocs-topic-overrides') || '{}');
    topics[name] = description || 'Explore writings and resources on this topic.';
    localStorage.setItem('icedocs-topic-overrides', JSON.stringify(topics));
    CAT_DESC[name] = topics[name];
    document.getElementById('topicName').value = '';
    document.getElementById('topicDescription').value = '';
    renderAdminTopicDrafts();
    toast('Topic added in local preview');
  } catch(e) { toast('Could not save topic'); }
}
function renderAdminTopicDrafts() {
  const root = document.getElementById('adminTopicList');
  if (!root) return;
  root.innerHTML = Object.entries(CAT_DESC).map(([name,desc]) => `<div class="resource-draft-item"><strong>${esc(name)}</strong><div>${esc(desc)}</div></div>`).join('');
}
function getLibraryDrafts() {
  try { return JSON.parse(localStorage.getItem('icedocs-library-drafts') || '[]'); } catch(e) { return []; }
}
function saveAdminResourceDraft() {
  const title = document.getElementById('resourceTitle').value.trim();
  const url = document.getElementById('resourceUrl').value.trim();
  if (!title) { document.getElementById('resourceTitle').focus(); return; }
  if (url && !/^https?:\/\//i.test(url)) { document.getElementById('resourceUrl').focus(); return; }
  const items = getLibraryDrafts();
  items.unshift({ title, url, type:document.getElementById('resourceType').value, description:document.getElementById('resourceDescription').value.trim() });
  try {
    localStorage.setItem('icedocs-library-drafts', JSON.stringify(items));
    document.getElementById('resourceTitle').value = '';
    document.getElementById('resourceUrl').value = '';
    document.getElementById('resourceDescription').value = '';
    renderAdminResourceDrafts();
    toast('Resource draft saved');
  } catch(e) { toast('Could not save resource draft'); }
}
function renderAdminResourceDrafts() {
  const root = document.getElementById('resourceDraftList');
  if (!root) return;
  const items = getLibraryDrafts();
  root.innerHTML = items.length ? items.map(item => `<div class="resource-draft-item"><strong>${esc(item.title)}</strong> · ${esc(item.type)}<div>${esc(item.description || '')}</div>${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener">Open resource</a>` : ''}</div>`).join('') : '<p class="admin-help">No local resource drafts yet.</p>';
}
function renderLibraryDrafts() {
  const root = document.getElementById('libraryGrid');
  if (!root) return;
  const items = getLibraryDrafts();
  if (!items.length) return;
  const groups = ['Books','Research Papers','Reports','Resources'];
  root.innerHTML = groups.map((group,i) => {
    const groupItems = items.filter(x => x.type === group);
    return `<article class="library-card"><span>${String(i+1).padStart(2,'0')}</span><i class="fa-solid fa-book-open"></i><h2>${esc(group)}</h2><p>${groupItems.length ? groupItems.map(x => esc(x.title)).join(' · ') : 'No published items yet.'}</p><small>${groupItems.length} local draft(s) — not public</small></article>`;
  }).join('');
}

/* ============================================================
   MISC
   ============================================================ */
$('#nlForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#nlEmail').value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    $('#nlEmail').focus();
    $('#nlEmail').setAttribute('aria-invalid','true');
    return;
  }
  $('#nlEmail').removeAttribute('aria-invalid');
  toast('Newsletter signup is not connected yet.');
  e.target.reset();
});

(function () {
  const d = new Date();
  $('#topDate').textContent = d.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  const copyrightYear = document.getElementById('copyrightYear');
  if (copyrightYear) copyrightYear.textContent = String(d.getFullYear());
})();

/* ============================================================
   INIT
   ============================================================ */
function init() {
  // Restore theme
  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem('icedocs-theme') || 'light'; } catch(e){}
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Restore font size
  let savedFs = 'md';
  try { savedFs = localStorage.getItem('icedocs-fontsize') || 'md'; } catch(e){}
  document.documentElement.setAttribute('data-fontsize', savedFs);

  // Restore font style
  let savedFst = 'serif';
  try { savedFst = localStorage.getItem('icedocs-fontstyle') || 'serif'; } catch(e){}
  document.documentElement.setAttribute('data-fontstyle', savedFst);

  // Restore language
  let savedLang = 'en';
  try { savedLang = localStorage.getItem('icedocs-lang') || 'en'; } catch(e){}
  setLang(savedLang);

  // Initial render + route
  render();
  route();
  updateSavedUI();
  syncSettingsUI();

  if ('speechSynthesis' in window) speechSynthesis.getVoices();
}

loadArticles().then(init);

;

const mindProfiles = [
 {name:'Dr. Mira Sen',nameBn:'ড. মীরা সেন',field:'Psychology · Human behaviour',fieldBn:'মনোবিজ্ঞান · মানব আচরণ',education:'Fictional sample profile',bio:'Explores attention, emotion and relationships, translating behavioural research into humane everyday insight.',bioBn:'মনোযোগ, আবেগ ও সম্পর্ক নিয়ে গবেষণাকে মানবিক ও দৈনন্দিন জীবনের উপযোগী করে তুলে ধরেন।',social:['instagram','linkedin','envelope']},
 {name:'Arman Rahman',nameBn:'আরমান রহমান',field:'Philosophy · Ethics',fieldBn:'দর্শন · নৈতিকতা',education:'Fictional sample profile',bio:'Writes about meaning, responsibility and questions that resist easy answers.',bioBn:'জীবনের অর্থ, দায়িত্ব ও সহজ উত্তরে ধরা দেয় না—এমন প্রশ্ন নিয়ে লেখেন।',social:['linkedin','twitter','envelope']},
 {name:'Nadia Karim',nameBn:'নাদিয়া করিম',field:'Culture · Society',fieldBn:'সংস্কৃতি · সমাজ',education:'Fictional sample profile',bio:'Studies how communities, traditions and modern life influence one another.',bioBn:'সমাজ, ঐতিহ্য ও আধুনিক জীবন কীভাবে একে অপরকে প্রভাবিত করে, তা অনুসন্ধান করেন।',social:['instagram','linkedin','envelope']},
 {name:'Rafi Ahmed',nameBn:'রাফি আহমেদ',field:'Science · Neuroscience',fieldBn:'বিজ্ঞান · স্নায়ুবিজ্ঞান',education:'Fictional sample profile',bio:'Makes research on the brain, sleep and learning accessible to curious readers.',bioBn:'মস্তিষ্ক, ঘুম ও শেখা নিয়ে গবেষণাকে সহজ ভাষায় পাঠকের কাছে পৌঁছে দেন।',social:['linkedin','twitter','envelope']},
 {name:'Leena Das',nameBn:'লীনা দাস',field:'Art · Visual culture',fieldBn:'শিল্প · দৃশ্যসংস্কৃতি',education:'Fictional sample profile',bio:'Considers how images, colour and creative practice change the way we see.',bioBn:'ছবি, রং ও সৃজনশীল চর্চা কীভাবে আমাদের দেখার দৃষ্টিভঙ্গি বদলায়, তা ভাবেন।',social:['instagram','linkedin','envelope']},
 {name:'Samir Chowdhury',nameBn:'সামির চৌধুরী',field:'Personal writing · Work',fieldBn:'ব্যক্তিগত লেখা · কাজ',education:'Fictional sample profile',bio:'Writes reflective pieces about craft, ambition, habit and everyday life.',bioBn:'দক্ষতা, উচ্চাকাঙ্ক্ষা, অভ্যাস ও দৈনন্দিন জীবন নিয়ে মননশীল লেখা লেখেন।',social:['linkedin','facebook','envelope']}
];
function openMind(index){
 const m=mindProfiles[index]; if(!m)return;
 const bn=document.documentElement.lang==='bn';
 const name=bn?m.nameBn:m.name;
 const field=bn?m.fieldBn:m.field;
 const bio=bn?m.bioBn:m.bio;
 const img=document.querySelector(`[data-mind="${index}"] img`)?.src||'';
 const topicMap=[['Psychology'],['Philosophy'],['Marriage'],['Neuroscience'],['Painting'],['Self-Growth']];
 const writings=ARTICLES.filter(a=>topicMap[index].includes(a.cat)).slice(0,5);
 document.getElementById('mindModalContent').innerHTML=`<div class="mind-modal-profile"><img src="${img}" alt="${name}"><div><span class="eyebrow">${bn?'নমুনা লেখক-প্রোফাইল':'ILLUSTRATIVE CONTRIBUTOR PROFILE'}</span><h2 id="mindModalName">${name}</h2><p class="mind-field">${field}</p><p>${bio}</p><p class="mind-education"><b>${bn?'প্রোফাইল নোট':'Profile note'}</b><br>${bn?'এটি একটি কাল্পনিক নমুনা প্রোফাইল; বাস্তব লেখক বা কর্মীর পরিচয় নয়।':'This is a fictional sample profile, not a real writer or staff biography.'}</p><div class="mind-social">${m.social.map(x=>`<a href="${x==='envelope'?'mailto:?subject=IceDocs%20Contributor%20Enquiry':'#'}" aria-label="${x}" ${x!=='envelope'?'onclick="event.preventDefault();"':''}>${x==='envelope'?'<i class="fa-solid fa-envelope"></i>':`<i class="fa-brands fa-${x}"></i>`}</a>`).join('')}</div></div></div><div class="mind-writings"><h3>${bn?name+'-এর লেখা': 'Writings by '+m.name.split(' ')[0]}</h3>${writings.length?writings.map(a=>`<a href="${a.url||'#/article/'+a.id}" onclick="showArticle(event,'${a.id}');closeMind()"><span>${bn?a.titleBn:a.title}</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>`).join(''):`<p>${bn?'এই লেখকের লেখা যুক্ত হলে এখানে দেখা যাবে।':'Contributor writing samples will appear here when their work is added to IceDocs.'}</p>`}</div>`;
 const modal=document.getElementById('mindModal');
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');
}

const INFO_PAGES = {
  'editorial-policy': {
    eyebrow: 'STANDARDS & INTEGRITY',
    title: 'Editorial Policy',
    body: '<p>Every essay on IceDocs is written and edited independently with an emphasis on clarity, depth, and intellectual honesty. Claims grounded in psychology, neuroscience, or philosophy include references for further verification.</p>'
  },
  'review-process': {
    eyebrow: 'HOW WE EDIT',
    title: 'Review Process',
    body: '<p>Pieces move through drafting, structural editing, source verification, and bilingual translation review before publication so both English and Bengali readers experience the same precision.</p>'
  },
  'ethics': {
    eyebrow: 'TRANSPARENCY',
    title: 'Ethics & Corrections',
    body: '<p>When factual errors or outdated citations are identified, corrections are noted openly on the essay. IceDocs accepts no paid placements or sponsored articles.</p>'
  },
  'guidelines': {
    eyebrow: 'SUBMISSIONS',
    title: 'Writer Guidelines',
    body: '<p>We value thoughtful, unhurried long-form essays (1,200–3,000 words) exploring human behaviour, philosophy, art, and everyday reflection. Submissions open when contributor cohorts are announced.</p>'
  },
  'press': {
    eyebrow: 'MEDIA & CITATIONS',
    title: 'Press Kit',
    body: '<p>All essays are published under Creative Commons Attribution 4.0 (CC BY 4.0). You are welcome to quote or republish excerpts with clear attribution and a link back to IceDocs.</p>'
  },
  'contact': {
    eyebrow: 'GET IN TOUCH',
    title: 'Contact IceDocs',
    body: '<p>For reader letters, corrections, or editorial inquiries, use the newsletter form on the homepage or connect via our official channels once domain launch is finalized.</p>'
  },
  'privacy': {
    eyebrow: 'READER PRIVACY',
    title: 'Privacy & Local Storage',
    body: '<p>IceDocs does not use third-party ad trackers. Your saved bookmarks, reading notes, theme preferences, and language settings are stored locally on your device.</p>'
  }
};
function openInfoModal(e, key) {
  if (e) e.preventDefault();
  const data = INFO_PAGES[key];
  if (!data) return;
  document.getElementById('infoModalEyebrow').textContent = data.eyebrow;
  document.getElementById('infoModalTitle').textContent = data.title;
  document.getElementById('infoModalBody').innerHTML = data.body;
  const m = document.getElementById('infoModal');
  m.classList.add('open');
  m.setAttribute('aria-hidden', 'false');
}
function closeInfoModal() {
  const m = document.getElementById('infoModal');
  if (!m) return;
  m.classList.remove('open');
  m.setAttribute('aria-hidden', 'true');
}

function closeMind(){const m=document.getElementById('mindModal');if(!m)return;m.classList.remove('open');m.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mind]');if(b){openMind(Number(b.dataset.mind));return;}if(e.target.closest('[data-mind-close]'))closeMind();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMind();});
function loadNotes(){const notes=JSON.parse(localStorage.getItem('icedocs-reading-notes')||'[]');const host=document.getElementById('savedNotes');if(!host)return;document.getElementById('notesCount').textContent=`${notes.length} ${notes.length===1?'note':'notes'}`;host.innerHTML=notes.map((n,i)=>`<article class="saved-note"><div><h3>${escapeNote(n.title||'Untitled note')}</h3><p>${escapeNote(n.body)}</p><small>${new Date(n.date).toLocaleDateString()}</small></div><button type="button" onclick="deleteNote(${i})" aria-label="Delete note"><i class="fa-regular fa-trash-can"></i></button></article>`).join('')||'<p class="notes-empty">Your saved reading notes will appear here.</p>';}
function escapeNote(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function deleteNote(i){const a=JSON.parse(localStorage.getItem('icedocs-reading-notes')||'[]');a.splice(i,1);localStorage.setItem('icedocs-reading-notes',JSON.stringify(a));loadNotes();}
document.addEventListener('submit',e=>{if(e.target.id!=='noteForm')return;e.preventDefault();const title=document.getElementById('noteTitle').value.trim();const body=document.getElementById('noteBody').value.trim();if(!body)return;const notes=JSON.parse(localStorage.getItem('icedocs-reading-notes')||'[]');notes.unshift({title,body,date:new Date().toISOString()});localStorage.setItem('icedocs-reading-notes',JSON.stringify(notes));e.target.reset();loadNotes();});
document.addEventListener('click',e=>{if(e.target.closest('[data-nav="library"]')||e.target.closest('a[href="#/library"]'))setTimeout(loadNotes,0);});document.addEventListener('DOMContentLoaded',loadNotes);setTimeout(loadNotes,300);

;

(function(){
 const $id=id=>document.getElementById(id);
 const escText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function renderSavedArticles(){
   const host=$id('librarySavedArticles'); if(!host)return;
   const ids=typeof getSaved==='function'?getSaved():[];
   const saved=ids.map(id=>ARTICLES.find(a=>a.id===id)).filter(Boolean);
   const lang=document.documentElement.lang==='bn';
   const count=$id('savedArticlesCount'); if(count)count.textContent=lang?`${saved.length}টি লেখা`:`${saved.length} saved`;
   host.innerHTML=saved.length?saved.map(a=>`<a class="library-saved-article" href="#/article/${encodeURIComponent(a.id)}" onclick="showArticle(event,'${escText(a.id)}')"><img src="${escText(a.image||'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=240&q=75')}" alt=""><span><strong>${escText(lang?(a.titleBn||a.title):a.title)}</strong><small>${escText(lang?(a.catBn||a.cat):a.cat)} · ${escText(a.author||'IceDocs')}</small></span></a>`).join(''):`<div class="library-saved-empty">${lang?'এখনও কোনো প্রবন্ধ সংরক্ষণ করা হয়নি। প্রবন্ধের বুকমার্ক আইকনে চাপ দিলে সেটি এখানে পাওয়া যাবে।':'No saved articles yet. Use the bookmark control on any article to keep it here.'}</div>`;
 }
 window.renderSavedArticles=renderSavedArticles;
 const oldSetSaved=window.setSaved;
 if(typeof oldSetSaved==='function'){
   window.setSaved=function(arr){oldSetSaved(arr);renderSavedArticles();};
 }
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-nav="library"],a[href="#/library"]'))setTimeout(renderSavedArticles,60);
   if(e.target.closest('#savedBtn'))setTimeout(renderSavedArticles,80);
 });
 document.addEventListener('DOMContentLoaded',()=>setTimeout(renderSavedArticles,100));
 setTimeout(renderSavedArticles,500);

 // Contributor contact action uses a blank recipient rather than a fabricated address.
 const contactText={en:'Contact this writer',bn:'লেখকের সঙ্গে যোগাযোগ'};
 const oldOpenMind=window.openMind;
 if(typeof oldOpenMind==='function'){
   window.openMind=function(i){
     oldOpenMind(i);
     const box=$id('mindModalContent');
     if(!box)return;
     const lang=document.documentElement.lang==='bn';
     const social=box.querySelector('.mind-social');
     if(social&&!social.querySelector('.contact-author')){
       const m=(window.mindProfiles||[])[i];
       const link=document.createElement('a');
       link.className='contact-author';
       link.href='mailto:?subject='+encodeURIComponent('IceDocs — '+(m?.name||'Writer'));
       link.innerHTML='<i class="fa-regular fa-envelope"></i>'+contactText[lang?'bn':'en'];
       link.setAttribute('aria-label',contactText[lang?'bn':'en']);
       social.appendChild(link);
     }
   };
 }
 // Improve all six modal links: remove inert social destinations and leave a practical contact action.
 document.addEventListener('click',e=>{
   const btn=e.target.closest('.mind-open');
   if(btn)setTimeout(()=>{
     const links=$id('mindModalContent')?.querySelectorAll('.mind-social a')||[];
     links.forEach(a=>{if(a.getAttribute('href')==='#'){a.removeAttribute('href');a.setAttribute('aria-disabled','true');}});
   },50);
 });

 // Localised UI strings for controls and fixed interface labels not already wrapped in bilingual spans.
 const uiTranslations={
  'Home':'হোম','Writings':'লেখাসমূহ','Library':'লাইব্রেরি','About':'পরিচিতি','Search writings…':'লেখা খুঁজুন…',
  'Settings':'সেটিংস','Colour theme':'রঙের ধরন','Font size':'লেখার আকার','Font style':'ফন্টের ধরন','Language':'ভাষা',
  'Light':'হালকা','Dark':'ডার্ক','Sepia':'সেপিয়া','Small':'ছোট','Medium':'মাঝারি','Large':'বড়','Serif':'সেরিফ','Sans':'স্যান্স',
  'Your preferences are saved on this device.':'আপনার পছন্দ এই ডিভাইসে সংরক্ষিত থাকে।',
  'THE JOURNAL':'জার্নাল','A wider conversation':'বিস্তৃত ভাবনার পরিসর','More Minds':'আরও লেখক',
  'Reading Notes':'পাঠ-নোট','Save note':'নোট সংরক্ষণ','Note title':'নোটের শিরোনাম',
  'Write a note, reflection or reading reminder…':'এখানে নোট, ভাবনা বা পড়ার কথা লিখুন…',
  'Your saved articles':'সংরক্ষিত প্রবন্ধ','Books':'বই','Research Papers':'গবেষণাপত্র','Reports':'প্রতিবেদন','Resources':'অন্যান্য উপকরণ'
 };
 function translateStatic(){
   const bn=document.documentElement.lang==='bn';
   document.querySelectorAll('[data-i18n-en]').forEach(el=>{el.textContent=bn?el.dataset.i18nBn:el.dataset.i18nEn;});
   if(!bn)return;
   document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{
     const v=el.getAttribute('placeholder');
     const map={'Search writings…':'লেখা খুঁজুন…','you@example.com':'আপনার ইমেইল','Note title':'নোটের শিরোনাম','Write a note, reflection or reading reminder…':'এখানে নোট, ভাবনা বা পড়ার কথা লিখুন…'};
     if(map[v])el.setAttribute('placeholder',map[v]);
   });
   document.querySelectorAll('.settings-group h3,.settings-head h2,.settings-foot,.desktop-sidebar a span,.mobile-bottom-nav a span').forEach(el=>{
     const v=el.textContent.trim();if(uiTranslations[v])el.textContent=uiTranslations[v];
   });
 }
 const originalSetLang=window.setLang;
 if(typeof originalSetLang==='function'){
   window.setLang=function(lang){originalSetLang(lang);setTimeout(()=>{translateStatic();renderSavedArticles();},0);};
 }
 document.addEventListener('DOMContentLoaded',translateStatic);
 setTimeout(translateStatic,350);

 // Ensure the initial theme is applied before any late-loaded style can override it.
 const theme=(()=>{try{return localStorage.getItem('icedocs-theme')||'light'}catch(e){return 'light'}})();
 document.documentElement.setAttribute('data-theme',theme);
})();

;

(function(){
  const root=document.documentElement;

  // A true body-level modal portal prevents the About page's animation/transform
  // from turning position:fixed into a scrolling, locally-positioned element.
  const modal=document.getElementById('mindModal');
  let previousScroll=0;
  if(modal){
    document.body.appendChild(modal);
    const originalOpen=window.openMind;
    window.openMind=function(index){
      previousScroll=window.scrollY||window.pageYOffset||0;
      if(typeof originalOpen==='function')originalOpen(index);
      if(modal.parentElement!==document.body)document.body.appendChild(modal);
      document.body.classList.add('modal-open');
      modal.setAttribute('aria-hidden','false');
      modal.classList.add('open');
      const panel=modal.querySelector('.mind-modal-panel');
      if(panel)panel.scrollTop=0;
    };
    const originalClose=window.closeMind;
    window.closeMind=function(){
      if(typeof originalClose==='function')originalClose();
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden','true');
      document.body.classList.remove('modal-open');
      window.scrollTo(0,previousScroll);
    };
    modal.addEventListener('click',e=>{if(e.target.closest('[data-mind-close]'))window.closeMind()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))window.closeMind()});
  }

  // Founder contact links are intentionally generic platform entry points until
  // the site owner supplies official email and social profile URLs.
  // Expose simple settings for replacing them without editing the layout.
  window.ICEDOCS_FOUNDER_CONTACTS=window.ICEDOCS_FOUNDER_CONTACTS||{
    email:'',linkedin:'https://www.linkedin.com/',instagram:'https://www.instagram.com/',facebook:'https://www.facebook.com/'
  };
  const founderLinks=document.querySelectorAll('.founder-contact-links a');
  founderLinks.forEach(a=>{
    const label=(a.textContent||'').trim().toLowerCase();
    if(label.includes('email'))a.href='mailto:'+window.ICEDOCS_FOUNDER_CONTACTS.email;
    else if(label.includes('linkedin'))a.href=window.ICEDOCS_FOUNDER_CONTACTS.linkedin;
    else if(label.includes('instagram'))a.href=window.ICEDOCS_FOUNDER_CONTACTS.instagram;
    else if(label.includes('facebook'))a.href=window.ICEDOCS_FOUNDER_CONTACTS.facebook;
  });

  // Language mode: remove mixed-language leftovers from common interface controls.
  // Editorial section eyebrows/kickers remain English by design.
  const translations={
    'Home':'হোম','Writings':'লেখাসমূহ','Library':'লাইব্রেরি','About':'পরিচিতি','Topics':'বিষয়সমূহ',
    'Search':'খুঁজুন','Search writings…':'লেখা খুঁজুন…','Search writings':'লেখা খুঁজুন',
    'All writings':'সব লেখা','No writings found':'কোনো লেখা পাওয়া যায়নি','Try a different keyword or topic.':'অন্য শব্দ বা বিষয় দিয়ে খুঁজুন।',
    'Read more':'আরও পড়ুন','Read essay':'প্রবন্ধ পড়ুন','min read':'মিনিটের পাঠ','saved':'সংরক্ষিত',
    'Settings':'সেটিংস','Colour theme':'রঙের ধরন','Color theme':'রঙের ধরন','Font size':'লেখার আকার','Font style':'ফন্টের ধরন','Language':'ভাষা',
    'Light':'হালকা','Dark':'ডার্ক','Sepia':'সেপিয়া','Small':'ছোট','Medium':'মাঝারি','Large':'বড়','Serif':'সেরিফ','Sans':'স্যান্স',
    'Your preferences are saved on this device.':'আপনার পছন্দ এই ডিভাইসে সংরক্ষিত থাকে।',
    'Books':'বই','Research Papers':'গবেষণাপত্র','Reports':'প্রতিবেদন','Resources':'উপকরণ','Reading Notes':'পাঠ-নোট',
    'Save note':'নোট সংরক্ষণ','Note title':'নোটের শিরোনাম','Your saved articles':'আপনার সংরক্ষিত লেখা',
    'Contact the editor':'সম্পাদকের সঙ্গে যোগাযোগ','Contact this writer':'লেখকের সঙ্গে যোগাযোগ',
    'Email':'ইমেইল','Close':'বন্ধ করুন','Education':'শিক্ষা','Writings by':'লেখা',
    'Play':'চালান','Pause':'থামান','Listen':'শুনুন','Audio':'অডিও','Playback speed':'শোনার গতি',
    'Previous':'আগেরটি','Next':'পরেরটি','Copy link':'লিংক কপি','Share':'শেয়ার','Bookmark':'সংরক্ষণ',
    'Save':'সংরক্ষণ','Saved':'সংরক্ষিত','Remove':'সরান','No saved articles yet.':'এখনও কোনো লেখা সংরক্ষণ করা হয়নি।'
  };
  const keepEnglish=el=>el.closest('.eyebrow,.section-kicker,.about-eyebrow,.kicker,.side-label,.topbar,.brand-tag,.admin-kicker');
  function localizeDom(){
    const bn=root.lang==='bn';
    document.querySelectorAll('[data-i18n-en]').forEach(el=>{
      el.textContent=bn?(el.dataset.i18nBn||el.dataset.i18nEn):el.dataset.i18nEn;
    });
    if(!bn)return;
    document.querySelectorAll('button,a,label,h1,h2,h3,h4,p,small,span,option').forEach(el=>{
      if(keepEnglish(el)||el.children.length||el.closest('.art-body,.mind-modal-profile,.mind-writings'))return;
      const text=(el.textContent||'').trim();
      if(translations[text])el.textContent=translations[text];
    });
    document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{
      const v=el.getAttribute('placeholder');
      const map={'Search writings…':'লেখা খুঁজুন…','Search writings':'লেখা খুঁজুন','Note title':'নোটের শিরোনাম','Write a note, reflection or reading reminder…':'এখানে নোট বা ভাবনা লিখুন…','you@example.com':'আপনার ইমেইল'};
      if(map[v])el.setAttribute('placeholder',map[v]);
    });
    document.querySelectorAll('.audio-card').forEach(card=>{
      card.querySelectorAll('[aria-label]').forEach(el=>{
        const a=el.getAttribute('aria-label');
        if(translations[a])el.setAttribute('aria-label',translations[a]);
      });
    });
  }
  const priorSetLang=window.setLang;
  if(typeof priorSetLang==='function'){
    window.setLang=function(lang){priorSetLang(lang);requestAnimationFrame(localizeDom);setTimeout(localizeDom,80);};
  }
  document.addEventListener('DOMContentLoaded',localizeDom);
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-lang-opt]'))setTimeout(localizeDom,100);
  });
  const observer=new MutationObserver(()=>{if(root.lang==='bn')localizeDom()});
  observer.observe(document.body,{subtree:true,childList:true});
  setTimeout(localizeDom,300);
})();

;

(function(){
 const topicBn={
  'Self-Growth':'আত্ম-উন্নয়ন','Marriage':'বিবাহ ও সম্পর্ক','Painting':'চিত্রকলা',
  'Psychology':'মনোবিজ্ঞান','Neuroscience':'স্নায়ুবিজ্ঞান','Philosophy':'দর্শন'
 };
 const descBn={
  'Self-Growth':'মনোযোগ, অভ্যাস, নীরবতা ও আত্ম-অনুসন্ধান।',
  'Marriage':'সম্পর্ক, বোঝাপড়া ও একসঙ্গে বেড়ে ওঠা।',
  'Painting':'রং, বিমূর্ততা ও নান্দনিক অনুভূতি।',
  'Psychology':'মন, আবেগ, আচরণ ও মানুষের সিদ্ধান্ত।',
  'Neuroscience':'মস্তিষ্ক, ঘুম, শেখা ও স্নায়বিক সংযোগ।',
  'Philosophy':'জীবন, নৈতিকতা ও অর্থের মৌলিক প্রশ্ন।'
 };
 const oldDisplay=window.displayTopic;
 window.displayTopic=function(cat){
   if(document.documentElement.lang==='bn')return topicBn[cat]|| (oldDisplay?oldDisplay(cat):cat);
   return oldDisplay?oldDisplay(cat):cat;
 };
 const langObserver=new MutationObserver(()=>{
   if(document.documentElement.lang==='bn'){
     document.querySelectorAll('.topic-chip').forEach(el=>{
       const raw=el.dataset.topic||el.getAttribute('data-category');
       if(raw&&topicBn[raw]){
         const count=el.querySelector('span');
         el.firstChild.textContent=topicBn[raw]+' ';
         if(count)count.textContent=count.textContent;
       }
     });
   }
 });
 langObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const prev=window.setLang;
 if(typeof prev==='function'){
   window.setLang=function(lang){
     prev(lang);
     if(typeof window.renderWritingTopics==='function')window.renderWritingTopics();
     if(typeof window.renderSavedArticles==='function')window.renderSavedArticles();
     setTimeout(()=>{
       document.querySelectorAll('.section-kicker,.about-eyebrow,.eyebrow,.kicker').forEach(el=>{el.dataset.keepEnglish='true';});
       document.querySelectorAll('[data-lang-opt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.langOpt===lang)));
     },50);
   };
 }
})();

;

(function(){
  const installButton=document.getElementById('icedocsInstallApp');
  if(!installButton) return;
  let installPrompt=null;
  const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true;
  if(isStandalone()) installButton.hidden=true;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault(); installPrompt=event; installButton.hidden=false;
  });
  window.addEventListener('appinstalled',()=>{installButton.hidden=true;installPrompt=null;});
  installButton.addEventListener('click',async()=>{
    if(installPrompt){
      installPrompt.prompt();
      try{await installPrompt.userChoice;}catch(e){}
      installPrompt=null;
      return;
    }
    const ua=navigator.userAgent||'';
    const ios=/iphone|ipad|ipod/i.test(ua);
    if(ios){
      alert('IceDocs ইনস্টল করতে Safari-তে Share বোতাম চাপুন, তারপর “Add to Home Screen” নির্বাচন করুন।');
    }else{
      alert('ব্রাউজারের address bar-এর পাশে Install আইকন বা মেনু (⋮) থেকে “Install IceDocs” / “Install app” নির্বাচন করুন।');
    }
  });
  if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('IceDocs offline setup:',err)));
  }
})();
