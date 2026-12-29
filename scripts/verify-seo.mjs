import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { request as httpRequest } from 'node:http';
import { fileURLToPath } from 'node:url';

// Run after npm run build. Uses its own loopback listeners and an in-memory
// Prisma replacement that rejects all writes; no application service is touched.
const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = fileURLToPath(new URL('./fixtures/seo-prisma.mjs', import.meta.url));
const publicOrigin = 'https://universident.ro';
let checked = 0;
async function freePort() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return port;
}
function attribute(html, tag, attributeName, marker) {
  const node = [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'g'))].map((match) => match[0]).find((value) => value.includes(marker));
  return node?.match(new RegExp(`${attributeName}="([^"]*)"`))?.[1].replaceAll('&amp;', '&');
}
function structuredData(html) {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}
function studentCard(html, studentNumber) {
  const links = html.matchAll(/<a\b[^>]*href="\/studenti\/student-verificare-(\d+)(?:\/programare\/[^"]+)?"[^>]*><\/a>(?=<div\b)/g);
  const link = [...links].find((match) => Number(match[1]) === studentNumber);
  assert.ok(link, `Missing card link for student ${studentNumber}`);
  // The card follows its overlay link and can contain nested divs.
  const start = link.index + link[0].length;
  const card = html.slice(start);
  let depth = 0;
  for (const tag of card.matchAll(/<div\b[^>]*>|<\/div>/g)) {
    depth += tag[0] === '</div>' ? -1 : 1;
    if (depth === 0) return card.slice(0, tag.index + tag[0].length);
  }
  assert.fail(`Missing card content for student ${studentNumber}`);
}
async function withServer(environment, verify) {
  const port = await freePort();
  const server = spawn(process.execPath, ['--import', fixture, '.next/standalone/server.js'], {
    cwd: root,
    env: {
      ...process.env, NODE_ENV: 'production', DEPLOYMENT_ENV: environment,
      VERCEL_ENV: environment === 'production' ? 'production' : 'preview',
      DATABASE_URL: 'postgresql://seo_check:unused@127.0.0.1:1/seo_check',
      BETTER_AUTH_URL: publicOrigin, BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
      RESEND_API_KEY: '', OPENAI_API_KEY: '', CHAT_WORKER_SECRET: '',
      NEXT_TELEMETRY_DISABLED: '1', HOSTNAME: '127.0.0.1', PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (data) => { logs += data; });
  async function get(path, host = 'universident.ro') {
    return new Promise((resolve, reject) => {
      const request = httpRequest(`http://127.0.0.1:${port}${path}`, {
        headers: { host, 'user-agent': 'Googlebot' },
      }, (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          checked += 1;
          resolve({
            response: { status: response.statusCode, headers: new Headers(Object.entries(response.headers).map(([key, value]) => [key, String(value)])) },
            body: Buffer.concat(chunks).toString(),
          });
        });
      });
      request.on('error', reject);
      request.setTimeout(15000, () => request.destroy(new Error('SEO request timed out')));
      request.end();
    });
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null) throw new Error(`Local server exited: ${logs}`);
      try { await get('/robots.txt'); ready = true; break; } catch { await new Promise((resolve) => setTimeout(resolve, 100)); }
    }
    assert.ok(ready, logs);
    await verify(get);
    assert.doesNotMatch(logs, /SEO fixture refuses|PrismaClient.*Error|ECONNREFUSED/);
  } catch (error) {
    console.error(logs);
    throw error;
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit');
      server.kill('SIGTERM');
      await exited;
    }
  }
}
function metadata(body, canonical, index = true) {
  const actual = attribute(body, 'link', 'href', 'rel="canonical"');
  // Next normalizes the root URL by omitting its optional final slash.
  assert.equal(actual ? new URL(actual).href : actual, canonical ? new URL(canonical).href : canonical);
  assert.equal(attribute(body, 'meta', 'content', 'name="robots"'), index ? 'index, follow' : 'noindex, follow');
  assert.ok(attribute(body, 'meta', 'content', 'name="description"'));
}

await withServer('production', async (get) => {
  const robots = await get('/robots.txt');
  assert.equal(robots.response.status, 200);
  assert.match(robots.body, /Sitemap: https:\/\/universident\.ro\/sitemap\.xml/);
  assert.doesNotMatch(robots.body, /Disallow: \/(?:cont|studenti|pacienti|autentificare)/);
  assert.equal(robots.response.headers.get('x-robots-tag'), null);
  const sitemap = await get('/sitemap.xml');
  assert.equal(sitemap.response.status, 200);
  assert.match(sitemap.response.headers.get('content-type'), /xml/);
  assert.match(sitemap.body, /<loc>https:\/\/universident\.ro\/studenti\?tratament=igienizare&amp;oras=cluj-napoca<\/loc>/);
  assert.equal([...sitemap.body.matchAll(/<loc>/g)].length, 18); // home + directory + one combination + 15 real published profiles
  assert.doesNotMatch(sitemap.body, /demo|nepublicat|neverificat|localhost|echipa|pacienti|cont\/|consultatie|oras=iasi/);
  for (const [path, canonical] of [
    ['/', `${publicOrigin}/`], ['/studenti', `${publicOrigin}/studenti`],
    ['/studenti?oras=cluj-napoca&tratament=igienizare&utm_source=test', `${publicOrigin}/studenti?tratament=igienizare&oras=cluj-napoca`],
    ['/studenti?tratament=igienizare&oras=cluj-napoca&pagina=2', `${publicOrigin}/studenti?tratament=igienizare&oras=cluj-napoca&pagina=2`],
    ['/studenti/student-verificare-0?tratament=igienizare&oras=cluj-napoca&sursa=acasa', `${publicOrigin}/studenti/student-verificare-0`],
  ]) {
    const result = await get(path);
    assert.equal(result.response.status, 200, path);
    metadata(result.body, canonical);
    assert.equal(result.response.headers.get('x-robots-tag'), null);
    const data = structuredData(result.body);
    assert.equal(data.length, 1, path);
    assert.equal(data[0]['@context'], 'https://schema.org');
    assert.doesNotMatch(JSON.stringify(data), /"(?:email|dateOfBirth|patientNote|reviews|aggregateRating)"\s*:/);
    if (path === '/') {
      assert.equal(data[0]['@graph'][0]['@type'], 'WebSite');
      assert.ok(result.body.includes(data[0]['@graph'][0].description));
      // Question terms include decorative icons and a span in the current UI.
      // Assert their visible text within each dt, rather than its exact markup.
      const questions = [...result.body.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>/g)]
        .map((match) => match[1].replace(/<[^>]*>/g, '').trim());
      assert.ok(questions.includes('Ce este Universident?'));
      assert.ok(questions.includes('Cererea de programare este confirmată automat?'));
    } else if (path.startsWith('/studenti/student-verificare-0')) {
      assert.equal(data[0]['@type'], 'ProfilePage');
      assert.equal(data[0].mainEntity['@type'], 'Person');
      assert.equal(data[0].mainEntity.name, 'Student Verificare 0');
      assert.ok(result.body.includes(data[0].mainEntity.description));
    } else {
      assert.equal(data[0]['@type'], 'CollectionPage');
      assert.equal(data[0].url, canonical);
    }
    if (path === '/studenti') assert.doesNotMatch(result.body, /href="\/studenti\?tratament=igienizare&amp;oras=cluj-napoca"/);
    if (path.includes('pagina=2')) {
      assert.match(result.body, /<title>Igienizare dentară în Cluj-Napoca — pagina 2 \| Universident<\/title>/);
      assert.match(result.body, /href="\/studenti\/student-verificare-/);
      const items = data[0].mainEntity.itemListElement;
      assert.equal(items.length, 2);
      assert.deepEqual(items.map((item) => item.position), [13, 14]);
      for (const item of items) assert.ok(result.body.includes(`href="${new URL(item.url).pathname}"`));
    }
  }
  for (const path of ['/studenti?tratament=igienizare', '/studenti?tratament=invalid&oras=cluj-napoca',
    '/studenti?tratament=igienizare&tratament=consultatie&oras=cluj-napoca', '/studenti?pagina=abc']) {
    const result = await get(path);
    assert.equal(result.response.status, 200, path);
    metadata(result.body, undefined, false);
    assert.deepEqual(structuredData(result.body), []);
  }
  const directoryPageTwo = await get("/studenti?pagina=2");
  assert.equal(directoryPageTwo.response.status, 200);
  assert.match(directoryPageTwo.body, /href="\/studenti\/student-verificare-14"/); // A published profile without availability.
  assert.match(directoryPageTwo.body, /Descriere publică fără ore disponibile/);
  assert.match(directoryPageTwo.body, /Tratament vizibil de test/);
  assert.doesNotMatch(directoryPageTwo.body, /Tratament (arhivat|inactiv) de test/);
  for (const [path, destination] of [
    ['/studenti?sortare=rating', '/studenti'],
    ['/studenti?sortare=completed&pagina=2', '/studenti?pagina=2'],
  ]) {
    const legacy = await get(path);
    assert.equal(legacy.response.status, 307, path);
    assert.equal(legacy.response.headers.get('location'), destination, path);
  }
  const directory = await get('/studenti');
  assert.equal(directory.response.status, 200);
  const profilePositions = [0, 1, 2].map((id) => directory.body.indexOf(`href="/studenti/student-verificare-${id}"`));
  assert.ok(profilePositions.every((position) => position >= 0));
  assert.deepEqual(profilePositions, [...profilePositions].sort((a, b) => a - b));
  const shownCount = await get("/studenti/student-verificare-2");
  assert.match(shownCount.body, /24 de programări finalizate/);
  const hiddenCount = await get("/studenti/student-verificare-0");
  assert.doesNotMatch(hiddenCount.body, /30 de programări finalizate/);
  const home = await get("/");
  const reportOnly = "content-security-policy-report-only";
  const policy = home.response.headers.get(reportOnly);
  assert.ok(policy, "missing Report-Only CSP");
  assert.equal(home.response.headers.get("content-security-policy"), null);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /report-uri \/api\/csp-report/);
  const nonce = policy.match(/script-src [^;]*'nonce-([^']+)'/)?.[1];
  assert.ok(nonce);
  for (const tag of home.body.matchAll(/<script\b[^>]*>/g)) {
    if (!tag[0].includes("application/ld+json")) assert.ok(tag[0].includes(`nonce="${nonce}"`), "SSR scripts must have the response nonce");
  }
  assert.notEqual((await get("/")).response.headers.get(reportOnly), policy);

  assert.match(home.body, /<form[^>]*action="\/studenti"/);
  for (const result of [
    home,
    directory,
    await get("/studenti?tratament=igienizare&oras=cluj-napoca"),
  ]) {
    assert.equal(result.response.status, 200);
    const visible = studentCard(result.body, 2);
    const hidden = studentCard(result.body, 0);
    assert.match(visible, /aria-label="4\.5 din 5 stele"/);
    assert.equal((visible.match(/clip-path:inset/g) ?? []).length, 1);
    assert.match(visible, /<\/span><\/div><p\b[^>]*>24 de programări finalizate<\/p>/);
    assert.doesNotMatch(visible, /\d+ recenzi[ei]/);
    assert.match(hidden, /aria-label="Fără recenzii"/);
    assert.doesNotMatch(hidden, /\d+ recenzi[ei]|programări finalizate/);
  }
  const empty = await get('/studenti?tratament=consultatie&oras=iasi');
  metadata(empty.body, `${publicOrigin}/studenti?tratament=consultatie&oras=iasi`, false);
  assert.deepEqual(structuredData(empty.body), []);
  const overflow = await get('/studenti?tratament=igienizare&oras=cluj-napoca&pagina=999');
  assert.equal(overflow.response.status, 307);
  assert.match(overflow.response.headers.get('location'), /pagina=2$/);
  for (const slug of ['nepublicat', 'declaratie-lipsa', 'neverificat', 'absent']) {
    const result = await get(`/studenti/${slug}`);
    assert.equal(result.response.status, 404, slug);
    assert.match(result.body, /name="robots" content="noindex/);
    assert.equal(attribute(result.body, 'link', 'href', 'rel="canonical"'), undefined);
    assert.deepEqual(structuredData(result.body), []);
  }
  for (const slug of ['student-demo-001', 'demo-id-cu-slug-obisnuit', 'demo-email-cu-slug-obisnuit', 'demo-resurse-cu-slug-obisnuit']) {
    const result = await get(`/studenti/${slug}`);
    assert.match(result.body, /<title>Profil indisponibil \| Universident<\/title>/);
    assert.match(result.body, /name="robots" content="noindex, nofollow"/);
    assert.equal(attribute(result.body, 'link', 'href', 'rel="canonical"'), undefined);
    assert.deepEqual(structuredData(result.body), []);
  }
  for (const path of ['/autentificare?next=%2Fcont', '/inregistrare?tip=student', '/parola-uitata', '/resetare-parola?token=fictiv']) {
    const result = await get(path);
    assert.equal(result.response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.match(result.body, /name="robots" content="noindex, nofollow"/);
    assert.deepEqual(structuredData(result.body), []);
  }
  for (const path of ['/cont', '/confirma-reguli', '/cont/calendar', '/cont/mesaje', '/cont/mesaje/abcdef123456', '/pacienti/pacient-fictiv']) {
    const result = await get(path);
    assert.equal(result.response.status, 307, path);
    assert.equal(result.response.headers.get('x-robots-tag'), 'noindex, nofollow', path);
    assert.match(result.response.headers.get('location'), /autentificare/, path);
  }
  const team = await get('/echipa');
  assert.match(team.body, /<title>Echipa \| Universident<\/title>/);
  assert.equal(attribute(team.body, 'meta', 'content', 'name="robots"'), 'noindex, follow');
  assert.equal(attribute(team.body, 'link', 'href', 'rel="canonical"'), undefined);
  assert.equal(attribute(team.body, 'meta', 'content', 'property="og:url"'), `${publicOrigin}/echipa`);
  assert.deepEqual(structuredData(team.body), []);
  const wrongHost = await get('/studenti', 'staging.universident.ro');
  assert.equal(wrongHost.response.headers.get('x-robots-tag'), 'noindex, nofollow');
});
await withServer('staging', async (get) => {
  const robots = await get('/robots.txt');
  assert.match(robots.body, /Disallow: \/\s*$/);
  assert.doesNotMatch(robots.body, /Sitemap:/);
  const sitemap = await get('/sitemap.xml');
  assert.equal(sitemap.response.status, 200);
  assert.doesNotMatch(sitemap.body, /<loc>/);
  for (const path of ['/', '/studenti', '/studenti/student-verificare-0']) {
    const result = await get(path);
    assert.equal(result.response.status, 200);
    assert.equal(result.response.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(attribute(result.body, 'meta', 'content', 'name="robots"'), 'noindex, follow');
    assert.deepEqual(structuredData(result.body), []);
  }
  const demo = await get('/studenti/student-demo-001');
  assert.equal(demo.response.status, 200);
  assert.match(demo.body, /<title>Student Verificare 0 — student la medicină dentară \| Universident<\/title>/);
  assert.equal(demo.response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(attribute(demo.body, 'meta', 'content', 'name="robots"'), 'noindex, nofollow');
  assert.equal(attribute(demo.body, 'link', 'href', 'rel="canonical"'), undefined);
  assert.deepEqual(structuredData(demo.body), []);
});
console.log(`SEO/AEO HTTP verification passed (${checked} requests; in-memory fixtures, no database access).`);
