const CACHE_NAME = 'grimm-mara-pwa-v12';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './audio/bgm/menu.mp3',
  './audio/bgm/gothic_castle.mp3',
  './audio/bgm/gothic_jungle.mp3',
  './audio/bgm/gothic_oasis.mp3',
  './audio/bgm/victory.mp3',
  './audio/sfx/hit_light.mp3',
  './audio/sfx/hit_heavy.mp3',
  './audio/sfx/parry.mp3',
  './audio/sfx/dash.mp3',
  './audio/sfx/fx_scythe.mp3',
  './audio/sfx/fx_plasma.mp3',
  './audio/sfx/fx_sludge.mp3',
  './audio/sfx/fx_curupira.mp3',
  './audio/sfx/fx_lava.mp3',
  './audio/voice/neon_crab_intro.mp3',
  './audio/voice/neon_crab_win.mp3',
  './audio/voice/neon_crab_lose.mp3',
  './audio/voice/curupira_intro.mp3',
  './audio/voice/curupira_win.mp3',
  './audio/voice/curupira_lose.mp3',
  './audio/voice/soul_reaper_intro.mp3',
  './audio/voice/soul_reaper_win.mp3',
  './audio/voice/soul_reaper_lose.mp3',
  './audio/voice/musg_intro.mp3',
  './audio/voice/musg_win.mp3',
  './audio/voice/musg_lose.mp3',
  './vs/tile_neon_crab.jpg',
  './vs/tile_curupira.jpg',
  './vs/tile_musg.jpg',
  './vs/tile_soul_reaper.jpg',
  './vs/gif_neon_crab.gif',
  './vs/gif_curupira.gif',
  './vs/gif_musg.gif',
  './vs/gif_soul_reaper.gif',
  './vs/clash_neon_crab_vs_soul_reaper.jpg',
  './vs/clash_musg_vs_soul_reaper.jpg',
  './backgrounds/gothic_castle.jpg',
  './backgrounds/gothic_jungle.jpg',
  './backgrounds/gothic_oasis.jpg',
  './sprites/lava-knight.png',
  './sprites/neon-crab.png',
  './sprites/stage/drop_heart.png',
  './sprites/stage/drop_energy.png',
  './sprites/stage/platform.png',
  './sprites/stage/platform_gothic_castle.png',
  './sprites/stage/platform_gothic_jungle.png',
  './sprites/stage/platform_gothic_oasis.png',
  './sprites/stage/platform_crimson_citadel.png',
  './sprites/stage/platform_crystal_cavern.png',
  './sprites/stage/platform_sunset_abyss.png',
  './sprites/stage/platform_enchanted_igapo.png',
  './sprites/vfx/hitspark_light.png',
  './sprites/vfx/hitspark_heavy.png',
  './sprites/vfx/hitspark_parry.png',
  './sprites/vfx/hitspark_guard_crush.png',
  './sprites/crab/crab_idle.jpg',
  './sprites/crab/crab_attack.jpg',
  './sprites/crab/crab_dash.jpg',
  './sprites/crab/crab_special1.jpg',
  './sprites/crab/crab_special2.jpg',
  './sprites/crab/crab_special3.jpg',
  './sprites/crab/crab_hit_death.jpg',
  './sprites/crab/crab_beam_vfx.jpg',
  './sprites/reaper/reaper_portrait.png',
  './sprites/reaper/reaper_idle.png',
  './sprites/reaper/reaper_walk.png',
  './sprites/reaper/reaper_run.png',
  './sprites/reaper/reaper_jump.png',
  './sprites/reaper/reaper_dash.png',
  './sprites/reaper/reaper_attack.png',
  './sprites/reaper/reaper_heavy.png',
  './sprites/reaper/reaper_block.png',
  './sprites/reaper/reaper_special1.png',
  './sprites/reaper/reaper_special2.png',
  './sprites/reaper/reaper_special3.png',
  './sprites/reaper/reaper_hit_death.png',
  './sprites/reaper/reaper_vfx_sp1.png',
  './sprites/reaper/reaper_vfx_sp2.png',
  './sprites/reaper/reaper_vfx_sp3.png',
  './sprites/musg/musg_portrait.png',
  './sprites/musg/musg_idle.png',
  './sprites/musg/musg_run.png',
  './sprites/musg/musg_attack.png',
  './sprites/musg/musg_special1.png',
  './sprites/musg/musg_special2.png',
  './sprites/musg/musg_special3.png',
  './sprites/musg/musg_hit_death.png',
  './sprites/musg/musg_vfx_sludge.png',
  './sprites/curupira/curupira_portrait.png',
  './sprites/curupira/curupira_idle.png',
  './sprites/curupira/curupira_run.png',
  './sprites/curupira/curupira_attack.png',
  './sprites/curupira/curupira_special1.png',
  './sprites/curupira/curupira_special2.png',
  './sprites/curupira/curupira_special3.png',
  './sprites/curupira/curupira_hit_death.png',
  './sprites/curupira/curupira_fog.png',
  './sprites/curupira/curupira_vfx_spear.png',
  './ui/banners/banner_fight.png',
  './ui/banners/banner_ko.png',
  './ui/banners/banner_perfect.png',
  './ui/banners/banner_boss_warning.png',
  './ui/cards/card_power_surge.png',
  './ui/cards/card_swift_flow.png',
  './ui/cards/card_vital_heart.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) return response;
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
