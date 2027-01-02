(function () {
  'use strict';

  const STORAGE_KEY = 'work_portfolio_builder_state_v2';

  function createSampleState() {
    return {
      preset: 'editorial',
      profile: {
        name: 'Ananya Deshmukh',
        role: 'Frontend Engineer & Product Designer',
        location: 'Pune, India',
        availability: 'Open to Summer 2027 internships',
        bio: 'Final-year CS student turning messy data and student workflows into fast, accessible web products.',
        email: 'ananya.deshmukh@college.edu',
        github: 'https://github.com/ananya-builds',
        behance: 'https://behance.net/ananya-ux',
        linkedin: 'https://linkedin.com/in/ananya-deshmukh'
      },
      projects: [
        {
          id: 'sample-gh-1',
          source: 'github',
          title: 'Campus Bus Live',
          role: 'Creator & Full-Stack',
          year: '2026',
          summary: 'Real-time shuttle ETA tracker using GPS pings and WebSockets; cut morning wait-time uncertainty for 1,400 daily students.',
          stack: ['TypeScript', 'Node.js', 'Leaflet'],
          liveUrl: 'https://campus-bus.example.com',
          repoUrl: 'https://github.com/ananya-builds/campus-bus-live',
          stars: 64,
          coverUrl: 'assets/media/sample-transit-architecture.jpg',
          reportName: '',
          visible: true
        },
        {
          id: 'sample-be-1',
          source: 'behance',
          title: 'Metro Pass Checkout Redesign',
          role: 'Product Designer',
          year: '2026',
          summary: 'Streamlined mobile transit renewal from 5 screens to 2, raising task completion from 68% to 96% in 18 student tests.',
          stack: ['Figma', 'Prototyping', 'Usability Testing'],
          liveUrl: 'https://behance.net/gallery/metro-pass-redesign',
          repoUrl: '',
          stars: 0,
          coverUrl: 'assets/media/sample-metro-minimal.jpg',
          reportName: '',
          visible: true
        },
        {
          id: 'sample-gh-2',
          source: 'github',
          title: 'Markdown Resume Linter',
          role: 'Open-Source Author',
          year: '2025',
          summary: 'CLI tool checking ATS readability, weak verbs, and page overflow directly inside GitHub Actions pull requests.',
          stack: ['JavaScript', 'GitHub Actions', 'AST'],
          liveUrl: '',
          repoUrl: 'https://github.com/ananya-builds/md-resume-lint',
          stars: 39,
          coverUrl: 'assets/media/sample-cli-desk.jpg',
          reportName: '',
          visible: true
        },
        {
          id: 'sample-col-1',
          source: 'college',
          title: 'Lab Energy Monitor (Capstone)',
          role: 'Lead Backend Engineer',
          year: '2026',
          summary: 'Built power telemetry across 4 computer labs that flagged overnight AC loads and lowered monthly consumption by 14%.',
          stack: ['Python', 'FastAPI', 'PostgreSQL'],
          liveUrl: '',
          repoUrl: '',
          stars: 0,
          coverUrl: 'assets/media/sample-energy-lab.jpg',
          reportName: 'capstone-energy-report.pdf',
          visible: true
        }
      ]
    };
  }

  function createBlankState() {
    return {
      preset: 'editorial',
      profile: {
        name: '',
        role: '',
        location: '',
        availability: '',
        bio: '',
        email: '',
        github: '',
        behance: '',
        linkedin: ''
      },
      projects: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to sample
    }
    return createSampleState();
  }

  let state = loadState();
  let lastGithubProfile = null;
  let lastGithubRepos = [];
  let collegeDraftFiles = { coverUrl: '', reportName: '' };
  let toastTimer = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded (e.g. large cover image); ignore silently
    }
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(val) {
    const raw = String(val || '').trim();
    if (!raw) return '';
    if (
      /^https?:\/\//i.test(raw) ||
      /^data:image\/(png|jpeg|webp);base64,/i.test(raw) ||
      /^assets\/media\/[a-z0-9._-]+\.(png|jpe?g|webp)$/i.test(raw)
    ) return raw;
    return '';
  }

  function safeHref(val) {
    const raw = String(val || '').trim();
    if (/^https?:\/\//i.test(raw) || /^mailto:/i.test(raw)) return raw;
    return '';
  }

  function wordCount(text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean).length;
  }

  function showToast(msg) {
    const el = document.getElementById('studio-toast');
    el.textContent = msg;
    el.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.hidden = true;
    }, 3000);
  }

  function setConnectorMsg(id, kind, text) {
    const el = document.getElementById(id);
    if (!text) {
      el.hidden = true;
      return;
    }
    el.className = `connector-msg${kind ? ` is-${kind}` : ''}`;
    el.textContent = text;
    el.hidden = false;
  }

  function syncIdentityInputs() {
    const p = state.profile;
    document.getElementById('id-name').value = p.name || '';
    document.getElementById('id-role').value = p.role || '';
    document.getElementById('id-location').value = p.location || '';
    document.getElementById('id-availability').value = p.availability || '';
    document.getElementById('id-bio').value = p.bio || '';
    document.getElementById('id-email').value = p.email || '';
    document.getElementById('id-github').value = p.github || '';
    document.getElementById('id-behance').value = p.behance || '';
    document.getElementById('id-linkedin').value = p.linkedin || '';
    updateBioWordCount();
  }

  function updateBioWordCount() {
    const count = wordCount(state.profile.bio);
    const el = document.getElementById('bio-word-count');
    el.textContent = `${count} / 24 words`;
    el.classList.toggle('is-over', count > 24);
  }

  function bindIdentityInputs() {
    const map = [
      ['id-name', 'name'],
      ['id-role', 'role'],
      ['id-location', 'location'],
      ['id-availability', 'availability'],
      ['id-bio', 'bio'],
      ['id-email', 'email'],
      ['id-github', 'github'],
      ['id-behance', 'behance'],
      ['id-linkedin', 'linkedin']
    ];
    map.forEach(([id, key]) => {
      document.getElementById(id).addEventListener('input', (e) => {
        state.profile[key] = e.target.value;
        if (key === 'bio') updateBioWordCount();
        saveState();
        renderPortfolio();
      });
    });
  }

  function sourceLabel(src) {
    if (src === 'github') return 'GitHub';
    if (src === 'behance') return 'Behance';
    return 'College';
  }

  function renderCuratedList() {
    const container = document.getElementById('curated-list');
    const visibleCount = state.projects.filter((p) => p.visible !== false).length;
    document.getElementById('project-count-meta').textContent = `${visibleCount} shown / ${state.projects.length} total`;

    if (!state.projects.length) {
      container.innerHTML = '<p style="font-size:0.84rem;color:var(--ink-muted);margin:4px 0;">No projects yet. Import from GitHub, Behance, or upload a college project above.</p>';
      return;
    }

    container.innerHTML = state.projects.map((proj, idx) => {
      const hiddenClass = proj.visible === false ? 'is-hidden' : '';
      const srcClass = `is-${proj.source || 'college'}`;
      return `
        <div class="curated-card ${hiddenClass}" data-proj-id="${esc(proj.id)}">
          <div class="curated-head">
            <span class="curated-badge ${srcClass}">${esc(sourceLabel(proj.source))}</span>
            <div class="curated-actions">
              <button type="button" class="icon-btn" data-act="up" ${idx === 0 ? 'disabled' : ''} title="Move up" aria-label="Move project up">↑</button>
              <button type="button" class="icon-btn" data-act="down" ${idx === state.projects.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move project down">↓</button>
              <button type="button" class="icon-btn" data-act="toggle" title="${proj.visible === false ? 'Show on portfolio' : 'Hide from portfolio'}">${proj.visible === false ? 'Show' : 'Hide'}</button>
              <button type="button" class="icon-btn is-danger" data-act="remove" title="Remove project">Remove</button>
            </div>
          </div>
          <div class="field-grid">
            <input type="text" data-edit="title" value="${esc(proj.title)}" placeholder="Project title" aria-label="Project title">
            <input type="text" data-edit="role" value="${esc(proj.role || '')}" placeholder="Role or context" aria-label="Role">
          </div>
          <textarea rows="2" data-edit="summary" placeholder="One-line recruiter impact summary" aria-label="Summary">${esc(proj.summary || '')}</textarea>
          <div class="field-grid">
            <input type="text" data-edit="stack" value="${esc((proj.stack || []).join(', '))}" placeholder="Stack (comma-separated)" aria-label="Stack">
            <input type="url" data-edit="liveUrl" value="${esc(proj.liveUrl || proj.repoUrl || '')}" placeholder="Primary URL" aria-label="Link URL">
          </div>
        </div>
      `;
    }).join('');
  }

  function evaluateReadability() {
    const visible = state.projects.filter((p) => p.visible !== false);
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(state.profile.email || '').trim());
    const goodCount = visible.length >= 2 && visible.length <= 6;
    const shortBio = wordCount(state.profile.bio) > 0 && wordCount(state.profile.bio) <= 24;
    const longDesc = visible.filter((p) => wordCount(p.summary) > 28);
    const missingLinks = visible.filter((p) => !safeHref(p.liveUrl) && !safeHref(p.repoUrl) && !p.reportName);

    const checks = [
      { pass: hasEmail, text: hasEmail ? 'Contact email present' : 'Add a contact email so recruiters can reply' },
      { pass: goodCount, text: goodCount ? `${visible.length} curated projects (ideal 2–6)` : `Keep 2–6 projects on one page (currently ${visible.length})` },
      { pass: shortBio, text: shortBio ? 'One-line bio is crisp (<= 24 words)' : 'Trim bio to 1–24 words' },
      { pass: longDesc.length === 0, text: longDesc.length === 0 ? 'Every summary is scannable (<= 28 words)' : `Trim ${longDesc.length} project summary(ies) over 28 words` },
      { pass: missingLinks.length === 0, text: missingLinks.length === 0 ? 'Every project has a link or PDF report' : `Add a link or report to ${missingLinks.length} project(s)` }
    ];

    const passed = checks.filter((c) => c.pass).length;
    document.getElementById('readability-score').textContent = `${passed} / ${checks.length} recruiter-ready`;
    document.getElementById('readability-dot').classList.toggle('is-warn', passed < checks.length);
    document.getElementById('readability-list').innerHTML = checks.map((c) => (
      `<li class="${c.pass ? 'is-pass' : 'is-fail'}"><span>${c.pass ? '[ok]' : '[!]'}</span><span>${esc(c.text)}</span></li>`
    )).join('');
  }

  function renderPortfolioSheetHtml(preset) {
    const p = state.profile;
    const visible = state.projects.filter((item) => item.visible !== false);

    const linkItems = [];
    if (p.email) linkItems.push(`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`);
    if (safeHref(p.github)) linkItems.push(`<a href="${esc(safeHref(p.github))}" target="_blank" rel="noopener noreferrer">GitHub</a>`);
    if (safeHref(p.behance)) linkItems.push(`<a href="${esc(safeHref(p.behance))}" target="_blank" rel="noopener noreferrer">Behance</a>`);
    if (safeHref(p.linkedin)) linkItems.push(`<a href="${esc(safeHref(p.linkedin))}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`);

    const projectsHtml = visible.length
      ? visible.map((proj) => {
        const metaParts = [sourceLabel(proj.source)];
        if (proj.role) metaParts.push(proj.role);
        if (proj.year) metaParts.push(proj.year);
        if (proj.stars > 0) metaParts.push(`${proj.stars} stars`);

        const tagsHtml = (proj.stack || []).slice(0, 5).map((t) => `<span class="pf-tag">${esc(t)}</span>`).join('');
        const links = [];
        if (safeHref(proj.liveUrl)) links.push(`<a href="${esc(safeHref(proj.liveUrl))}" target="_blank" rel="noopener noreferrer">${proj.source === 'behance' ? 'Case study' : 'Live'}</a>`);
        if (safeHref(proj.repoUrl) && proj.repoUrl !== proj.liveUrl) links.push(`<a href="${esc(safeHref(proj.repoUrl))}" target="_blank" rel="noopener noreferrer">Code</a>`);
        if (proj.reportName) links.push(`<span class="pf-report-note">PDF: ${esc(proj.reportName)}</span>`);

        const cover = safeUrl(proj.coverUrl);
        if (preset === 'visual') {
          const media = cover
            ? `<img class="pf-cover" src="${esc(cover)}" alt="${esc(proj.title)}">`
            : `<div class="pf-cover-placeholder">${esc(proj.title || 'Project')}</div>`;
          return `
            <article class="pf-project">
              ${media}
              <div class="pf-project-body">
                <div class="pf-project-head">
                  <h3 class="pf-project-title">${esc(proj.title || 'Untitled project')}</h3>
                  <span class="pf-project-meta">${esc(proj.year || sourceLabel(proj.source))}</span>
                </div>
                <p class="pf-project-summary">${esc(proj.summary || '')}</p>
                <div class="pf-project-foot">
                  <div class="pf-tags">${tagsHtml}</div>
                  <div class="pf-project-links">${links.join('')}</div>
                </div>
              </div>
            </article>
          `;
        }

        const coverMarkup = cover ? `<img class="pf-cover" src="${esc(cover)}" alt="${esc(proj.title)}">` : '';
        return `
          <article class="pf-project ${cover ? 'has-cover' : ''}">
            ${coverMarkup}
            <div>
              <div class="pf-project-head">
                <h3 class="pf-project-title">${esc(proj.title || 'Untitled project')}</h3>
                <span class="pf-project-meta">${esc(metaParts.join(' · '))}</span>
              </div>
              <p class="pf-project-summary">${esc(proj.summary || '')}</p>
              <div class="pf-project-foot">
                <div class="pf-tags">${tagsHtml}</div>
                <div class="pf-project-links">${links.join('')}</div>
              </div>
            </div>
          </article>
        `;
      }).join('')
      : '<div class="pf-empty">Add or unhide projects on the left to build your one-page portfolio.</div>';

    return `
      <header class="pf-header">
        <div>
          <h2 class="pf-name">${esc(p.name || 'Your Name')}</h2>
          ${p.role ? `<p class="pf-role">${esc(p.role)}</p>` : ''}
          ${p.bio ? `<p class="pf-bio">${esc(p.bio)}</p>` : ''}
        </div>
        <div class="pf-meta-col">
          ${p.availability ? `<span class="pf-availability">${esc(p.availability)}</span>` : ''}
          ${p.location ? `<span>${esc(p.location)}</span>` : ''}
          ${linkItems.length ? `<nav class="pf-links" aria-label="Candidate links">${linkItems.join('')}</nav>` : ''}
        </div>
      </header>

      <div class="pf-section-title">
        <span>SELECTED WORK</span>
        <span>${visible.length} ${visible.length === 1 ? 'PROJECT' : 'PROJECTS'}</span>
      </div>

      <div class="pf-projects">${projectsHtml}</div>

      <footer class="pf-footer">
        <span>${esc(p.name || 'Portfolio')}</span>
        <span>Updated ${new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
      </footer>
    `;
  }

  function renderPortfolio() {
    const sheet = document.getElementById('portfolio-sheet');
    sheet.setAttribute('data-preset', state.preset || 'editorial');
    sheet.innerHTML = renderPortfolioSheetHtml(state.preset || 'editorial');

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      const active = btn.getAttribute('data-preset') === (state.preset || 'editorial');
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    evaluateReadability();
  }

  function renderGithubResults() {
    const hideForks = document.getElementById('gh-hide-forks').checked;
    const container = document.getElementById('gh-results');
    const repos = lastGithubRepos.filter((r) => !hideForks || !r.fork);
    if (!repos.length) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = repos.map((repo) => {
      const already = state.projects.some((p) => p.repoUrl === repo.url && repo.url);
      const year = repo.updatedAt ? repo.updatedAt.slice(0, 4) : '';
      const meta = [repo.language || 'Code', `${repo.stars} stars`, year].filter(Boolean).join(' · ');
      return `
        <div class="import-item">
          <div class="import-item-info">
            <div class="import-item-title">${esc(repo.name)}</div>
            <p class="import-item-desc">${esc(repo.description || 'No description provided on GitHub.')}</p>
            <div class="import-item-meta">${esc(meta)}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-add-gh="${esc(repo.id)}" ${already ? 'disabled' : ''}>${already ? 'Added' : 'Add'}</button>
        </div>
      `;
    }).join('');
  }

  function renderBehanceResults(items) {
    const container = document.getElementById('be-results');
    if (!items || !items.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = items.map((item, idx) => `
      <div class="import-item">
        <div class="import-item-info">
          <div class="import-item-title">${esc(item.title)}</div>
          <p class="import-item-desc">${esc(item.description || 'Behance case study')}</p>
          <div class="import-item-meta">${esc(item.year || '')}</div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-add-be="${idx}">Add</button>
      </div>
    `).join('');

    container.querySelectorAll('[data-add-be]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = items[Number(btn.getAttribute('data-add-be'))];
        if (!item) return;
        state.projects.push({
          id: `${item.id}-${Date.now().toString(36)}`,
          source: 'behance',
          title: item.title,
          role: 'Designer',
          year: item.year || String(new Date().getFullYear()),
          summary: item.description || 'Visual case study published on Behance.',
          stack: ['Behance', 'Case Study'],
          liveUrl: item.url,
          repoUrl: '',
          stars: 0,
          coverUrl: item.coverUrl || '',
          reportName: '',
          visible: true
        });
        saveState();
        renderCuratedList();
        renderPortfolio();
        btn.disabled = true;
        btn.textContent = 'Added';
        showToast(`Added "${item.title}"`);
      });
    });
  }

  function exportStandaloneHtml() {
    const title = esc(`${state.profile.name || 'Portfolio'} — One-Page Portfolio`);
    const preset = state.preset || 'editorial';
    const sheetHtml = renderPortfolioSheetHtml(preset);
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap" rel="stylesheet">
<style>
:root{--canvas:#F6F4F0;--sheet:#FFFFFF;--muted-bg:#EBE7DF;--ink:#161616;--ink-soft:#4A4946;--ink-muted:#716F6A;--rule:#D9D4CA;--accent:#A63D24;--success:#236B4E;--font-serif:'Newsreader',Georgia,serif;--font-sans:'DM Sans',-apple-system,sans-serif;--font-mono:'JetBrains Mono',monospace;--radius-sm:6px;--radius-pill:999px}
*{box-sizing:border-box}body{margin:0;padding:32px 16px;background:var(--canvas);color:var(--ink);font-family:var(--font-sans);-webkit-font-smoothing:antialiased}
.portfolio-sheet{width:min(820px,100%);margin:0 auto;background:var(--sheet);border:1px solid var(--rule);border-radius:var(--radius-sm);padding:clamp(28px,4.5vw,52px);box-shadow:0 12px 36px rgba(22,22,20,.08)}
.pf-header{display:flex;flex-wrap:wrap;justify-content:space-between;gap:18px 24px;padding-bottom:22px;border-bottom:1.5px solid var(--ink)}
.pf-name{margin:0;font-family:var(--font-serif);font-size:clamp(1.9rem,3.2vw,2.5rem);font-weight:500;letter-spacing:-.025em;line-height:1.08}
.pf-role{margin:6px 0 0;font-size:1rem;font-weight:500;color:var(--accent)}
.pf-bio{margin:10px 0 0;font-size:.94rem;line-height:1.55;color:var(--ink-soft);max-width:58ch}
.pf-meta-col{display:flex;flex-direction:column;align-items:flex-end;gap:5px;font-size:.82rem;color:var(--ink-soft);text-align:right}
.pf-availability{font-family:var(--font-mono);font-size:.72rem;color:var(--success);background:rgba(35,107,78,.08);border:1px solid rgba(35,107,78,.25);padding:2px 9px;border-radius:999px}
.pf-links{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin-top:4px}.pf-links a{color:var(--ink);text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--rule);font-size:.8rem}
.pf-section-title{margin:24px 0 14px;font-family:var(--font-mono);font-size:.74rem;color:var(--ink-muted);display:flex;justify-content:space-between}
.portfolio-sheet[data-preset="editorial"] .pf-project{display:grid;gap:12px;padding-block:16px;border-bottom:1px solid var(--rule)}
.portfolio-sheet[data-preset="editorial"] .pf-project.has-cover{grid-template-columns:168px minmax(0,1fr);gap:18px;align-items:start}
.portfolio-sheet[data-preset="editorial"] .pf-project:last-child{border-bottom:0}
.portfolio-sheet[data-preset="technical"] .pf-name{font-family:var(--font-sans);font-weight:700;letter-spacing:-.03em;font-size:1.85rem}
.portfolio-sheet[data-preset="technical"] .pf-project{padding:12px 0;border-bottom:1px solid var(--rule)}
.portfolio-sheet[data-preset="technical"] .pf-cover{display:none}
.portfolio-sheet[data-preset="technical"] .pf-project-title{font-family:var(--font-sans);font-size:1rem;font-weight:600}
.portfolio-sheet[data-preset="visual"] .pf-projects{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.portfolio-sheet[data-preset="visual"] .pf-project{border:1px solid var(--rule);border-radius:6px;overflow:hidden;display:flex;flex-direction:column}
.portfolio-sheet[data-preset="visual"] .pf-cover-placeholder{aspect-ratio:16/10;background:var(--muted-bg);border-bottom:1px solid var(--rule);display:grid;place-items:center;font-family:var(--font-serif);font-size:1.25rem;color:var(--ink-muted);padding:12px;text-align:center}
.portfolio-sheet[data-preset="visual"] .pf-project-body{padding:14px;display:flex;flex-direction:column;flex:1}
.pf-cover{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:5px;border:1px solid var(--rule);display:block}
.pf-project-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px}
.pf-project-title{margin:0;font-family:var(--font-serif);font-size:1.22rem;font-weight:500;line-height:1.25}
.pf-project-meta{font-family:var(--font-mono);font-size:.73rem;color:var(--ink-muted)}
.pf-project-summary{margin:6px 0 8px;font-size:.9rem;line-height:1.5;color:var(--ink-soft)}
.pf-project-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;margin-top:auto}
.pf-tags{display:flex;flex-wrap:wrap;gap:5px}.pf-tag{font-family:var(--font-mono);font-size:.69rem;padding:2px 7px;border-radius:4px;background:var(--canvas);border:1px solid var(--rule);color:var(--ink-soft)}
.pf-project-links{display:flex;flex-wrap:wrap;gap:10px;font-size:.78rem;font-weight:500}.pf-project-links a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.pf-report-note{font-family:var(--font-mono);font-size:.7rem;color:var(--success)}
.pf-footer{margin-top:22px;padding-top:12px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:.7rem;color:var(--ink-muted)}
@media(max-width:640px){.portfolio-sheet[data-preset="editorial"] .pf-project.has-cover,.portfolio-sheet[data-preset="visual"] .pf-projects{grid-template-columns:1fr}.pf-meta-col,.pf-links{align-items:flex-start;justify-content:flex-start;text-align:left}}
@media print{body{background:#fff;padding:0}.portfolio-sheet{border:0;box-shadow:none;padding:0}.pf-project{break-inside:avoid}}
</style>
</head>
<body>
<article class="portfolio-sheet" data-preset="${esc(preset)}">
${sheetHtml}
</article>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (state.profile.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portfolio';
    a.href = url;
    a.download = `${slug}-portfolio.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(`Exported ${slug}-portfolio.html`);
  }

  function handleCollegeFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const names = [];

    files.forEach((file) => {
      names.push(file.name);
      if (/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            collegeDraftFiles.coverUrl = reader.result;
          }
        };
        reader.readAsDataURL(file);
      } else if (/\.(md|txt)$/i.test(file.name)) {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          const clean = text
            .split(/\r?\n/)
            .map((line) => line.replace(/^#+\s*/, '').replace(/[*_`]/g, '').trim())
            .filter((line) => line.length > 20);
          if (clean.length && !document.getElementById('col-summary').value.trim()) {
            const draft = clean[0].split(/\s+/).slice(0, 26).join(' ');
            document.getElementById('col-summary').value = draft;
          }
        };
        reader.readAsText(file);
      } else if (/\.pdf$/i.test(file.name)) {
        collegeDraftFiles.reportName = file.name;
      }
    });

    document.getElementById('college-file-summary').textContent = `Attached: ${names.join(', ')}`;
  }

  function bindEvents() {
    // Mobile edit/preview switch
    const mEdit = document.getElementById('mobile-edit-btn');
    const mPrev = document.getElementById('mobile-preview-btn');
    mEdit.addEventListener('click', () => {
      document.body.setAttribute('data-mobile-pane', 'edit');
      mEdit.classList.add('is-active');
      mEdit.setAttribute('aria-selected', 'true');
      mPrev.classList.remove('is-active');
      mPrev.setAttribute('aria-selected', 'false');
    });
    mPrev.addEventListener('click', () => {
      document.body.setAttribute('data-mobile-pane', 'preview');
      mPrev.classList.add('is-active');
      mPrev.setAttribute('aria-selected', 'true');
      mEdit.classList.remove('is-active');
      mEdit.setAttribute('aria-selected', 'false');
    });

    // Topbar actions
    document.getElementById('load-sample-btn').addEventListener('click', () => {
      state = createSampleState();
      saveState();
      syncIdentityInputs();
      renderCuratedList();
      renderPortfolio();
      showToast('Loaded sample portfolio');
    });

    document.getElementById('start-blank-btn').addEventListener('click', () => {
      state = createBlankState();
      saveState();
      syncIdentityInputs();
      renderCuratedList();
      renderPortfolio();
      showToast('Started blank portfolio');
    });

    const fsBtn = document.getElementById('toggle-fullscreen-btn');
    fsBtn.addEventListener('click', () => {
      const full = document.body.classList.toggle('is-fullscreen');
      fsBtn.textContent = full ? 'Back to editor' : 'Full-page preview';
    });

    document.getElementById('print-btn').addEventListener('click', () => window.print());
    document.getElementById('export-html-btn').addEventListener('click', exportStandaloneHtml);

    // Preset switchers
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.preset = btn.getAttribute('data-preset');
        saveState();
        renderPortfolio();
      });
    });

    // Readability panel toggle
    const rToggle = document.getElementById('readability-toggle');
    const rPanel = document.getElementById('readability-panel');
    rToggle.addEventListener('click', () => {
      const open = rPanel.hidden;
      rPanel.hidden = !open;
      rToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Source tabs
    document.querySelectorAll('.source-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.getAttribute('data-source-tab');
        document.querySelectorAll('.source-tab').forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('.source-pane').forEach((pane) => {
          pane.hidden = pane.getAttribute('data-source-pane') !== key;
        });
      });
    });

    // GitHub import
    document.getElementById('gh-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('gh-username').value.trim();
      const btn = document.getElementById('gh-fetch-btn');
      if (!username) return;
      btn.disabled = true;
      btn.textContent = 'Fetching...';
      setConnectorMsg('gh-msg', '', '');

      try {
        const res = await fetch(`/api/import-github?username=${encodeURIComponent(username)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          setConnectorMsg('gh-msg', 'error', data.error || 'Could not fetch GitHub repos.');
          lastGithubRepos = [];
          renderGithubResults();
          document.getElementById('gh-sync-profile-btn').hidden = true;
          return;
        }
        lastGithubProfile = data.profile;
        lastGithubRepos = data.repos || [];
        document.getElementById('gh-sync-profile-btn').hidden = false;
        setConnectorMsg('gh-msg', 'success', `Found ${lastGithubRepos.length} public repo(s) for @${data.profile.login}.`);
        renderGithubResults();
      } catch {
        setConnectorMsg('gh-msg', 'error', 'Network error while reaching GitHub.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Fetch repos';
      }
    });

    document.getElementById('gh-hide-forks').addEventListener('change', renderGithubResults);

    document.getElementById('gh-sync-profile-btn').addEventListener('click', () => {
      if (!lastGithubProfile) return;
      if (lastGithubProfile.name) state.profile.name = lastGithubProfile.name;
      if (lastGithubProfile.bio) state.profile.bio = lastGithubProfile.bio;
      if (lastGithubProfile.location) state.profile.location = lastGithubProfile.location;
      if (lastGithubProfile.url) state.profile.github = lastGithubProfile.url;
      saveState();
      syncIdentityInputs();
      renderPortfolio();
      showToast('Synced GitHub profile');
    });

    document.getElementById('gh-results').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-gh]');
      if (!btn) return;
      const repo = lastGithubRepos.find((r) => r.id === btn.getAttribute('data-add-gh'));
      if (!repo) return;
      const stack = [repo.language, ...(repo.topics || [])].filter(Boolean).slice(0, 4);
      state.projects.push({
        id: `${repo.id}-${Date.now().toString(36)}`,
        source: 'github',
        title: repo.name.replace(/[-_]+/g, ' '),
        role: 'Author',
        year: repo.updatedAt ? repo.updatedAt.slice(0, 4) : String(new Date().getFullYear()),
        summary: repo.description || 'Public repository built and maintained on GitHub.',
        stack,
        liveUrl: repo.homepage || '',
        repoUrl: repo.url,
        stars: repo.stars || 0,
        coverUrl: '',
        reportName: '',
        visible: true
      });
      saveState();
      renderCuratedList();
      renderGithubResults();
      renderPortfolio();
      showToast(`Added "${repo.name}"`);
    });

    // Behance import
    document.getElementById('be-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('be-input').value.trim();
      const btn = document.getElementById('be-fetch-btn');
      if (!input) return;
      btn.disabled = true;
      btn.textContent = 'Importing...';
      setConnectorMsg('be-msg', '', '');

      try {
        const res = await fetch(`/api/import-behance?input=${encodeURIComponent(input)}`);
        const data = await res.json().catch(() => ({}));
        if (!data.ok) {
          setConnectorMsg('be-msg', 'error', data.error || 'Could not import from Behance.');
          renderBehanceResults([]);
          return;
        }
        setConnectorMsg('be-msg', 'success', `Found ${data.items.length} Behance project(s).`);
        renderBehanceResults(data.items);
      } catch {
        setConnectorMsg('be-msg', 'error', 'Could not reach Behance right now. Add your case study manually below.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Import';
      }
    });

    document.getElementById('be-manual-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('be-m-title').value.trim();
      const summary = document.getElementById('be-m-summary').value.trim();
      if (!title || !summary) return;
      state.projects.push({
        id: `be-m-${Date.now().toString(36)}`,
        source: 'behance',
        title,
        role: document.getElementById('be-m-role').value.trim() || 'Designer',
        year: document.getElementById('be-m-year').value.trim() || String(new Date().getFullYear()),
        summary,
        stack: document.getElementById('be-m-tools').value.split(',').map((s) => s.trim()).filter(Boolean),
        liveUrl: document.getElementById('be-m-url').value.trim(),
        repoUrl: '',
        stars: 0,
        coverUrl: safeUrl(document.getElementById('be-m-cover').value.trim()),
        reportName: '',
        visible: true
      });
      e.target.reset();
      saveState();
      renderCuratedList();
      renderPortfolio();
      showToast(`Added "${title}"`);
    });

    // College project dropzone + form
    const dropzone = document.getElementById('college-dropzone');
    const fileInput = document.getElementById('college-file-input');
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    fileInput.addEventListener('change', (e) => handleCollegeFiles(e.target.files));
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleCollegeFiles(e.dataTransfer.files);
    });

    document.getElementById('college-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('col-title').value.trim();
      const summary = document.getElementById('col-summary').value.trim();
      if (!title || !summary) return;
      const course = document.getElementById('col-course').value.trim();
      const role = document.getElementById('col-role').value.trim();
      state.projects.push({
        id: `col-${Date.now().toString(36)}`,
        source: 'college',
        title: course ? `${title} (${course})` : title,
        role: role || 'Team Member',
        year: document.getElementById('col-year').value.trim() || String(new Date().getFullYear()),
        summary,
        stack: document.getElementById('col-stack').value.split(',').map((s) => s.trim()).filter(Boolean),
        liveUrl: document.getElementById('col-url').value.trim(),
        repoUrl: '',
        stars: 0,
        coverUrl: collegeDraftFiles.coverUrl,
        reportName: collegeDraftFiles.reportName,
        visible: true
      });
      collegeDraftFiles = { coverUrl: '', reportName: '' };
      document.getElementById('college-file-summary').textContent = 'No files attached yet';
      e.target.reset();
      saveState();
      renderCuratedList();
      renderPortfolio();
      showToast(`Added "${title}"`);
    });

    // Curated list actions & live edits
    const curatedList = document.getElementById('curated-list');
    curatedList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const card = btn.closest('[data-proj-id]');
      if (!card) return;
      const id = card.getAttribute('data-proj-id');
      const idx = state.projects.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const act = btn.getAttribute('data-act');

      if (act === 'up' && idx > 0) {
        const tmp = state.projects[idx - 1];
        state.projects[idx - 1] = state.projects[idx];
        state.projects[idx] = tmp;
      } else if (act === 'down' && idx < state.projects.length - 1) {
        const tmp = state.projects[idx + 1];
        state.projects[idx + 1] = state.projects[idx];
        state.projects[idx] = tmp;
      } else if (act === 'toggle') {
        state.projects[idx].visible = state.projects[idx].visible === false;
      } else if (act === 'remove') {
        if (btn.getAttribute('data-confirm') !== 'true') {
          btn.setAttribute('data-confirm', 'true');
          btn.classList.add('is-confirm');
          btn.textContent = 'Remove?';
          window.setTimeout(() => {
            if (btn.isConnected) {
              btn.removeAttribute('data-confirm');
              btn.classList.remove('is-confirm');
              btn.textContent = 'Remove';
            }
          }, 3500);
          return;
        }
        state.projects.splice(idx, 1);
      }

      saveState();
      renderCuratedList();
      renderGithubResults();
      renderPortfolio();
    });

    curatedList.addEventListener('input', (e) => {
      const field = e.target.getAttribute('data-edit');
      if (!field) return;
      const card = e.target.closest('[data-proj-id]');
      if (!card) return;
      const proj = state.projects.find((p) => p.id === card.getAttribute('data-proj-id'));
      if (!proj) return;
      if (field === 'stack') {
        proj.stack = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
      } else if (field === 'liveUrl') {
        proj.liveUrl = e.target.value.trim();
      } else {
        proj[field] = e.target.value;
      }
      saveState();
      renderPortfolio();
    });
  }

  syncIdentityInputs();
  renderCuratedList();
  renderPortfolio();
  bindEvents();
})();
