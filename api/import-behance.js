'use strict';

const { importBehance } = require('../lib/importers');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed.' }));
    return;
  }

  let input = req.query && req.query.input;
  if (!input) {
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      input = parsed.searchParams.get('input') || '';
    } catch {
      input = '';
    }
  }

  const result = await importBehance(input);
  res.statusCode = result.ok ? 200 : (result.status || 200);
  res.end(JSON.stringify(result));
};
