const CACHE_NAME = 'grimm-mara-pwa-v14';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './audio/announcer/fight.mp3',
  './audio/announcer/final_round.mp3',
  './audio/announcer/ko.mp3',
  './audio/announcer/perfect.mp3',
  './audio/announcer/round_1.mp3',
  './audio/announcer/round_2.mp3',
  './audio/announcer/you_win.mp3',
  './audio/bgm/crimson_citadel.mp3',
  './audio/bgm/crystal_cavern.mp3',
  './audio/bgm/enchanted_igapo.mp3',
  './audio/bgm/gothic_castle.mp3',
  './audio/bgm/gothic_jungle.mp3',
  './audio/bgm/gothic_oasis.mp3',
  './audio/bgm/menu.mp3',
  './audio/bgm/sunset_abyss.mp3',
  './audio/bgm/victory.mp3',
  './audio/sfx/dash.mp3',
  './audio/sfx/fx_curupira.mp3',
  './audio/sfx/fx_lava.mp3',
  './audio/sfx/fx_plasma.mp3',
  './audio/sfx/fx_scythe.mp3',
  './audio/sfx/fx_sludge.mp3',
  './audio/sfx/hit_heavy.mp3',
  './audio/sfx/hit_light.mp3',
  './audio/sfx/parry.mp3',
  './audio/voice/curupira_intro.mp3',
  './audio/voice/curupira_lose.mp3',
  './audio/voice/curupira_win.mp3',
  './audio/voice/musg_intro.mp3',
  './audio/voice/musg_lose.mp3',
  './audio/voice/musg_win.mp3',
  './audio/voice/neon_crab_intro.mp3',
  './audio/voice/neon_crab_lose.mp3',
  './audio/voice/neon_crab_win.mp3',
  './audio/voice/soul_reaper_intro.mp3',
  './audio/voice/soul_reaper_lose.mp3',
  './audio/voice/soul_reaper_win.mp3',
  './backgrounds/crimson_citadel.jpg',
  './backgrounds/crystal_cavern.jpg',
  './backgrounds/enchanted_igapo.jpg',
  './backgrounds/fg/Gothic_iron_fence_pixel_art_b0e1b023.png',
  './backgrounds/fg/fg_crimson_citadel.png',
  './backgrounds/fg/fg_crystal_cavern.png',
  './backgrounds/fg/fg_enchanted_igapo.png',
  './backgrounds/fg/fg_gothic_jungle.png',
  './backgrounds/fg/fg_gothic_oasis.png',
  './backgrounds/fg/fg_sunset_abyss.png',
  './backgrounds/gothic_castle.jpg',
  './backgrounds/gothic_jungle.jpg',
  './backgrounds/gothic_oasis.jpg',
  './backgrounds/sunset_abyss.jpg',
  './endings/ending_curupira.jpg',
  './endings/ending_musg.jpg',
  './endings/ending_neon_crab.jpg',
  './endings/ending_soul_reape.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './sprites/bosses/boss_obsidian_titan.png',
  './sprites/crab/crab_attack.jpg',
  './sprites/crab/crab_beam_vfx.jpg',
  './sprites/crab/crab_dash.jpg',
  './sprites/crab/crab_hit_death.jpg',
  './sprites/crab/crab_idle.jpg',
  './sprites/crab/crab_special1.jpg',
  './sprites/crab/crab_special2.jpg',
  './sprites/crab/crab_special3.jpg',
  './sprites/crab/crab_vfx_sp1.jpg',
  './sprites/crab/crab_vfx_sp2.jpg',
  './sprites/curupira/curupira_attack.png',
  './sprites/curupira/curupira_fog.png',
  './sprites/curupira/curupira_hit_death.png',
  './sprites/curupira/curupira_idle.png',
  './sprites/curupira/curupira_portrait.png',
  './sprites/curupira/curupira_run.png',
  './sprites/curupira/curupira_special1.png',
  './sprites/curupira/curupira_special2.png',
  './sprites/curupira/curupira_special3.png',
  './sprites/curupira/curupira_vfx_spear.png',
  './sprites/lava-knight.png',
  './sprites/musg/musg_attack.png',
  './sprites/musg/musg_hit_death.png',
  './sprites/musg/musg_idle.png',
  './sprites/musg/musg_portrait.png',
  './sprites/musg/musg_run.png',
  './sprites/musg/musg_special1.png',
  './sprites/musg/musg_special2.png',
  './sprites/musg/musg_special3.png',
  './sprites/musg/musg_vfx_sludge.png',
  './sprites/neon-crab.png',
  './sprites/reaper/reaper_attack.png',
  './sprites/reaper/reaper_block.png',
  './sprites/reaper/reaper_dash.png',
  './sprites/reaper/reaper_heavy.png',
  './sprites/reaper/reaper_hit_death.png',
  './sprites/reaper/reaper_idle.png',
  './sprites/reaper/reaper_jump.png',
  './sprites/reaper/reaper_portrait.png',
  './sprites/reaper/reaper_run.png',
  './sprites/reaper/reaper_special1.png',
  './sprites/reaper/reaper_special2.png',
  './sprites/reaper/reaper_special3.png',
  './sprites/reaper/reaper_vfx_sp1.png',
  './sprites/reaper/reaper_vfx_sp2.png',
  './sprites/reaper/reaper_vfx_sp3.png',
  './sprites/reaper/reaper_walk.png',
  './sprites/stage/decal_crack.jpg',
  './sprites/stage/decal_scorch.png',
  './sprites/stage/drop_energy.png',
  './sprites/stage/drop_heart.png',
  './sprites/stage/drop_rage.png',
  './sprites/stage/drop_shield.png',
  './sprites/stage/drop_star.png',
  './sprites/stage/platform.png',
  './sprites/stage/platform_crimson_citadel.png',
  './sprites/stage/platform_crystal_cavern.png',
  './sprites/stage/platform_enchanted_igapo.png',
  './sprites/stage/platform_gothic_castle.png',
  './sprites/stage/platform_gothic_jungle.png',
  './sprites/stage/platform_gothic_oasis.png',
  './sprites/stage/platform_sunset_abyss.png',
  './sprites/stage/stage_eruption_vfx.jpg',
  './sprites/vfx/dust_dash.jpg',
  './sprites/vfx/dust_land.jpg',
  './sprites/vfx/hitspark_guard_crush.png',
  './sprites/vfx/hitspark_heavy.png',
  './sprites/vfx/hitspark_light.png',
  './sprites/vfx/hitspark_parry.png',
  './ui/banners/banner_boss_warning.png',
  './ui/banners/banner_fight.png',
  './ui/banners/banner_ko.png',
  './ui/banners/banner_perfect.png',
  './ui/cards/card_power_surge.png',
  './ui/cards/card_swift_flow.png',
  './ui/cards/card_vital_heart.png',
  './ui/crests/crest_abyss_forge.png',
  './ui/crests/crest_cyber_arcane.png',
  './ui/crests/crest_stellar_ruins.png',
  './ui/icons/caboclo_atk.png',
  './ui/icons/caboclo_sp1.png',
  './ui/icons/caboclo_sp2.png',
  './ui/icons/caboclo_sp3.png',
  './ui/icons/ceifador_atk.png',
  './ui/icons/ceifador_sp1.png',
  './ui/icons/ceifador_sp2.png',
  './ui/icons/ceifador_sp3.png',
  './ui/icons/common_dash.png',
  './ui/icons/common_def.png',
  './ui/icons/common_grab.png',
  './ui/icons/common_jump.png',
  './ui/icons/cuca_atk.png',
  './ui/icons/cuca_sp1.png',
  './ui/icons/cuca_sp2.png',
  './ui/icons/cuca_sp3.png',
  './ui/icons/curupira_atk.png',
  './ui/icons/curupira_sp1.png',
  './ui/icons/curupira_sp2.png',
  './ui/icons/curupira_sp3.png',
  './vs/clash_musg_vs_soul_reaper.jpg',
  './vs/clash_neon_crab_vs_soul_reaper.jpg',
  './vs/gif_curupira.gif',
  './vs/gif_musg.gif',
  './vs/gif_neon_crab.gif',
  './vs/gif_soul_reaper.gif',
  './vs/tile_curupira.jpg',
  './vs/tile_musg.jpg',
  './vs/tile_neon_crab.jpg',
  './vs/tile_soul_reaper.jpg',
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
