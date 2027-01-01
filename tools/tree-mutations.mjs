// Run the same render assertions against one change at a time. Only responses
// to the two test pages change. No working tree files are rewritten.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// 1–49 change definition(). The last 16 exercise both stages of each shader.
const cases = [
  ["no tier turn", "b.rotation.y = i * TURN", "b.rotation.y = 0"],
  ["no snow turn", "c.rotation.y = i * TURN", "c.rotation.y = 0"],
  ["short boughs", "b.scale.set(R, h, R)", "b.scale.set(R * 0.5, h, R)"],
  ["raised snow cap", "c.position.y = sent.cap[i * 2]", "c.position.y = sent.cap[i * 2] + 0.2"],
  ["caps stay visible", "c.visible = a > 0.02", "c.visible = true"],
  ["wire detached", "group.add(wire)", "scene.add(wire)"],
  ["frozen tree", "group.rotation.set(sent.lean[1], 0, sent.lean[0])", "group.rotation.set(0, 0, 0)"],
  ["tilt axes swapped", "group.rotation.set(sent.lean[1], 0, sent.lean[0])", "group.rotation.set(sent.lean[0], 0, sent.lean[1])"],
  ["string light at base", "FOOT + STRING_AT[1]", "FOOT"],
  ["string light behind tree", "STRING_AT[2]);", "-STRING_AT[2]);"],
  ["string light short range", "STRING_LIGHT[0], STRING_REACH, 2", "STRING_LIGHT[0], 0.2, 2"],
  ["star light short range", "STAR_LIGHT[0], STAR_REACH, 2", "STAR_LIGHT[0], 0.2, 2"],
  ["star light at foot", "starLight.position.set(0, STAR_Y, 0)", "starLight.position.set(0, 0, 0)"],
  ["star light detached", "group.add(starLight)", "scene.add(starLight)"],
  ["no star shadow", "starLight.castShadow = true", "starLight.castShadow = false"],
  ["fixed star intensity", "starLight.intensity = st[7]", "starLight.intensity = 0"],
  ["fixed string intensity", "stringLight.intensity = sent.string[3]", "stringLight.intensity = 0"],
  ["white string light", "stringLight.color.setRGB(sent.string[0], sent.string[1], sent.string[2])", "stringLight.color.setRGB(1, 1, 1)"],
  ["no sRGB conversion", "p[2] / 255, THREE.SRGBColorSpace", "p[2] / 255"],
  ["green instead of blue", "into[at + 2] = tmp.b", "into[at + 2] = tmp.g"],
  ["same hue on bulbs", "palette(look.pal, i * 3, colorT + i * (PALETTE.length / HUES[0])", "palette(look.pal, i * 3, colorT"],
  ["bauble palette offset", "palette(look.balls, i * 3, colorT + (i + 0.5)", "palette(look.balls, i * 3, colorT + (i + 1.5)"],
  ["star material stays dark", "star.material.emissiveIntensity = st[0]", "star.material.emissiveIntensity = 0"],
  ["no star glow", "starGlow.material.opacity = st[2]", "starGlow.material.opacity = 0"],
  ["no star rays", "starRays.scale.setScalar(st[3])", "starRays.scale.setScalar(0)"],
  ["no bulb position update", "lightAt.set(tree.string.at)", "lightAt.fill(0)"],
  ["no bulb instances", "bulbs.geometry.instanceCount = tree.n", "bulbs.geometry.instanceCount = 0"],
  ["kick survives a muted mic", "settle(micActive ? audio.kick : 0)", "settle(audio.kick)"],
  ["star off the ground layer", "starLight = k.practical(new THREE.PointLight(0xffd9a0, STAR_LIGHT[0], STAR_REACH, 2));", "starLight = new THREE.PointLight(0xffd9a0, STAR_LIGHT[0], STAR_REACH, 2);"],
  ["burst survives a muted mic", "settle(micActive ? audio.burst : 0)", "settle(audio.burst)"],
  ["frustum culling", "m.frustumCulled = false", "m.frustumCulled = true"],
  ["no additive glow", "k.addLight(halos.material)", "halos.material.transparent = false"],
  ["frozen density", "const n = countFor(knob('lightDensity', 60))", "const n = countFor(60)"],
  ["no camera drift", "orbitAt(t, knob('cameraDrift'))", "orbitAt(t, 0)"],
  ["ignore idle animation", "s.live = !!(micActive || cfgIdleAnim)", "s.live = !!micActive"],
  ["no band input", "if (micActive) v = loudness(slices, b, cfgGain)", "if (micActive) v = 0"],
  ["ignore gain", "loudness(slices, b, cfgGain)", "loudness(slices, b, 1)"],
  ["thump with mic off", "dt: s.live ? dt : 0, live: !!micActive", "dt: s.live ? dt : 0, live: true"],
  ["ignore peak", "peak: typeof micPeak ===", "peak: 0, ignored: typeof micPeak ==="],
  ["ignore sensitivity", "HX.threshold(knob('shakeSensitivity'))", "HX.threshold(100)"],
  ["ignore resettling knob", "reconnectS: knob('resettleSeconds', 3)", "reconnectS: 1"],
  ["no shake", "shake(tree, 1, random)", "shake(tree, 0, random)"],
  ["no jostle", "shake(tree, JOSTLE, random)", "shake(tree, 0, random)"],
  ["no return", "resettle(tree);", "s.settles += 0;"],
  ["no snowfall", "how.snow = snowFor(knob('snowfall'))", "how.snow = 0"],
  ["frozen time", "s.live ? advance(tree, dt, how)", "s.live ? advance(tree, 0, how)"],
  ["no hue change", "colours(colorT);", "colours(0);"],
  ["ignore star glow", "look.glow = glowFor(knob('starGlow'))", "look.glow = 0"],
  ["no light upload", "for (const at of uploads) at.needsUpdate = true", "for (const at of uploads) at.needsUpdate = false"],
  // Bulbs, halos, baubles and snowflakes, four changes each.
  ["zero bulb radius", "iPos + position * uR", "iPos + position * 0.0"],
  ["black bulb", "vCol = iCol; vN =", "vCol = vec3(0.0); vN ="],
  ["flat bulb", "0.5 + 0.5 * max(dot(normalize(vN)", "1.0 + 0.0 * max(dot(normalize(vN)"],
  ["transparent bulb", "normalize(vV)), 0.0)), 1.0)", "normalize(vV)), 0.0)), 0.0)"],
  ["zero halo size", "position.xy * iSize", "position.xy * 0.0"],
  ["flat halo", "float d = length(vUv)", "float d = 0.0"],
  ["black halo", "vCol * exp(-d", "vec3(0.0) * exp(-d"],
  ["halo loses facing", "mv.xy += position.xy * iSize", "mv.xz += position.xy * iSize"],
  ["zero bauble radius", "iPos + position * iHow.x", "iPos + position * 0.0"],
  ["no inner glow", "vGlow = iHow.y", "vGlow = 0.0"],
  ["no specular light", "0.95 * spec + 0.35 * spec2", "0.0 * spec + 0.0 * spec2"],
  ["no rim light", "* 0.35 * pow(1.0 - face", "* 0.0 * pow(1.0 - face"],
  ["zero flake radius", "iAt.xyz + position * iAt.w", "iAt.xyz + position * 0.0"],
  ["flipped flake normal", "      vN = normalize(mat3(modelMatrix) * normal);", "      vN = -normalize(mat3(modelMatrix) * normal);"],
  ["flat flake", "0.8 + 0.2 * normalize(vN).y", "0.8 + 0.0 * normalize(vN).y"],
  ["red flake", "vec3(1.25, 1.35, 1.55)", "vec3(1.25, 0.0, 0.0)"],
];

export async function mutateTree({ ctxt, overlayUrl, overlayWideUrl, pushConfig, verifyTree, check, only }) {
  const source = readFileSync(new URL('../overlay/christmas-tree.js', import.meta.url), 'utf8');
  assert.equal(cases.length, 65);
  const shaders = source.indexOf('const BULB_VERT =');
  const build = source.indexOf('function definition()');
  assert(shaders > 0 && build > shaders, 'Scene and shader blocks must be identifiable');
  const changes = cases.map(([label, from, to], i) => {
    const parts = source.split(from);
    assert.equal(parts.length, 2, 'Expected one match for ' + label);
    assert(from !== to && !/[\r\n]/.test(from + to));
    const offset = parts[0].length;
    assert(i < 49 ? offset >= build : offset >= shaders && offset < build, 'Wrong block for ' + label);
    return { label, number: i + 1, code: parts.join(to) };
  });
  assert.equal(new Set(changes.map(c => c.code)).size, changes.length);
  const subset = only ? changes.filter(c => only.includes(c.number)) : changes;
  if (only) assert.equal(subset.length, only.length, 'Unknown or duplicate mutation');
  const misses = [];
  let control;
  async function exercise({ label, number, code }) {
    const pages = [], failures = [], errors = [];
    const intercepted = new Set();
    try {
      await pushConfig(() => {});
      for (const url of [overlayUrl, overlayWideUrl]) {
        const p = await ctxt.newPage();
        pages.push(p);
        if (url === overlayWideUrl) await p.setViewportSize({ width: 1920, height: 1080 });
        p.on('pageerror', e => errors.push(e.message));
        p.on('console', msg => {
          if (/THREE\.WebGLProgram: Shader Error|VALIDATE_STATUS false/i.test(msg.text())) errors.push(msg.text());
        });
        await p.route('**/timbre-overlay/christmas-tree.js', route => {
          intercepted.add(p);
          return route.fulfill({ contentType: 'application/javascript', body: code });
        });
        await p.goto(url);
        await p.waitForFunction(() => window.__timbre?.micActive, null, { timeout: 10000 });
      }
      assert.equal(intercepted.size, 2, 'Both pages must receive the requested scene');
      const [page, wide] = pages;
      const sceneState = () => wide.evaluate(() => window.__timbre.scene);
      const activate = async name => {
        await pushConfig(c => { c.activeViz = name; });
        await wide.waitForFunction(n => window.__timbre.currentVizName === n, name, { timeout: 5000 });
        await wide.waitForTimeout(500);
      };
      const assertions = [];
      const record = (name, ok, detail) => {
        // Machine load is not evidence that a deliberate change was caught.
        if (name.startsWith('christmas tree: loud, with 128 lights')) return;
        assertions.push(name);
        if (!ok) failures.push(number === 0 && detail ? name + ' — ' + detail : name);
      };
      await verifyTree(page, wide, activate, sceneState, record);
      assert.deepEqual(errors, [], 'Page errors invalidate this run');
      if (number === 0) {
        assert.deepEqual(failures, [], 'Unmodified scene failed');
        assert(assertions.length >= 27, 'Incomplete Christmas Tree run');
        control = assertions;
        console.log('Control passed all ' + control.length + ' functional checks');
      } else {
        assert.deepEqual(assertions, control, 'Mutation did not run the same checks as the control');
        if (!failures.length) misses.push(number);
        const count = failures.length;
        const reason = count ? ' — caught by ' + count + (count === 1 ? ' check' : ' checks') : '';
        check('Tree ' + number + ' ' + label + reason, count > 0);
      }
    } finally {
      await Promise.all(pages.map(p => p.close()));
    }
  }
  await exercise({ label: 'control', number: 0, code: source });
  for (const change of subset) await exercise(change);
  console.log('Uncaught mutations', misses.length ? misses.join(', ') : 'none');
}
