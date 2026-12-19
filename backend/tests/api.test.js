import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(createApp());
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

async function reqJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await res.json();
  return { status: res.status, body };
}

test('HTTP API contract: /health, /api/config, /api/estimate, error handling, and /api/scenarios', async () => {
  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Mandatory GET /health
    const health = await reqJson(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.equal(health.body.problem, 2);
    assert.equal(typeof health.body.roll_no, 'string');
    assert.equal(typeof health.body.commit, 'string');
    assert.notEqual(health.body.commit, 'auto');
    assert.equal(health.body.status, 'ok');
    assert.ok(['not_configured', 'connected', 'unreachable'].includes(health.body.database));

    // 2. GET /api/config returns single source of truth
    const cfg = await reqJson(`${baseUrl}/api/config`);
    assert.equal(cfg.status, 200);
    assert.equal(cfg.body.systemParameters.targetUtilisation, 0.7);
    assert.equal(cfg.body.systemParameters.minInstances, 1);
    assert.equal(cfg.body.systemParameters.scaleUpDelayHours, 1);
    assert.equal(cfg.body.rateCard.paas.hourlyRate, 6);
    assert.equal(cfg.body.rateCard.saas.monthlyPerUser, 150);

    // 3. Valid POST /api/estimate
    const estimate = await reqJson(`${baseUrl}/api/estimate`, {
      method: 'POST',
      body: JSON.stringify({
        users: 450,
        hourlyRps: cfg.body.trafficTemplates[0].hourlyRps,
        storageGb: 250,
        dataOutGb: 180,
        osControlRequired: false,
        dataOnCampus: true,
      }),
    });
    assert.equal(estimate.status, 200);
    assert.equal(estimate.body.costs.options.length, 5);
    assert.equal(estimate.body.elasticity.primary.hourly.length, 24);
    assert.ok(['IaaS', 'PaaS', 'SaaS'].includes(estimate.body.recommendation.serviceModel));
    assert.ok(
      ['Public', 'Private', 'Hybrid', 'Community'].includes(
        estimate.body.recommendation.deploymentModel
      )
    );

    // 4. Invalid POST /api/estimate returns 400 with field errors
    const invalid = await reqJson(`${baseUrl}/api/estimate`, {
      method: 'POST',
      body: JSON.stringify({
        users: -10,
        hourlyRps: [10, 20],
        storageGb: -5,
        dataOutGb: 50,
      }),
    });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.details.users);
    assert.ok(invalid.body.details.hourlyRps);
    assert.ok(invalid.body.details.storageGb);

    // 5. Malformed JSON returns 400 cleanly
    const malformedRes = await fetch(`${baseUrl}/api/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(malformedRes.status, 400);

    // 6. Scenario routes either fail honestly with 503 (no DB) or validate IDs/inputs (with DB)
    if (health.body.database === 'not_configured') {
      const listRes = await reqJson(`${baseUrl}/api/scenarios`);
      assert.equal(listRes.status, 503);
      assert.match(listRes.body.error, /DATABASE_URL/i);

      const postScenario = await reqJson(`${baseUrl}/api/scenarios`, {
        method: 'POST',
        body: JSON.stringify({ name: 'Test', workload: {} }),
      });
      assert.equal(postScenario.status, 503);
    } else if (health.body.database === 'connected') {
      const badId = await reqJson(`${baseUrl}/api/scenarios/bad`);
      assert.equal(badId.status, 400);

      const notFoundId = await reqJson(`${baseUrl}/api/scenarios/000000000000`);
      assert.equal(notFoundId.status, 404);

      const badPost = await reqJson(`${baseUrl}/api/scenarios`, {
        method: 'POST',
        body: JSON.stringify({ name: 'x', workload: {} }),
      });
      assert.equal(badPost.status, 400);
    }

    // 7. Unknown route returns 404 JSON
    const missing = await reqJson(`${baseUrl}/api/does-not-exist`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
