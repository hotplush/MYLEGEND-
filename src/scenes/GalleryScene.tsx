import React, { useEffect, useRef, useState } from 'react';
import type { ArenaTheme, CharacterId, SaveDataV2 } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { ARCADE_ROUTES } from '../data/arcadeStory';
import { CHARACTERS_DB } from '../data/charactersDb';
import { CLASH_ARTWORK_PAIRS } from '../data/fighterMedia';
import { PixelArenaRenderer } from '../renderer/pixelArenaRenderer';
import { saveManager } from '../engine/saveManager';
import { inputManager } from '../engine/inputManager';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import {
  GothicBannerCrest,
  GothicGem,
  GothicHexButton,
  GothicPanel,
} from '../components/pixel-ui/GothicChrome';
import { soundEngine } from '../audio/soundEngine';

interface GallerySceneProps {
  onBack: () => void;
}

type GalleryTab = 'trophies' | 'epilogues' | 'clashes' | 'biomes';
const GALLERY_TABS: GalleryTab[] = ['trophies', 'epilogues', 'clashes', 'biomes'];

const BIOMES_SHOWCASE: Array<{
  theme: ArenaTheme;
  name: string;
  subtitle: string;
  imgSrc?: string;
}> = [
  {
    theme: 'gothic_jungle',
    name: 'SELVA GÓTICA',
    subtitle: 'Ruínas antigas e cristais ciano',
    imgSrc: './backgrounds/gothic_jungle.jpg',
  },
  {
    theme: 'enchanted_igapo',
    name: 'IGAPÓ ASSOMBRADO',
    subtitle: 'Águas negras e névoa do folclore',
    imgSrc: './backgrounds/enchanted_igapo.jpg',
  },
  {
    theme: 'gothic_oasis',
    name: 'OÁSIS CREPUSCULAR',
    subtitle: 'Cascatas douradas da cidadela',
    imgSrc: './backgrounds/gothic_oasis.jpg',
  },
  {
    theme: 'crystal_cavern',
    name: 'CAVERNA DE CRISTAIS',
    subtitle: 'Gruta de ametista e energia pura',
    imgSrc: './backgrounds/crystal_cavern.jpg',
  },
  {
    theme: 'crimson_citadel',
    name: 'CIDADELA CARMESIM',
    subtitle: 'Bastião de ferro e sangue',
    imgSrc: './backgrounds/crimson_citadel.jpg',
  },
  {
    theme: 'sunset_abyss',
    name: 'ABISMO CREPUSCULAR',
    subtitle: 'Rochas flutuantes do ocaso',
    imgSrc: './backgrounds/sunset_abyss.jpg',
  },
  {
    theme: 'gothic_castle',
    name: 'CASTELO ARCANO',
    subtitle: 'Trono do Titã de Obsidiana',
    imgSrc: './backgrounds/gothic_castle.jpg',
  },
];

const BiomeMiniCanvas: React.FC<{ theme: ArenaTheme }> = ({ theme }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const renderer = new PixelArenaRenderer();
    ctx.imageSmoothingEnabled = false;
    renderer.renderBackground(ctx, 0, 0.016, theme, [], 0);
  }, [theme]);

  return <canvas ref={ref} width={640} height={360} className="gm-biome-canvas" />;
};

export const GalleryScene: React.FC<GallerySceneProps> = ({ onBack }) => {
  const [tab, setTab] = useState<GalleryTab>('trophies');
  const [saveData, setSaveData] = useState<SaveDataV2>(() => saveManager.getSave());
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return saveManager.subscribe(setSaveData);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [tab]);

  useEffect(() => {
    const stepTab = (delta: number) => {
      soundEngine.playUiClick();
      setTab((cur) => {
        const idx = GALLERY_TABS.indexOf(cur);
        return GALLERY_TABS[(idx + delta + GALLERY_TABS.length) % GALLERY_TABS.length];
      });
    };

    const scrollList = (deltaY: number) => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollBy({ top: deltaY, behavior: 'smooth' });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        soundEngine.playUiClick();
        onBack();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') {
        e.preventDefault();
        stepTab(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyE') {
        e.preventDefault();
        stepTab(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        scrollList(-120);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        scrollList(120);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'back') {
        soundEngine.playUiClick();
        onBack();
      } else if (act === 'left' || act === 'tabPrev') {
        stepTab(-1);
      } else if (act === 'right' || act === 'tabNext') {
        stepTab(1);
      } else if (act === 'up') {
        scrollList(-120);
      } else if (act === 'down') {
        scrollList(120);
      }
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [onBack]);

  const unlockedSet = new Set(saveData.unlockedAchievements);
  const epilogueIds: CharacterId[] = ['neon_crab', 'curupira', 'soul_reaper', 'musg'];

  return (
    <div className="gm-gallery-screen" onPointerDown={() => soundEngine.startMenuBgm()}>
      <div className="gm-gallery-backdrop" aria-hidden="true" />

      <header className="gm-gallery-header">
        <GothicHexButton
          variant="obsidian"
          size="sm"
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
        >
          ← VOLTAR
        </GothicHexButton>

        <GothicBannerCrest
          title="GALERIA & TROFÉUS"
          subtitle={`TROFÉUS ${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length} · EPÍLOGOS ${saveData.arcadeClearedCharacters.length}/4`}
          size="header"
        />

        <div className="gm-gallery-meta font-arcade tabular-nums">
          <GothicGem color="gold" size={12} />
          <span>{saveData.lote03Unlocked ? 'LOTE 03 ★' : `${saveData.totalFightWins}/3 1x1`}</span>
        </div>
      </header>

      <nav className="gm-gallery-tabs" role="tablist" aria-label="Seções da Galeria">
        {(
          [
            { id: 'trophies', label: `TROFÉUS (${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length})` },
            { id: 'epilogues', label: `EPÍLOGOS (${saveData.arcadeClearedCharacters.length}/4)` },
            { id: 'clashes', label: 'CONFRONTOS' },
            { id: 'biomes', label: '7 BIOMAS' },
          ] as Array<{ id: GalleryTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`goth-arch-tab ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => {
              soundEngine.playUiClick();
              setTab(item.id);
            }}
          >
            {tab === item.id && (
              <span className="goth-tab-gem" aria-hidden="true">
                <GothicGem color="amethyst" size={11} />
              </span>
            )}
            <span className="font-arcade">{item.label}</span>
          </button>
        ))}
      </nav>

      <GothicPanel className="gm-gallery-panel" cornerSize={24} showCenterGems={false}>
        <div ref={scrollRef} className="gm-gallery-scroll">
          {tab === 'trophies' && (
            <div className="gm-trophies-grid">
              {ACHIEVEMENTS.map((ach) => {
                const open = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`gm-trophy-card is-${ach.rarity} ${open ? 'is-unlocked' : 'is-locked'}`}
                  >
                    <div className="gm-trophy-glyph" aria-hidden="true">
                      {open ? ach.glyph : '🔒'}
                    </div>
                    <div className="gm-trophy-body">
                      <div className="gm-trophy-top">
                        <span className="gm-trophy-title font-arcade">{ach.title}</span>
                        <span className="gm-trophy-rarity font-arcade">{ach.rarity.toUpperCase()}</span>
                      </div>
                      <p className="gm-trophy-desc font-pixel">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'epilogues' && (
            <div className="gm-epilogues-grid">
              {epilogueIds.map((cid) => {
                const route = ARCADE_ROUTES[cid];
                const spec = CHARACTERS_DB[cid];
                const unlocked = saveData.arcadeClearedCharacters.includes(cid);
                return (
                  <div key={cid} className={`gm-epi-item ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
                    <div className="gm-epi-avatar">
                      <PixelPortrait
                        characterId={cid}
                        palette="original"
                        facing={1}
                        width={84}
                        height={84}
                        scale={1.0}
                        showFloor={false}
                      />
                    </div>
                    <div className="gm-epi-info">
                      <div className="gm-epi-head">
                        <span className="font-arcade" style={{ color: spec.primaryColor }}>
                          {spec.name}
                        </span>
                        <span className="gm-epi-status font-arcade">
                          {unlocked ? '★ DESBLOQUEADO' : '🔒 ARCADE'}
                        </span>
                      </div>
                      {unlocked && route ? (
                        <>
                          <div className="gm-epi-title font-arcade">{route.epilogue.title}</div>
                          {route.epilogue.endingImgSrc && (
                            <img
                              src={route.epilogue.endingImgSrc}
                              alt={route.epilogue.title}
                              className="gm-media-img"
                              style={{ marginTop: 4, borderRadius: 3 }}
                            />
                          )}
                        </>
                      ) : (
                        <p className="gm-epi-text font-pixel">
                          Conclua a Torre Arcade (5 lutas) com {spec.name} para liberar este final.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'clashes' && (
            <div className="gm-media-grid">
              {CLASH_ARTWORK_PAIRS.map((pair) => {
                const nameA = CHARACTERS_DB[pair.a].name;
                const nameB = CHARACTERS_DB[pair.b].name;
                return (
                  <div key={`${pair.a}-${pair.b}`} className="gm-media-card">
                    <img src={pair.src} alt={`${nameA} vs ${nameB}`} className="gm-media-img" />
                    <div className="gm-media-cap font-arcade">
                      {nameA} VS {nameB}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'biomes' && (
            <div className="gm-biomes-grid">
              {BIOMES_SHOWCASE.map((b, idx) => (
                <div key={b.theme} className="gm-biome-card">
                  <div className="gm-biome-thumb">
                    {b.imgSrc ? (
                      <img src={b.imgSrc} alt={b.name} className="gm-media-img" />
                    ) : (
                      <BiomeMiniCanvas theme={b.theme} />
                    )}
                    <span className="gm-biome-idx font-arcade">0{idx + 1}</span>
                  </div>
                  <div className="gm-biome-meta">
                    <div className="gm-biome-name font-arcade">{b.name}</div>
                    <div className="gm-biome-sub font-pixel">{b.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </GothicPanel>
    </div>
  );
};
