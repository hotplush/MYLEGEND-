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
  const epilogueIds: CharacterId[] = (Object.keys(ARCADE_ROUTES) as CharacterId[]).filter(
    // Epílogo de lutador fora do elenco só aparece para quem já o desbloqueou
    (id) => CHARACTERS_DB[id].playable || saveData.arcadeClearedCharacters.includes(id)
  );

  return (
    <div className="gm-ed-gallery-screen" onPointerDown={() => soundEngine.startMenuBgm()}>
      {/* Cenário real de batalha escurecido ao fundo (sem fundo roxo sólido) */}
      <img
        src="./backgrounds/crystal_cavern.jpg"
        alt=""
        aria-hidden="true"
        className="pixel-canvas is-cover gm-ed-gallery-bg"
      />
      <div className="gm-ed-gallery-scrim" aria-hidden="true" />

      <div className="gm-ed-gallery-shell">
        <header className="gm-ed-gal-head">
          <button
            type="button"
            className="gm-sel-back-btn"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
          >
            ‹ &nbsp;VOLTAR
          </button>

          <div className="gm-ed-gal-title-wrap">
            <h1 className="gm-ed-gal-title">GALERIA &amp; TROFÉUS</h1>
            <div className="gm-ed-gal-sub tabular-nums">
              Troféus {saveData.unlockedAchievements.length}/{ACHIEVEMENTS.length} · Epílogos{' '}
              {saveData.arcadeClearedCharacters.length}/{epilogueIds.length}
            </div>
          </div>

          <div className="gm-ed-gal-right tabular-nums">
            {saveData.lote03Unlocked ? 'LOTE 03 ★' : `${saveData.totalFightWins}/3 · 1×1`}
          </div>
        </header>

        <nav className="gm-ed-gal-tabs" role="tablist" aria-label="Seções da Galeria">
          {(
            [
              {
                id: 'trophies',
                label: `TROFÉUS ${saveData.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
              },
              {
                id: 'epilogues',
                label: `EPÍLOGOS ${saveData.arcadeClearedCharacters.length}/${epilogueIds.length}`,
              },
              { id: 'clashes', label: 'CONFRONTOS' },
              { id: 'biomes', label: '7 BIOMAS' },
            ] as Array<{ id: GalleryTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`gm-ed-gal-tab ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setTab(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div ref={scrollRef} className="gm-ed-gal-scroll">
          {tab === 'trophies' && (
            <div className="gm-ed-trophy-grid">
              {ACHIEVEMENTS.map((ach) => {
                const open = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`gm-ed-trophy-row ${open ? 'is-open' : 'is-locked'}`}
                  >
                    <span className={`gm-ed-tr-dia ${open ? 'is-open' : ''}`} aria-hidden="true" />
                    <div className="gm-ed-tr-body">
                      <div className="gm-ed-tr-head">
                        <span className="gm-ed-tr-name">{ach.title}</span>
                        <span className={`gm-ed-tr-rarity is-${ach.rarity}`}>
                          {ach.rarity.toUpperCase()}
                        </span>
                      </div>
                      <p className="gm-ed-tr-desc">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'epilogues' && (
            <div className="gm-ed-epilogues-grid">
              {epilogueIds.map((cid) => {
                const route = ARCADE_ROUTES[cid];
                const spec = CHARACTERS_DB[cid];
                if (!spec) return null;
                const unlocked = saveData.arcadeClearedCharacters.includes(cid);
                return (
                  <div key={cid} className={`gm-ed-epi-row ${unlocked ? 'is-open' : 'is-locked'}`}>
                    <div className="gm-ed-epi-avatar">
                      <PixelPortrait
                        characterId={cid}
                        palette="original"
                        facing={1}
                        width={76}
                        height={76}
                        scale={0.94}
                        showFloor={false}
                      />
                    </div>
                    <div className="gm-ed-epi-info">
                      <div className="gm-ed-tr-head">
                        <span className="gm-ed-tr-name" style={{ color: unlocked ? '#f1d28a' : undefined }}>
                          {spec.name}
                        </span>
                        <span className={`gm-ed-tr-rarity ${unlocked ? 'is-gold' : ''}`}>
                          {unlocked ? '★ DESBLOQUEADO' : 'ARCADE'}
                        </span>
                      </div>
                      {unlocked && route ? (
                        <>
                          <div className="gm-ed-epi-title">{route.epilogue.title}</div>
                          {route.epilogue.endingImgSrc && (
                            <img
                              src={route.epilogue.endingImgSrc}
                              alt={route.epilogue.title}
                              className="gm-ed-media-img"
                            />
                          )}
                        </>
                      ) : (
                        <p className="gm-ed-tr-desc">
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
            <div className="gm-ed-media-grid">
              {CLASH_ARTWORK_PAIRS.map((pair) => {
                const nameA = CHARACTERS_DB[pair.a]?.name ?? pair.a;
                const nameB = CHARACTERS_DB[pair.b]?.name ?? pair.b;
                return (
                  <div key={`${pair.a}-${pair.b}`} className="gm-ed-media-card">
                    <img src={pair.src} alt={`${nameA} vs ${nameB}`} className="gm-ed-media-img" />
                    <div className="gm-ed-media-cap">
                      {nameA} VS {nameB}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'biomes' && (
            <div className="gm-ed-biomes-grid">
              {BIOMES_SHOWCASE.map((b, idx) => (
                <div key={b.theme} className="gm-ed-biome-card">
                  <div className="gm-biome-thumb">
                    {b.imgSrc ? (
                      <img src={b.imgSrc} alt={b.name} className="gm-ed-media-img" />
                    ) : (
                      <BiomeMiniCanvas theme={b.theme} />
                    )}
                    <span className="gm-ed-biome-idx">0{idx + 1}</span>
                  </div>
                  <div className="gm-ed-biome-meta">
                    <div className="gm-ed-tr-name">{b.name}</div>
                    <div className="gm-ed-tr-desc">{b.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
