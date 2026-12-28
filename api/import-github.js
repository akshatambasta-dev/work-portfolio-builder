'use strict';

const { importGithub } = require('../lib/importers');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed.' }));
    return;
  }

  let username = req.query && req.query.username;
  if (!username) {
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      username = parsed.searchParams.get('username') || '';
    } catch {
      username = '';
    }
  }

  const result = await importGithub(username);
  res.statusCode = result.ok ? 200 : (result.status || 502);
  res.end(JSON.stringify(result));
};
