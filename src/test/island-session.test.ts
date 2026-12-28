import { describe, it, expect, vi } from 'vitest';
import { createIslandSession, resolveIslandScene } from '../../public/island-session.js';

function fixture(initial = 'on') {
  let visible = true, saved = initial;
  const music = { start: vi.fn(async () => 'stream'), resume: vi.fn(), pause: vi.fn(), destroy: vi.fn(), sample: vi.fn(() => ({ bass: .3 })), setScene: vi.fn(), setArtifact: vi.fn() };
  const nature = { start: vi.fn(async () => {}), resume: vi.fn(), pause: vi.fn(), destroy: vi.fn(), setScene: vi.fn(), setBirds: vi.fn(), setPerspective: vi.fn() };
  const session = createIslandSession(music, nature, { storage: { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value; } }, hidden: () => !visible });
  return { session, music, nature, hide: () => { visible = false; session.sync(); }, show: () => { visible = true; session.sync(); } };
}

describe('island playback ownership', () => {
  it('shares one stream and survives scene destruction', async () => {
    const { session, music, nature } = fixture();
    await session.start();
    expect(await session.shared.music.start()).toBe('stream');
    session.shared.music.destroy(); session.shared.nature.destroy();
    expect(music.start).toHaveBeenCalledTimes(1);
    expect(nature.start).toHaveBeenCalledTimes(1);
    expect(music.destroy).not.toHaveBeenCalled();
    session.leaveScene();
    expect(music.setArtifact).toHaveBeenLastCalledWith(null);
  });
  it('keeps the nomadic roll across navigation without resetting its track', async () => {
    const {session,music}=fixture(); await session.start();
    session.shared.music.setArtifact('roll');music.setArtifact.mockClear();
    session.leaveScene();expect(music.setArtifact).not.toHaveBeenCalled();
    session.shared.music.setArtifact(null);expect(music.setArtifact).toHaveBeenLastCalledWith(null);
    session.shared.music.setArtifact('feuch');session.leaveScene();expect(music.setArtifact).toHaveBeenLastCalledWith(null);
  });
  it('does not let a new scene undo mute', async () => {
    const { session, music, nature } = fixture('off');
    await session.start();
    await session.shared.music.start();
    session.shared.music.resume(); session.shared.nature.resume();
    expect(music.resume).not.toHaveBeenCalled();
    expect(nature.resume).not.toHaveBeenCalled();
    expect(music.start).toHaveBeenCalledWith({ paused: true });
    await session.toggle();
    expect(music.resume).toHaveBeenCalled();
  });
  it('requires an explicit return from Spotify even after visibility and scene changes', async () => {
    const { session, music, hide, show } = fixture();
    await session.start();
    session.pauseForExternal();
    music.resume.mockClear();
    hide(); show(); await session.shared.music.start();
    expect(music.resume).not.toHaveBeenCalled();
    await session.resumeFromExternal();
    expect(music.resume).toHaveBeenCalled();
  });
  it('does not expose bands while muted, hidden or playing an external source', async () => {
    const { session, hide, show } = fixture();
    expect(session.shared.music.sample()).toBeUndefined();
    await session.start();
    expect(session.shared.music.sample()?.bass).toBe(.3);
    hide();
    expect(session.shared.music.sample()).toBeUndefined();
    show();
    session.pauseForExternal();
    expect(session.shared.music.sample()).toBeUndefined();
    await session.resumeFromExternal();
    expect(session.shared.music.sample()?.bass).toBe(.3);
    await session.toggle();
    expect(session.shared.music.sample()).toBeUndefined();
  });

  it('temporarily holds ambience without changing the user sound preference', async () => {
    const { session, music, nature } = fixture();
    await session.start();
    const close = session.shared.holdAmbience();
    expect(music.pause).toHaveBeenCalled();
    expect(nature.pause).toHaveBeenCalled();
    expect(session.shared.music.sample()).toBeUndefined();
    close();
    expect(session.shared.music.sample()?.bass).toBe(.3);
    const leaving = session.shared.holdAmbience();
    session.leaveScene();
    leaving();
    expect(session.shared.music.sample()?.bass).toBe(.3);
    await session.toggle();
    music.resume.mockClear();
    const closeMuted = session.shared.holdAmbience();
    closeMuted();
    expect(music.resume).not.toHaveBeenCalled();
  });

  it('retries a failed audio start', async () => {
    const { session, music } = fixture();
    music.start.mockRejectedValueOnce(new Error('gesture required'));
    await expect(session.start()).rejects.toThrow('gesture required');
    await session.start();
    expect(music.start).toHaveBeenCalledTimes(2);
  });
});

describe('island navigation scope', () => {
  const base = new URL('https://example.test/blacklace-echo/');
  it('preserves place queries and coastal fragments', () => {
    expect(resolveIslandScene('map?place=max', base)?.search).toBe('?place=max');
    expect(resolveIslandScene('coastal-walk/#sator', base)?.hash).toBe('#sator');
    expect(resolveIslandScene('porsa-rotas/#rond', base)?.hash).toBe('#rond');
  });
  it('rejects nested hosts, assets, scripts and external destinations', () => {
    for (const path of ['island/', 'assets/audio/ocean.ogg', 'javascript:alert(1)', '../map', 'https://other.test/map']) expect(resolveIslandScene(path, base)).toBeNull();
  });
});
