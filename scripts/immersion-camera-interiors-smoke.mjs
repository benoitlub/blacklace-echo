import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const args = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const camera = process.env.ISLAND_CAMERA_FIXTURE;
if (camera) args.push('--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${camera}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args });
mkdirSync('artifacts', { recursive: true });

const greeting = [
  'BLACKLACE ISLAND',
  'Visitée depuis tous les coins de la galaxie.',
  'Tarifs préférentiels pour les Ploustroïdes et les personnes répondant au prénom Gérard.',
  'Ploustroïdes : gratuit.',
  "Gérard : gratuit sur présentation d'une pièce d'identité.",
  "Toucher l'écran pour débarquer.",
  "Visite automatique de l’île",
];

try {
  // Direct Max Liberty deep link, matching Android browser entry. A real tap
  // must still work when the automatic quiet mode hides floating hotspots.
  for (const [orientation, width, height] of [['portrait', 393, 851], ['paysage', 851, 393]]) {
    const phone = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const direct = await phone.newPage();
    await direct.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: false } }));
    await direct.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [], residents: [] } }));
    await direct.goto(base + 'map?place=max');
    await direct.locator('.max-world--bar .max-master').evaluate(image => image.decode());
    const visit = direct.locator('.max-visit');
    await visit.evaluate(node => { node.dataset.quiet = 'true'; });
    const toBeach = direct.getByRole('button', { name: 'Bar côté plage →', exact: true });
    const hit = await toBeach.boundingBox();
    assert.ok(hit && hit.height >= 44 && hit.x >= 0 && hit.y >= 0 &&
      hit.x + hit.width <= width && hit.y + hit.height <= height, 'beach button in viewport with 44 px tap target');
    assert.equal(await toBeach.evaluate(node => getComputedStyle(node).opacity), '1');
    await toBeach.tap();
    await direct.locator('.max-world--plage img.max-master[src$="/bar-plage.webp"]').evaluate(image => image.decode());
    const toCounter = direct.getByRole('button', { name: '← Retour au comptoir', exact: true });
    await toCounter.tap();
    await direct.locator('.max-world--bar .max-master').evaluate(image => image.decode());
    await phone.close();
    console.log(`PASS ${orientation}: direct Max Liberty → plage → comptoir, même en mode calme`);
  }
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 393, 851]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: name === 'mobile', isMobile: name === 'mobile' });
    await context.addInitScript(realCamera => {
      window.cameraRequests = 0;
      const native = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = constraints => {
        window.cameraRequests++;
        if (realCamera) return native(constraints);
        return Promise.reject(new DOMException('Denied in test', 'NotAllowedError'));
      };
    }, Boolean(camera));
    if (camera && process.env.ISLAND_FACE_MODEL) {
      await context.route('https://storage.googleapis.com/mediapipe-models/**', route =>
        route.fulfill({ path: process.env.ISLAND_FACE_MODEL, contentType: 'application/octet-stream',
          headers: { 'Access-Control-Allow-Origin': '*' } }));
    }
    await context.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: false } }));
    await context.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [], residents: [] } }));
    const page = await context.newPage();
    const missing = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() === 404 && response.url().startsWith(base)) missing.push(response.url());
    });
    await page.goto(base + 'island/');
    const frame = page.frameLocator('#scene');
    // Compare each visible greeting element separately, including the voluntary tour button.
    // Adjacent inline buttons otherwise collapse into one innerText line.
    const greetingElements = frame.locator('#arrival-greeting > h2, #arrival-greeting .bl-arrival-joke > p, #arrival-greeting > button');
    const notebook=frame.locator('[data-blacklace-notebook=greeting]');
    await notebook.locator('details[open]').waitFor();
    assert.match(await notebook.innerText(),/Aloisia a façonné/);
    assert.deepEqual((await greetingElements.allInnerTexts()).map(line => line.trim()), greeting);
    for (const element of await greetingElements.all()) assert.equal(await element.isVisible(), true);
    assert.equal(await frame.getByRole('button', { name: 'Visite automatique de l’île', exact: true }).isVisible(), true);
    assert.equal(await page.evaluate(() => window.cameraRequests), 0);
    await frame.locator('#arrival-intro').click();
    await frame.getByText('Le décor suit vos mouvements comme une fenêtre ouverte.').waitFor();
    assert.equal(await page.evaluate(() => window.cameraRequests), 0);
    await frame.locator('#enter').click();
    await page.waitForFunction(() => window.cameraRequests === 1);
    assert.equal(await frame.locator('#face-toggle').isVisible(), false);
    const sharedFaceButton = page.getByRole('button', { name: 'Activer ou désactiver le suivi du visage' });
    await frame.locator('#skip').evaluate(button => {
      if (['quay', 'crossing', 'reveal'].includes(button.closest('#port').dataset.phase)) button.click();
    });
    if (camera) {
      await page.waitForFunction(() => window.blacklaceSharedFace.active, null, { timeout: 35000 });
      await page.waitForFunction(() => {
        const port = document.querySelector('#scene').contentDocument.querySelector('#port');
        return Math.abs(Number(port.style.getPropertyValue('--px'))) > .025;
      });
    }
    await frame.locator('#walk-to-mj').waitFor({ timeout: 15000 });
    await frame.locator('#walk-to-mj').click();
    await frame.locator('#mj-exterior-explore').click();
    await frame.locator('[data-place=roundabout]').click();
    // The quai now starts its one unambiguous walk automatically (#329).
    // Use the real visible in-world shortcut while walking, not a transient idle state.
    await frame.locator('#porsa[data-place=quai][data-walk=walking]').waitFor();
    await frame.getByRole('button', { name: 'Rejoindre le rond-point maintenant', exact: true }).click();
    await frame.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
    await frame.locator('[data-target=rotas]').click();
    await frame.locator('.rotas-visit').waitFor();
    await frame.getByRole('button', { name: 'Salon de thé', exact: true }).click();
    await frame.getByRole('button', { name: 'Entrer dans le salon de thé', exact: true }).press('Enter');
    const assertImage = async name => {
      await frame.locator(`img.rv-scene:not([alt=""])[src$="/${name}.webp"]`).evaluate(image => image.decode());
    };
    await assertImage('tea-interior');
    if (camera) {
      await page.waitForFunction(() => {
        const view = document.querySelector('#scene').contentDocument.querySelector('.rv-viewport');
        return Math.abs(Number(view.style.getPropertyValue('--rv-face-x'))) > .025;
      });
    }
    await frame.getByRole('button', { name: 'Rencontrer les habitants' }).press('Enter');
    await frame.getByRole('complementary', { name: 'Habitants de Rotas' }).waitFor();
    await frame.getByRole('button', { name: 'Fermer le détail' }).click();
    await page.screenshot({ path: `artifacts/tea-interior-${name}.png` });
    await frame.getByRole('button', { name: 'Retour aux terrasses' }).press('Enter');
    await assertImage('tea');
    await frame.locator('.rv-paths summary').click();
    await frame.getByRole('navigation', { name: 'Étapes de la promenade' }).getByRole('button', { name: 'La place', exact: true }).click();
    await frame.locator('.rotas-visit[data-scene="square"]').waitFor();
    await assertImage('square');
    await frame.getByRole('button', { name: 'Entrer dans la Maison de l’Œil' }).click();
    await frame.locator('.rotas-visit[data-scene="eye-interior"]').waitFor();
    await assertImage('eye-interior');
    await frame.getByRole('button', { name: 'Orienter l’astrolabe', exact: true }).press('Enter');
    const astrolabe = frame.getByRole('group',{name:'Astrolabe des trois regards'});
    await astrolabe.waitFor();
    assert.equal(await frame.getByText('La vision sans coupole',{exact:true}).count(),0);
    for(let i=0;i<2;i++) await astrolabe.press('ArrowLeft');
    await astrolabe.press('ArrowDown');
    for(let i=0;i<3;i++) await astrolabe.press('ArrowRight');
    await astrolabe.press('ArrowDown');
    for(let i=0;i<4;i++) await astrolabe.press('ArrowLeft');
    await frame.getByText('La vision sans coupole',{exact:true}).waitFor();
    await page.screenshot({ path: `artifacts/eye-interior-${name}.png` });
    await frame.getByRole('button', { name: 'Fermer le détail' }).click();
    await frame.getByRole('button', { name: 'Consulter les archives' }).press('Enter');
    await frame.getByText('Cherchez au pied de la spirale', { exact: false }).waitFor();
    await frame.getByRole('button', { name: 'Fermer le détail' }).click();
    await frame.locator('.rv-viewport').press('Home');
    await frame.getByRole('button', { name: 'Examiner le fragment sous les rouleaux' }).press('Enter');
    for (let i=0;i<3;i++) await frame.getByRole('button', { name: 'Tourner le fragment' }).click();
    await frame.getByRole('button', { name: 'Consigner l’indice' }).click();
    await frame.getByRole('button', { name: 'Indice consigné ✓' }).waitFor();
    await frame.getByRole('button', { name: 'Fermer le détail' }).click();
    await frame.getByRole('button', { name: 'Vers les balcons' }).press('Enter');
    await assertImage('stairs');
    await page.evaluate(() => window.blacklaceImmersion.navigate('map?place=max'));
    await frame.locator('.max-master').evaluate(image => image.decode());
    assert.equal(await frame.locator('.max-plane').count(), 5);
    assert.equal(await frame.locator('.max-master').evaluate(image => getComputedStyle(image).objectFit), name === 'mobile' ? 'cover' : 'contain');
    if (camera) {
      await page.waitForFunction(() => {
        const world = document.querySelector('#scene').contentDocument.querySelector('.max-world');
        return Math.abs(Number(world.style.getPropertyValue('--max-look-x'))) > .025;
      });
    }
    if (!camera) {
      const sessionFrame = page.frames().find(candidate => candidate.url().includes('place=max'));
      await sessionFrame.locator('.max-world').evaluate(node => {
        // Only the scenery receives pointer movement. The outer dialog also
        // contains the conversation, which must not steer the view.
        const scene = node.closest('[data-max-scene]');
        scene.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: 35, clientY: 120 }));
      });
      await page.waitForFunction(() => {
        const doc = document.querySelector('#scene').contentDocument;
        return Array.from(doc.querySelectorAll('.max-plane')).some(el => doc.defaultView.getComputedStyle(el).transform !== 'matrix(1, 0, 0, 1, 0, 0)');
      });
    }
    await frame.getByRole('button', { name: 'Cocktails', exact: true }).click();
    const menu = frame.locator('.max-hologram');
    await menu.getByRole('button', { name: 'La Violette de Feuch', exact: true }).click();
    await menu.getByRole('button', { name: 'Boire' }).click();
    // The full-screen tint is replaced by local scene artwork that fades in.
    const vision = frame.locator('.bl-wood-life[data-perception="normal"]');
    await vision.waitFor();
    await vision.evaluate(img => img.decode());
    assert.ok(await vision.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration)) > 0);
    await page.waitForFunction(() => {
      const doc = document.querySelector('#scene').contentDocument;
      const wood = doc.querySelector('.bl-wood-life[data-perception="normal"]');
      const sea = doc.querySelector('.bl-sea-life[data-perception="normal"]');
      return Boolean(wood?.naturalWidth && sea?.naturalWidth &&
        Number(doc.defaultView.getComputedStyle(wood).opacity) > .42 &&
        Number(doc.defaultView.getComputedStyle(sea).opacity) > .47);
    });
    await page.screenshot({ path: `artifacts/max-wide-${name}.png` });
    if (camera) {
      await sharedFaceButton.click();
      assert.equal(await sharedFaceButton.getAttribute('aria-pressed'), 'false');
      assert.equal(await page.evaluate(() => window.blacklaceSharedFace.active), false);
    }
    const volcanicImage = async (scene, file) => {
      const image = frame.locator(`#world[data-scene="${scene}"] > img[data-layer="far"]`);
      await image.waitFor({state:'visible'});
      assert.ok(await image.evaluate(img => img.complete && img.naturalWidth > 0), `${scene} artwork loaded`);
      if (file) assert.ok((await image.getAttribute('src')).endsWith(file));
    };
    await page.evaluate(() => window.blacklaceImmersion.navigate('coastal-walk/#volcanic-descent'));
    await volcanicImage('volcanic-descent', '/volcanic-descent/day/master.webp');
    await frame.locator('#forward-marker[href="#celestial-plateau"]').click();
    await volcanicImage('celestial-plateau', '/celestial-plateau/day/master.webp');
    await frame.locator('#forward-marker[href="#furnace"]').click();
    await volcanicImage('furnace', '/furnace/day/far.webp');
    await frame.locator('#back-marker[href="#celestial-plateau"]').click();
    await volcanicImage('celestial-plateau', '/celestial-plateau/day/master.webp');
    await frame.locator('#branch-marker').click();
    await frame.locator('#world[data-scene=observatory]').waitFor();
    assert.equal(await frame.locator('#enter').count(),0,'observatory opens directly');
    const observatoryImage = frame.locator('#world[data-scene=observatory] img[data-layer=far]');
    await observatoryImage.waitFor({state:'visible'});
    assert.ok(await observatoryImage.evaluate(img => img.complete && img.naturalWidth > 0), 'observatory artwork loaded');
    await frame.getByRole('button', {name:'Écouter l’île'}).click();
    await frame.getByRole('button', {name:'Conversations',exact:true}).waitFor();
    await frame.getByRole('button', {name:'BNN24',exact:true}).waitFor();
    await frame.getByRole('button', {name:'Écouter l’île'}).click();
    for (const [scene, file] of [
      ['celestial-plateau', '/celestial-plateau/day/master.webp'],
      ['volcanic-descent', '/volcanic-descent/day/master.webp'],
      ['mangrove', '/mangrove/day/far.webp'],
    ]) {
      await frame.locator('#back-marker').click();
      await volcanicImage(scene, file);
    }
    assert.equal(await page.evaluate(() => window.cameraRequests), 1, 'one camera request in the host');
    assert.deepEqual(missing, [], 'no local 404 on tested paths');
    assert.deepEqual(errors, [], 'no runtime errors');
    console.log(`PASS ${name}: exact welcome, ${camera ? 'real detector on moving fixture' : 'permission denied once'}, two interiors, artifact, balconies, five layers, cocktail fade, observatory artwork and console`);
    await context.close();
  }
} finally {
  await browser.close();
}
