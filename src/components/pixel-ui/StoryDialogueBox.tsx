import React, { useEffect, useRef, useState } from 'react';
import type { ArenaTheme, CharacterId, PaletteId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import type { ArcadeDialogueLine } from '../../data/arcadeStory';
import { getArcadeRoute } from '../../data/arcadeStory';
import { PixelArenaRenderer } from '../../renderer/pixelArenaRenderer';
import { PixelPortrait } from './PixelPortrait';
import { GothicBannerCrest, GothicDivider, GothicGem, GothicHexButton, GothicPanel } from './GothicChrome';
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

const BIOME_BG_MAP: Partial<Record<ArenaTheme, string>> = {
  gothic_castle: './backgrounds/gothic_castle.jpg',
  gothic_jungle: './backgrounds/gothic_jungle.jpg',
  gothic_oasis: './backgrounds/gothic_oasis.jpg',
};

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
    <div className="gm-story-screen" onClick={advanceDialogue} role="dialog" aria-label={stageTitle}>
      <BiomePreviewCanvas theme={theme} className="gm-story-bg-canvas" />
      <div className="gm-story-scrim" aria-hidden="true" />

      <div className="gm-story-layout" onClick={(e) => e.stopPropagation()}>
        <div className="gm-story-header">
          <GothicBannerCrest
            title={`MODO ARCADE · LUTA ${stageNum}/${totalStages}`}
            subtitle={`${stageTitle} · ${routeTagline}`}
            size="header"
          />
        </div>

        <div className="gm-story-portraits">
          <div className={`gm-story-fighter ${isP1Speaking ? 'is-speaking' : 'is-dim'}`}>
            <PixelPortrait
              characterId={p1Id}
              palette={p1Palette}
              facing={1}
              width={132}
              height={132}
              scale={1.45}
              showFloor={false}
            />
          </div>
          <div className={`gm-story-fighter ${!isP1Speaking ? 'is-speaking' : 'is-dim'}`}>
            <PixelPortrait
              characterId={opponentId}
              palette="original"
              facing={-1}
              width={132}
              height={132}
              scale={1.45}
              showFloor={false}
            />
          </div>
        </div>

        <GothicPanel className="gm-dialogue-box" cornerSize={22} showCenterGems={false}>
          <div className="gm-dialogue-head">
            <span
              className="gm-dialogue-speaker font-arcade"
              style={{ color: speakerSpec.primaryColor }}
            >
              <GothicGem color={isP1Speaking ? 'amethyst' : 'gold'} size={10} />
              {speakerSpec.name}
            </span>
            <span className="gm-dialogue-step font-arcade tabular-nums">
              {lineIdx + 1}/{Math.max(1, dialogue.length)}
            </span>
          </div>

          <p className="gm-dialogue-text font-pixel">
            {currentLine?.text ?? 'Prepare-se para o confronto.'}
          </p>

          <GothicDivider />

          <div className="gm-dialogue-actions">
            <GothicHexButton
              variant="obsidian"
              size="sm"
              onClick={() => {
                soundEngine.playUiClick();
                onComplete();
              }}
            >
              PULAR
            </GothicHexButton>
            <GothicHexButton variant="gold" size="sm" onClick={advanceDialogue}>
              {isFinalLine ? 'LUTAR! ⚔' : 'PRÓXIMO ▶'}
            </GothicHexButton>
          </div>
        </GothicPanel>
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
    <div className="gm-epilogue-screen" role="dialog" aria-label={route.epilogue.title}>
      {bgUrl ? (
        <div
          className="gm-epilogue-bg-img"
          style={{ backgroundImage: `url(${bgUrl})` }}
          aria-hidden="true"
        />
      ) : (
        <BiomePreviewCanvas theme={route.epilogue.biome} className="gm-story-bg-canvas" />
      )}
      <div className="gm-story-scrim" aria-hidden="true" />

      <div className="gm-epilogue-layout">
        <GothicBannerCrest
          title="EPÍLOGO DESBLOQUEADO"
          subtitle={route.epilogue.subtitle}
          size="header"
        />

        <GothicPanel className="gm-epilogue-card" cornerSize={26}>
          <div className="gm-epilogue-grid">
            <div className="gm-epilogue-portrait">
              <PixelPortrait
                characterId={fighterId}
                palette={palette}
                facing={1}
                width={140}
                height={140}
                scale={1.55}
                showFloor={false}
              />
              <span className="gm-epilogue-name font-arcade" style={{ color: spec.primaryColor }}>
                {spec.name}
              </span>
            </div>

            <div className="gm-epilogue-copy">
              <h2 className="gm-epilogue-title font-arcade">{route.epilogue.title}</h2>
              {route.epilogue.endingImgSrc && (
                <img
                  src={route.epilogue.endingImgSrc}
                  alt={route.epilogue.title}
                  className="gm-media-img"
                  style={{ width: '100%', maxHeight: '38cqh', objectFit: 'cover', borderRadius: 4 }}
                />
              )}
              <div className="gm-epilogue-reward font-arcade">
                ★ FINAL DE {spec.shortCode} SALVO NA GALERIA!
              </div>
            </div>
          </div>

          <GothicDivider />

          <div className="goth-modal-actions">
            <GothicHexButton
              variant="amethyst"
              size="md"
              className={focusIdx === 0 ? 'is-nav-focused' : ''}
              onClick={() => {
                soundEngine.playUiConfirm();
                onOpenGallery();
              }}
            >
              GALERIA &amp; TROFÉUS
            </GothicHexButton>
            <GothicHexButton
              variant="gold"
              size="md"
              className={focusIdx === 1 ? 'is-nav-focused' : ''}
              onClick={() => {
                soundEngine.playUiClick();
                onBackToTitle();
              }}
            >
              VOLTAR AO TÍTULO
            </GothicHexButton>
          </div>
        </GothicPanel>
      </div>
    </div>
  );
};
