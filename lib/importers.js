'use strict';

const FETCH_TIMEOUT_MS = 10000;
const GITHUB_USER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const BEHANCE_USER_RE = /^[a-zA-Z0-9._-]{2,60}$/;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(str) {
  return decodeHtmlEntities(str).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractMetaTag(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, 'i')
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match && match[1]) return decodeHtmlEntities(match[1]).trim();
  }
  return '';
}

function safeHttpUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return '';
}

async function importGithub(rawUsername) {
  const username = String(rawUsername || '').trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').split('/')[0];
  if (!GITHUB_USER_RE.test(username)) {
    return {
      ok: false,
      status: 400,
      error: 'Enter a valid GitHub username (letters, numbers, or hyphens).'
    };
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'work-portfolio-builder'
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetchWithTimeout(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=15`, { headers })
    ]);

    if (userRes.status === 404) {
      return { ok: false, status: 404, error: `GitHub user "${username}" was not found.` };
    }
    if (userRes.status === 403 || reposRes.status === 403) {
      return { ok: false, status: 429, error: 'GitHub API rate limit reached. Try again in a few minutes.' };
    }
    if (!userRes.ok || !reposRes.ok) {
      return { ok: false, status: 502, error: 'Could not reach GitHub right now. Please try again.' };
    }

    const userJson = await userRes.json();
    const reposJson = await reposRes.json();

    const profile = {
      login: userJson.login || username,
      name: userJson.name || userJson.login || username,
      bio: userJson.bio || '',
      location: userJson.location || '',
      avatarUrl: safeHttpUrl(userJson.avatar_url),
      url: safeHttpUrl(userJson.html_url) || `https://github.com/${encodeURIComponent(username)}`,
      blog: safeHttpUrl(userJson.blog)
    };

    const repos = (Array.isArray(reposJson) ? reposJson : []).map((repo) => ({
      id: `gh-${repo.id || repo.name}`,
      name: repo.name || 'Untitled repository',
      description: repo.description || '',
      language: repo.language || '',
      stars: Number(repo.stargazers_count) || 0,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 5) : [],
      homepage: safeHttpUrl(repo.homepage),
      url: safeHttpUrl(repo.html_url),
      updatedAt: repo.updated_at || '',
      fork: Boolean(repo.fork)
    }));

    return { ok: true, profile, repos };
  } catch (err) {
    const isTimeout = err && err.name === 'AbortError';
    return {
      ok: false,
      status: 502,
      error: isTimeout ? 'GitHub request timed out. Please retry.' : 'Could not fetch GitHub repositories.'
    };
  }
}

function parseBehanceRss(xml) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches.slice(0, 12)) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const rawDesc = descMatch ? decodeHtmlEntities(descMatch[1]) : '';
    const imgMatch = rawDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
    const cleanDesc = stripTags(rawDesc).slice(0, 220);
    const link = linkMatch ? stripTags(linkMatch[1]) : '';
    const title = titleMatch ? stripTags(titleMatch[1]) : 'Untitled Behance Project';
    const year = dateMatch ? (stripTags(dateMatch[1]).match(/\b(20\d{2})\b/) || [])[1] || '' : '';

    if (link && /^https?:\/\//i.test(link)) {
      items.push({
        id: `be-${Buffer.from(link).toString('base64').slice(0, 12)}`,
        title,
        description: cleanDesc,
        coverUrl: imgMatch ? safeHttpUrl(imgMatch[1]) : '',
        url: safeHttpUrl(link),
        year: year || String(new Date().getFullYear())
      });
    }
  }
  return items;
}

async function importBehance(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) {
    return { ok: false, status: 400, fallback: true, error: 'Enter a Behance username or project URL.' };
  }

  const isGalleryUrl = /^https?:\/\/(?:www\.)?behance\.net\/gallery\//i.test(input);
  const browserHeaders = {
    'User-Agent': 'Mozilla/5.0 (compatible; WorkPortfolioBuilder/1.0)',
    Accept: 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8'
  };

  try {
    if (isGalleryUrl) {
      const res = await fetchWithTimeout(input, { headers: browserHeaders, redirect: 'follow' });
      if (!res.ok) {
        return {
          ok: false,
          status: 200,
          fallback: true,
          error: 'Behance blocked automated import for this URL. Add the case study manually below.'
        };
      }
      const html = await res.text();
      const title = extractMetaTag(html, 'og:title').replace(/\s+on Behance$/i, '').trim();
      const description = extractMetaTag(html, 'og:description');
      const coverUrl = safeHttpUrl(extractMetaTag(html, 'og:image'));
      if (!title) {
        return {
          ok: false,
          status: 200,
          fallback: true,
          error: 'Could not parse metadata from this Behance link. Add the case study manually below.'
        };
      }
      return {
        ok: true,
        items: [{
          id: `be-${Buffer.from(input).toString('base64').slice(0, 12)}`,
          title,
          description: description.slice(0, 220),
          coverUrl,
          url: safeHttpUrl(input),
          year: String(new Date().getFullYear())
        }]
      };
    }

    const username = input
      .replace(/^https?:\/\/(?:www\.)?behance\.net\//i, '')
      .replace(/^@/, '')
      .split('/')[0]
      .trim();

    if (!BEHANCE_USER_RE.test(username)) {
      return {
        ok: false,
        status: 400,
        fallback: true,
        error: 'Enter a valid Behance username or project URL.'
      };
    }

    const feedUrl = `https://www.behance.net/feeds/user?username=${encodeURIComponent(username)}`;
    const res = await fetchWithTimeout(feedUrl, { headers: browserHeaders, redirect: 'follow' });
    if (!res.ok) {
      return {
        ok: false,
        status: 200,
        fallback: true,
        error: 'Behance blocked automated feed access. Add your case study manually below.'
      };
    }
    const xml = await res.text();
    const items = parseBehanceRss(xml);
    if (!items.length) {
      return {
        ok: false,
        status: 200,
        fallback: true,
        error: `No public projects returned for "${username}". Add your case study manually below.`
      };
    }

    return { ok: true, items };
  } catch {
    return {
      ok: false,
      status: 200,
      fallback: true,
      error: 'Behance could not be reached right now. Add your case study manually below.'
    };
  }
}

module.exports = {
  importGithub,
  importBehance,
  parseBehanceRss
};
