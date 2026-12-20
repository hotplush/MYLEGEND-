import React, { useEffect, useRef, useState } from 'react';
import type { ArenaTheme, CharacterId, PaletteId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import type { ArcadeDialogueLine } from '../../data/arcadeStory';
import { getArcadeRoute } from '../../data/arcadeStory';
import { PixelArenaRenderer } from '../../renderer/pixelArenaRenderer';
import { PixelPortrait } from './PixelPortrait';
import { soundEngine } from '../../audio/soundEngine';
import { inputManager } from '../../engine/inputManager';

interface StoryDialogueBoxProps {
  routeTagline: string;
  stageNum: number;
  totalStages: number;
  stageTitle: string;
  theme: ArenaTheme;
  p1Id: CharacterId;
  opponentId: CharacterId;
  p1Palette: PaletteId;
  dialogue: ArcadeDialogueLine[];
  onComplete: () => void;
}

const BIOME_BG_MAP: Record<ArenaTheme, string> = {
  gothic_castle: './backgrounds/gothic_castle.jpg',
  gothic_jungle: './backgrounds/gothic_jungle.jpg',
  gothic_oasis: './backgrounds/gothic_oasis.jpg',
  crimson_citadel: './backgrounds/crimson_citadel.jpg',
  crystal_cavern: './backgrounds/crystal_cavern.jpg',
  sunset_abyss: './backgrounds/sunset_abyss.jpg',
  enchanted_igapo: './backgrounds/enchanted_igapo.jpg',
};

function formatTitleCase(text: string): string {
  const lower = text.toLocaleLowerCase('pt-BR');
  return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
}

const BiomePreviewCanvas: React.FC<{ theme: ArenaTheme; className?: string }> = ({
  theme,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const renderer = new PixelArenaRenderer();
    ctx.imageSmoothingEnabled = false;
    renderer.renderBackground(ctx, 0, 0.016, theme, [], 0);
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={360}
      className={className}
      aria-hidden="true"
    />
  );
};

export const StoryDialogueBox: React.FC<StoryDialogueBoxProps> = ({
  routeTagline,
  stageNum,
  totalStages,
  stageTitle,
  theme,
  p1Id,
  opponentId,
  p1Palette,
  dialogue,
  onComplete,
}) => {
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    setLineIdx(0);
  }, [stageNum, p1Id, opponentId]);

  const p1Spec = CHARACTERS_DB[p1Id];
  const oppSpec = CHARACTERS_DB[opponentId];
  const currentLine = dialogue[Math.min(lineIdx, Math.max(0, dialogue.length - 1))];
  const isFinalLine = lineIdx >= dialogue.length - 1;
  const isP1Speaking = !currentLine || currentLine.speaker === 'p1';
  const speakerSpec = isP1Speaking ? p1Spec : oppSpec;
  const bgUrl = BIOME_BG_MAP[theme];

  const advanceDialogue = () => {
    if (isFinalLine) {
      soundEngine.playUiConfirm();
      onComplete();
    } else {
      soundEngine.playUiClick();
      setLineIdx((idx) => Math.min(dialogue.length - 1, idx + 1));
    }
  };

  const advanceRef = useRef(advanceDialogue);
  advanceRef.current = advanceDialogue;
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        advanceRef.current();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        completeRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubGamepad = inputManager.subscribeMenuGamepad((action) => {
      if (action === 'confirm') {
        advanceRef.current();
      } else if (action === 'back' || action === 'pause') {
        soundEngine.playUiClick();
        completeRef.current();
      }
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubGamepad();
    };
  }, []);

  return (
    <div className="gm-ed-story-screen" onClick={advanceDialogue} role="dialog" aria-label={stageTitle}>
      {bgUrl ? (
        <img src={bgUrl} alt="" aria-hidden="true" className="gm-ed-story-bg" />
      ) : (
        <BiomePreviewCanvas theme={theme} className="gm-ed-story-bg" />
      )}
      <div className="gm-ed-story-scrim" aria-hidden="true" />

      <div className="gm-ed-story-shell" onClick={(e) => e.stopPropagation()}>
        <header className="gm-ed-epi-header">
          <div className="gm-ed-epi-kicker">
            MODO ARCADE · LUTA {stageNum}/{totalStages}
          </div>
          <h1 className="gm-ed-epi-heading is-story">{stageTitle}</h1>
          <div className="gm-ed-epi-sub">{routeTagline}</div>
        </header>

        <div className="gm-story-portraits">
          <div className={`gm-story-fighter ${isP1Speaking ? 'is-speaking' : 'is-dim'}`}>
            <PixelPortrait
              characterId={p1Id}
              palette={p1Palette}
              facing={1}
              width={148}
              height={148}
              scale={1.6}
              showFloor={false}
            />
          </div>
          <div className={`gm-story-fighter ${!isP1Speaking ? 'is-speaking' : 'is-dim'}`}>
            <PixelPortrait
              characterId={opponentId}
              palette="original"
              facing={-1}
              width={148}
              height={148}
              scale={1.6}
              showFloor={false}
            />
          </div>
        </div>

        <div className="gm-ed-dialogue-band">
          <div className="gm-ed-dialogue-head">
            <span className="gm-ed-dialogue-speaker" style={{ color: speakerSpec.primaryColor }}>
              <span className="gm-ed-tr-dia is-open" aria-hidden="true" />
              {speakerSpec.name}
            </span>
            <span className="gm-ed-dialogue-step tabular-nums">
              {lineIdx + 1}/{Math.max(1, dialogue.length)}
            </span>
          </div>

          <p className="gm-ed-dialogue-text">
            {currentLine?.text ?? 'Prepare-se para o confronto.'}
          </p>

          <div className="gm-ed-dialogue-actions">
            <button
              type="button"
              className="gm-outcome-ghost-cta"
              onClick={() => {
                soundEngine.playUiClick();
                onComplete();
              }}
            >
              PULAR
            </button>
            <button
              type="button"
              className="gm-outcome-primary-cta is-compact"
              onClick={advanceDialogue}
            >
              {isFinalLine ? 'LUTAR' : 'PRÓXIMO ›'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ArcadeEpilogueOverlayProps {
  fighterId: CharacterId;
  palette: PaletteId;
  onBackToTitle: () => void;
  onOpenGallery: () => void;
}

export const ArcadeEpilogueOverlay: React.FC<ArcadeEpilogueOverlayProps> = ({
  fighterId,
  palette,
  onBackToTitle,
  onOpenGallery,
}) => {
  const route = getArcadeRoute(fighterId);
  const spec = CHARACTERS_DB[fighterId];
  const bgUrl = BIOME_BG_MAP[route.epilogue.biome];
  const [focusIdx, setFocusIdx] = useState<0 | 1>(0);
  const focusRef = useRef<0 | 1>(0);
  focusRef.current = focusIdx;
  const openGalleryRef = useRef(onOpenGallery);
  openGalleryRef.current = onOpenGallery;
  const backRef = useRef(onBackToTitle);
  backRef.current = onBackToTitle;

  useEffect(() => {
    const toggleFocus = () => {
      soundEngine.playUiClick();
      setFocusIdx((prev) => (prev === 0 ? 1 : 0));
    };

    const confirmFocused = () => {
      if (focusRef.current === 0) {
        soundEngine.playUiConfirm();
        openGalleryRef.current();
      } else {
        soundEngine.playUiClick();
        backRef.current();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS'
      ) {
        e.preventDefault();
        toggleFocus();
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        confirmFocused();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        backRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const unsubGamepad = inputManager.subscribeMenuGamepad((action) => {
      if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
        toggleFocus();
      } else if (action === 'confirm') {
        confirmFocused();
      } else if (action === 'back' || action === 'pause') {
        soundEngine.playUiClick();
        backRef.current();
      }
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubGamepad();
    };
  }, []);

  return (
    <div className="gm-ed-epilogue-screen" role="dialog" aria-modal="true" aria-label={route.epilogue.title}>
      {bgUrl ? (
        <img src={bgUrl} alt="" aria-hidden="true" className="gm-ed-story-bg" />
      ) : (
        <BiomePreviewCanvas theme={route.epilogue.biome} className="gm-ed-story-bg" />
      )}
      <div className="gm-ed-story-scrim is-epilogue" aria-hidden="true" />

      <div className="gm-ed-epi-shell">
        <header className="gm-ed-epi-header">
          <div className="gm-ed-epi-kicker">{route.epilogue.subtitle}</div>
          <h1 className="gm-ed-epi-heading">EPÍLOGO DESBLOQUEADO</h1>
          <div className="gm-outcome-rule gm-ed-epi-rule" aria-hidden="true">
            <span />
            <div className="gm-outcome-gem" />
            <span />
          </div>
        </header>

        <section className="gm-ed-epi-showcase" aria-label={route.epilogue.title}>
          <div
            className="gm-ed-epi-champ"
            style={{ '--champ-accent': spec.primaryColor } as React.CSSProperties}
          >
            <div className="gm-ed-epi-medallion">
              <PixelPortrait
                characterId={fighterId}
                palette={palette}
                facing={1}
                width={160}
                height={160}
                scale={1.65}
                showFloor={false}
              />
            </div>
            <div className="gm-ed-epi-champ-name">{spec.name}</div>
            <div className="gm-ed-epi-champ-title">{formatTitleCase(spec.title)}</div>
          </div>

          <div className="gm-ed-epi-art-col">
            <div className="gm-ed-epi-art-head">
              <h2 className="gm-ed-epi-art-title">{route.epilogue.title}</h2>
              <span className="gm-ed-epi-saved">
                <span className="gm-ed-tr-dia is-open" aria-hidden="true" />
                Final de {formatTitleCase(spec.shortCode)} salvo na Galeria
              </span>
            </div>

            {route.epilogue.endingImgSrc && (
              <div className="gm-ed-epi-art-frame">
                <img
                  src={route.epilogue.endingImgSrc}
                  alt={route.epilogue.title}
                  className="gm-ed-epi-art-img"
                />
              </div>
            )}
          </div>
        </section>

        <footer className="gm-outcome-actions gm-ed-epi-actions">
          <button
            type="button"
            className={`gm-outcome-primary-cta ${focusIdx === 0 ? 'is-focused' : ''}`}
            onMouseEnter={() => setFocusIdx(0)}
            onClick={() => {
              soundEngine.playUiConfirm();
              onOpenGallery();
            }}
          >
            GALERIA &amp; TROFÉUS
          </button>
          <button
            type="button"
            className={`gm-outcome-ghost-cta ${focusIdx === 1 ? 'is-focused' : ''}`}
            onMouseEnter={() => setFocusIdx(1)}
            onClick={() => {
              soundEngine.playUiClick();
              onBackToTitle();
            }}
          >
            VOLTAR AO TÍTULO
          </button>
        </footer>
      </div>
    </div>
  );
};
