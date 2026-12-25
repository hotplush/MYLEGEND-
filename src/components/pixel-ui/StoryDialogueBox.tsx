import React, { useEffect, useRef, useState } from 'react';
import type { ArenaTheme, CharacterId, PaletteId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import type { ArcadeDialogueLine } from '../../data/arcadeStory';
import { getArcadeRoute } from '../../data/arcadeStory';
import { getExpressionSrc } from '../../data/fighterExpressions';
import { PixelPortrait } from './PixelPortrait';
import { soundEngine } from '../../audio/soundEngine';
import { inputManager } from '../../engine/inputManager';
import { t } from '../../i18n';

interface StoryDialogueBoxProps {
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

const BiomeBackdrop: React.FC<{ theme: ArenaTheme; className?: string }> = ({
  theme,
  className = '',
}) => <img src={`./backgrounds/${theme}.jpg`} alt="" className={className} aria-hidden="true" />;

/** Cena de conversa: retrato grande de quem fala, placa com o nome e caixa escura sobre a arena. */
export const StoryDialogueBox: React.FC<StoryDialogueBoxProps> = ({
  stageTitle,
  theme,
  p1Id,
  opponentId,
  p1Palette,
  dialogue,
  onComplete,
}) => {
  const [lineIdx, setLineIdx] = useState(0);

  const line = dialogue[lineIdx];
  const isFinalLine = lineIdx >= dialogue.length - 1;
  const isP1Speaking = line.speaker === 'p1';
  const speakerId = isP1Speaking ? p1Id : opponentId;
  const speaker = CHARACTERS_DB[speakerId];
  const portraitSrc = getExpressionSrc(speakerId, line.expression ?? 'calmo');

  // Os próximos retratos já ficam prontos, sem piscar na troca de fala
  useEffect(() => {
    for (const l of dialogue) {
      const src = getExpressionSrc(l.speaker === 'p1' ? p1Id : opponentId, l.expression ?? 'calmo');
      if (src) new Image().src = src;
    }
  }, [dialogue, p1Id, opponentId]);

  const advance = () => {
    if (isFinalLine) {
      soundEngine.playUiConfirm();
      onComplete();
    } else {
      soundEngine.playUiClick();
      setLineIdx(lineIdx + 1);
    }
  };

  const skip = () => {
    soundEngine.playUiClick();
    onComplete();
  };

  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  const skipRef = useRef(skip);
  skipRef.current = skip;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        // Tecla segurada desde a tela anterior não pula a fala
        if (!e.repeat) advanceRef.current();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        skipRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubGamepad = inputManager.subscribeMenuGamepad((action) => {
      if (action === 'confirm') advanceRef.current();
      else if (action === 'back' || action === 'pause') skipRef.current();
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubGamepad();
    };
  }, []);

  return (
    <div
      className={`gm-talk ${isP1Speaking ? '' : 'is-right'}`}
      style={{ '--speaker': speaker.primaryColor } as React.CSSProperties}
      onClick={advance}
      role="dialog"
      aria-label={stageTitle}
    >
      <img src={BIOME_BG_MAP[theme]} alt="" aria-hidden="true" className="gm-talk-bg" />
      <div className="gm-talk-scrim" aria-hidden="true" />

      <header className="gm-talk-bar is-top">
        <span>{stageTitle}</span>
        <button
          type="button"
          className="gm-talk-skip"
          onClick={(e) => {
            e.stopPropagation();
            skip();
          }}
        >
          {t('PULAR')}
        </button>
      </header>

      <div key={lineIdx} className="gm-talk-portrait" aria-hidden="true">
        {portraitSrc ? (
          <img src={portraitSrc} alt="" draggable={false} />
        ) : (
          <PixelPortrait
            characterId={speakerId}
            palette={isP1Speaking ? p1Palette : 'original'}
            facing={1}
            width={300}
            height={300}
            scale={5}
            showFloor={false}
          />
        )}
      </div>

      <section className="gm-talk-box" aria-live="polite">
        <div className="gm-talk-plate">
          <strong>{speaker.name}</strong>
          <span>{speaker.title}</span>
        </div>
        <p>{line.text}</p>
        <span className="gm-talk-next">{isFinalLine ? t('LUTAR') : t('PRÓXIMO ›')}</span>
      </section>

      <div className="gm-talk-bar is-bottom" aria-hidden="true" />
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
        <BiomeBackdrop theme={route.epilogue.biome} className="gm-ed-story-bg" />
      )}
      <div className="gm-ed-story-scrim is-epilogue" aria-hidden="true" />

      <div className="gm-ed-epi-shell">
        <header className="gm-ed-epi-header">
          <div className="gm-ed-epi-kicker">{route.epilogue.subtitle}</div>
          <h1 className="gm-ed-epi-heading">{t('EPÍLOGO DESBLOQUEADO')}</h1>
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
                {t('Final de')} {formatTitleCase(spec.shortCode)} {t('salvo na Galeria')}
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
            {t('GALERIA & TROFÉUS')}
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
            {t('VOLTAR AO TÍTULO')}
          </button>
        </footer>
      </div>
    </div>
  );
};
