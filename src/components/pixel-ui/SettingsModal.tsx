import React, { useEffect, useState } from 'react';
import type {
  ControlSettings,
  JumpButtonPlacement,
  MoveControlMode,
  PlayerPreferences,
  TouchDisplayMode,
  TouchScalePreset,
} from '../../types/game';
import { inputManager } from '../../engine/inputManager';
import { DEV_MODE_TAPS, DevModeRow } from './DevModeRow';
import { ReportCopy } from './ReportCopy';
import { SaveBackupRow } from './SaveBackupRow';
import { saveManager } from '../../engine/saveManager';
import { soundEngine } from '../../audio/soundEngine';
import { LANG, setLang, t, type Lang } from '../../i18n';
import { getFailures } from '../../platform/diagnostics';

export const TOUCH_SCALE_STEPS: Array<{ id: TouchScalePreset; label: string; mult: number }> = [
  { id: 'xs', label: '75% · PP', mult: 0.75 },
  { id: 'sm', label: '90% · P', mult: 0.9 },
  { id: 'md', label: '105% · M', mult: 1.05 },
  { id: 'lg', label: '122% · G', mult: 1.22 },
  { id: 'xl', label: '138% · GG', mult: 1.38 },
  { id: 'xxl', label: '155% · MAX', mult: 1.55 },
];

export function getTouchScaleMultiplier(preset: TouchScalePreset): number {
  return TOUCH_SCALE_STEPS.find((s) => s.id === preset)?.mult ?? 1.05;
}

const UI_SCALE_STEPS = [0.7, 0.8, 0.9, 1.0, 1.1, 1.2];
const OPACITY_STEPS = [0.35, 0.55, 0.75, 0.9, 1.0];
const DEADZONE_STEPS = [0.15, 0.22, 0.3, 0.38];
const VOLUME_STEPS = [0, 0.25, 0.5, 0.78, 1.0];

const VIS_OPTIONS: Array<{ id: TouchDisplayMode; label: string }> = [
  { id: 'auto', label: 'AUTO' },
  { id: 'show', label: t('SEMPRE') },
  { id: 'hide', label: t('OCULTAR') },
];

const MOVE_OPTIONS: Array<{ id: MoveControlMode; label: string }> = [
  { id: 'joystick', label: 'JOYSTICK 360°' },
  { id: 'pill', label: t('PÍLULA CLÁSSICA') },
];

const JUMP_PLACEMENT_OPTIONS: Array<{ id: JumpButtonPlacement; label: string }> = [
  { id: 'off', label: t('SÓ NO STICK') },
  { id: 'left', label: t('ESQUERDA') },
  { id: 'right', label: t('DIREITA') },
  { id: 'both', label: t('AMBOS') },
];

export type SettingsCategory = 'ui' | 'controls' | 'audio';

interface SettingsPanelsProps {
  activeCategory: SettingsCategory;
  onCategoryChange: (cat: SettingsCategory) => void;
  onSyncEngineFlags?: (lowFx: boolean, shake: boolean) => void;
  onLaunchCombatGuide?: () => void;
  /** Só fora da luta: trocar o idioma recarrega o jogo */
  showLanguage?: boolean;
}

const LANGUAGES: Array<{ id: Lang; label: string }> = [
  { id: 'pt', label: 'PORTUGUÊS' },
  { id: 'en', label: 'ENGLISH' },
];

export const SettingsPanels: React.FC<SettingsPanelsProps> = ({
  activeCategory,
  onCategoryChange,
  onSyncEngineFlags,
  onLaunchCombatGuide,
  showLanguage = false,
}) => {
  const [prefs, setPrefs] = useState<PlayerPreferences>(() => saveManager.getSave().preferences);
  const [controlSettings, setControlSettings] = useState<ControlSettings>(() =>
    inputManager.getSettings()
  );
  const [bgmOn, setBgmOn] = useState(() => soundEngine.isBgmEnabled());
  const [sfxMuted, setSfxMuted] = useState(() => soundEngine.isMuted());
  const [bgmVol, setBgmVol] = useState(() => soundEngine.getBgmVolume());
  const [sfxVol, setSfxVol] = useState(() => soundEngine.getSfxVolume());
  const [hapticsOn, setHapticsOn] = useState(() => soundEngine.isHapticsEnabled());
  const [fullscreenOn, setFullscreenOn] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const unsubSave = saveManager.subscribe((s) => setPrefs(s.preferences));
    const unsubCtrl = inputManager.subscribeSettings(setControlSettings);
    const onFs = () => setFullscreenOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      unsubSave();
      unsubCtrl();
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  const stepUiScale = (delta: -1 | 1) => {
    soundEngine.playUiClick();
    if (prefs.uiScale <= 0) {
      saveManager.updatePreferences({ uiScale: delta < 0 ? 0.85 : 1.05 });
      return;
    }
    let idx = UI_SCALE_STEPS.findIndex((v) => Math.abs(v - prefs.uiScale) < 0.04);
    if (idx < 0) {
      idx = UI_SCALE_STEPS.findIndex((v) => v >= prefs.uiScale);
      if (idx < 0) idx = UI_SCALE_STEPS.length - 1;
    }
    const nextIdx = Math.max(0, Math.min(UI_SCALE_STEPS.length - 1, idx + delta));
    saveManager.updatePreferences({ uiScale: UI_SCALE_STEPS[nextIdx] });
  };

  const setUiScaleAuto = () => {
    soundEngine.playUiClick();
    saveManager.updatePreferences({ uiScale: 0 });
  };

  const stepTouchScale = (delta: -1 | 1) => {
    soundEngine.playUiClick();
    const idx = Math.max(
      0,
      TOUCH_SCALE_STEPS.findIndex((s) => s.id === controlSettings.touchScale)
    );
    const nextIdx = Math.max(0, Math.min(TOUCH_SCALE_STEPS.length - 1, idx + delta));
    inputManager.updateSettings({ touchScale: TOUCH_SCALE_STEPS[nextIdx].id });
  };

  const cycleOpacity = () => {
    soundEngine.playUiClick();
    const curIdx = OPACITY_STEPS.findIndex(
      (v) => Math.abs(v - controlSettings.touchOpacity) < 0.08
    );
    const next = OPACITY_STEPS[(curIdx + 1 + OPACITY_STEPS.length) % OPACITY_STEPS.length];
    inputManager.updateSettings({ touchOpacity: next });
  };

  const cycleDeadzone = () => {
    soundEngine.playUiClick();
    const cur = controlSettings.gamepadDeadzone ?? 0.22;
    const curIdx = DEADZONE_STEPS.findIndex((v) => Math.abs(v - cur) < 0.04);
    const next = DEADZONE_STEPS[(curIdx + 1 + DEADZONE_STEPS.length) % DEADZONE_STEPS.length];
    inputManager.setDeadzone(next);
  };

  const cycleBgmVolume = () => {
    soundEngine.playUiClick();
    const curIdx = VOLUME_STEPS.findIndex((v) => Math.abs(v - bgmVol) < 0.09);
    const next = VOLUME_STEPS[(curIdx + 1 + VOLUME_STEPS.length) % VOLUME_STEPS.length];
    setBgmVol(soundEngine.setBgmVolume(next));
  };

  const cycleSfxVolume = () => {
    const curIdx = VOLUME_STEPS.findIndex((v) => Math.abs(v - sfxVol) < 0.09);
    const next = VOLUME_STEPS[(curIdx + 1 + VOLUME_STEPS.length) % VOLUME_STEPS.length];
    setSfxVol(soundEngine.setSfxVolume(next));
    soundEngine.playUiClick();
  };

  const toggleFullscreen = () => {
    soundEngine.playUiClick();
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Fallback silencioso em WebViews Android
    }
  };

  const curTouchScaleSpec =
    TOUCH_SCALE_STEPS.find((s) => s.id === controlSettings.touchScale) ?? TOUCH_SCALE_STEPS[2];
  const uiScaleLabel = prefs.uiScale <= 0 ? 'AUTO' : `${Math.round(prefs.uiScale * 100)}%`;

  return (
    <div className="gm-settings-panels">
      <div className="gm-settings-tabs" role="tablist" aria-label={t('Categorias de Configurações')}>
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'ui'}
          className={`gm-settings-tab ${activeCategory === 'ui' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playUiClick();
            onCategoryChange('ui');
          }}
        >
          {t('TELA & UI')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'controls'}
          className={`gm-settings-tab ${activeCategory === 'controls' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playUiClick();
            onCategoryChange('controls');
          }}
        >
          {t('CONTROLES')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'audio'}
          className={`gm-settings-tab ${activeCategory === 'audio' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playUiClick();
            onCategoryChange('audio');
          }}
        >
          {t('ÁUDIO')}
        </button>
      </div>

      <div className="gm-settings-scroll">
        {activeCategory === 'ui' && (
          <div className="gm-settings-list">
            {showLanguage && (
              <div className="gm-setting-row">
                <div className="gm-setting-copy">
                  <span className="gm-setting-label">IDIOMA / LANGUAGE</span>
                  <span className="gm-setting-desc">
                    {t('O jogo volta ao início; seu progresso fica salvo')}
                  </span>
                </div>
                <div className="gm-stepper-group">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      className={`gm-choice-btn ${LANG === lang.id ? 'is-selected' : ''}`}
                      aria-pressed={LANG === lang.id}
                      onClick={() => {
                        soundEngine.playUiClick();
                        if (LANG !== lang.id) setLang(lang.id);
                      }}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {showLanguage && <SaveBackupRow />}
            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('ESCALA DA INTERFACE')}</span>
                <span className="gm-setting-desc">
                  {t('Ajusta o tamanho de menus e HUD para celular ou tablet')}
                </span>
              </div>
              <div className="gm-stepper-group">
                <button
                  type="button"
                  className="gm-step-btn"
                  aria-label={t('Diminuir interface')}
                  onClick={() => stepUiScale(-1)}
                >
                  −
                </button>
                <button
                  type="button"
                  className={`gm-choice-btn tabular-nums ${prefs.uiScale <= 0 ? 'is-selected' : ''}`}
                  onClick={setUiScaleAuto}
                  title={t('Voltar para escala automática')}
                >
                  {uiScaleLabel}
                </button>
                <button
                  type="button"
                  className="gm-step-btn"
                  aria-label={t('Aumentar interface')}
                  onClick={() => stepUiScale(1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('FILTRO CRT (SCANLINES)')}</span>
                <span className="gm-setting-desc">{t('Linhas retrô sutis sobre o palco')}</span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${prefs.crtEnabled ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  saveManager.updatePreferences({ crtEnabled: !prefs.crtEnabled });
                }}
              >
                {prefs.crtEnabled ? t('LIGADO') : t('DESLIGADO')}
              </button>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('MODO LEVE (BATERIA)')}</span>
                <span className="gm-setting-desc">
                  {t('Desliga sombras, brilhos e partículas extras para maior fluidez')}
                </span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${prefs.lowFxMode ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  const next = !prefs.lowFxMode;
                  saveManager.updatePreferences({ lowFxMode: next });
                  onSyncEngineFlags?.(next, prefs.screenShakeEnabled);
                }}
              >
                {prefs.lowFxMode ? t('ATIVADO') : 'NORMAL'}
              </button>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('TREMOR DE IMPACTO (SHAKE)')}</span>
                <span className="gm-setting-desc">{t('Vibração de câmera em golpes pesados')}</span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${prefs.screenShakeEnabled ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  const next = !prefs.screenShakeEnabled;
                  saveManager.updatePreferences({ screenShakeEnabled: next });
                  onSyncEngineFlags?.(prefs.lowFxMode, next);
                }}
              >
                {prefs.screenShakeEnabled ? t('LIGADO') : t('DESLIGADO')}
              </button>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('TELA CHEIA')}</span>
                <span className="gm-setting-desc">{t('Oculta barras do navegador quando suportado')}</span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${fullscreenOn ? 'is-selected' : ''}`}
                onClick={toggleFullscreen}
              >
                {fullscreenOn ? t('ATIVADO') : t('DESATIVADO')}
              </button>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('PAINEL DE DESEMPENHO')}</span>
                <span className="gm-setting-desc">
                  {t('Mostra na luta os quadros por segundo e o uso de memória')}
                </span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${prefs.perfPanel ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  saveManager.updatePreferences({ perfPanel: !prefs.perfPanel });
                }}
              >
                {prefs.perfPanel ? t('LIGADO') : t('DESLIGADO')}
              </button>
            </div>

            <div className="gm-setting-row is-wrap">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('RELATÓRIO DO JOGO')}</span>
                <span className="gm-setting-desc">
                  {t`Falhas anotadas: ${getFailures().length}. Fica só neste aparelho, sem dados pessoais`}
                </span>
              </div>
              <ReportCopy buttonClass="gm-choice-btn" showText />
            </div>
          </div>
        )}

        {activeCategory === 'controls' && (
          <div className="gm-settings-list">
            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('ESTILO DE MOVIMENTO')}</span>
                <span className="gm-setting-desc">
                  {t('Joystick analógico 360° (padrão) ou pílula deslizante clássica')}
                </span>
              </div>
              <div className="gm-segmented">
                {MOVE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`gm-choice-btn ${
                      controlSettings.moveControlMode === opt.id ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      const patch: Partial<ControlSettings> = { moveControlMode: opt.id };
                      if (opt.id === 'pill' && controlSettings.jumpButtonPlacement === 'off') {
                        patch.jumpButtonPlacement = 'left';
                      }
                      inputManager.updateSettings(patch);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('PULO NO JOYSTICK (↑)')}</span>
                <span className="gm-setting-desc">
                  {t('Empurrar o analógico para cima dispara pulo e Air Tech')}
                </span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${controlSettings.joystickUpJump ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  const next = !controlSettings.joystickUpJump;
                  const patch: Partial<ControlSettings> = { joystickUpJump: next };
                  if (!next && controlSettings.jumpButtonPlacement === 'off') {
                    patch.jumpButtonPlacement = 'right';
                  }
                  inputManager.updateSettings(patch);
                }}
              >
                {controlSettings.joystickUpJump ? t('LIGADO') : t('DESLIGADO')}
              </button>
            </div>

            <div className="gm-setting-row is-wrap">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('BOTÃO DE PULO DEDICADO')}</span>
                <span className="gm-setting-desc">
                  {t('Escolha onde o botão PULO aparece (esquerda, direita, ambos ou só no stick)')}
                </span>
              </div>
              <div className="gm-segmented">
                {JUMP_PLACEMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`gm-choice-btn ${
                      controlSettings.jumpButtonPlacement === opt.id ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      const patch: Partial<ControlSettings> = { jumpButtonPlacement: opt.id };
                      if (opt.id === 'off') {
                        patch.moveControlMode = 'joystick';
                        patch.joystickUpJump = true;
                      }
                      inputManager.updateSettings(patch);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('ESCALA DOS BOTÕES TOUCH')}</span>
                <span className="gm-setting-desc">
                  {t('Aumente ou diminua joystick e golpes (de 75% até 155%)')}
                </span>
              </div>
              <div className="gm-stepper-group">
                <button
                  type="button"
                  className="gm-step-btn"
                  aria-label={t('Diminuir botões touch')}
                  onClick={() => stepTouchScale(-1)}
                >
                  −
                </button>
                <span className="gm-step-readout tabular-nums">{curTouchScaleSpec.label}</span>
                <button
                  type="button"
                  className="gm-step-btn"
                  aria-label={t('Aumentar botões touch')}
                  onClick={() => stepTouchScale(1)}
                >
                  +
                </button>
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('OPACIDADE & LADOS')}</span>
                <span className="gm-setting-desc">{t('Transparência dos controles e modo canhoto')}</span>
              </div>
              <div className="gm-segmented">
                <button
                  type="button"
                  className="gm-choice-btn is-selected tabular-nums"
                  onClick={cycleOpacity}
                >
                  OPAC: {Math.round(controlSettings.touchOpacity * 100)}%
                </button>
                <button
                  type="button"
                  className={`gm-choice-btn ${controlSettings.flipTouchSides ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    inputManager.updateSettings({ flipTouchSides: !controlSettings.flipTouchSides });
                  }}
                >
                  {controlSettings.flipTouchSides ? t('CANHOTO') : t('DESTRO')}
                </button>
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('EXIBIR TOUCH & DEADZONE')}</span>
                <span className="gm-setting-desc">{t('Visibilidade na tela e zona morta do analógico')}</span>
              </div>
              <div className="gm-segmented">
                {VIS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`gm-choice-btn ${
                      controlSettings.touchVisibility === opt.id ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      inputManager.updateSettings({ touchVisibility: opt.id });
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="gm-choice-btn tabular-nums"
                  onClick={cycleDeadzone}
                >
                  DZ {Math.round((controlSettings.gamepadDeadzone ?? 0.22) * 100)}%
                </button>
              </div>
            </div>

            {onLaunchCombatGuide && (
              <div className="gm-setting-row">
                <div className="gm-setting-copy">
                  <span className="gm-setting-label">{t('GUIA INTERATIVO DE COMBATE')}</span>
                  <span className="gm-setting-desc">{t('Rever tutorial de Combo, Parry e Agarrão')}</span>
                </div>
                <button
                  type="button"
                  className="gm-choice-btn is-selected"
                  onClick={onLaunchCombatGuide}
                >
                  {t('★ ABRIR GUIA')}
                </button>
              </div>
            )}
          </div>
        )}

        {activeCategory === 'audio' && (
          <div className="gm-settings-list">
            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('MÚSICA (BGM)')}</span>
                <span className="gm-setting-desc">{t('Trilha sonora dos menus e arenas')}</span>
              </div>
              <div className="gm-segmented">
                <button
                  type="button"
                  className={`gm-choice-btn ${bgmOn ? 'is-selected' : ''}`}
                  onClick={() => setBgmOn(soundEngine.toggleBgm())}
                >
                  {bgmOn ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  className="gm-choice-btn is-selected tabular-nums"
                  onClick={cycleBgmVolume}
                >
                  VOL {Math.round(bgmVol * 100)}%
                </button>
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('EFEITOS & VOZES (SFX)')}</span>
                <span className="gm-setting-desc">{t('Golpes, parry, especiais e narrador')}</span>
              </div>
              <div className="gm-segmented">
                <button
                  type="button"
                  className={`gm-choice-btn ${!sfxMuted ? 'is-selected' : ''}`}
                  onClick={() => setSfxMuted(soundEngine.toggleMute())}
                >
                  {sfxMuted ? 'OFF' : 'ON'}
                </button>
                <button
                  type="button"
                  className="gm-choice-btn is-selected tabular-nums"
                  onClick={cycleSfxVolume}
                >
                  VOL {Math.round(sfxVol * 100)}%
                </button>
              </div>
            </div>

            <div className="gm-setting-row">
              <div className="gm-setting-copy">
                <span className="gm-setting-label">{t('VIBRAÇÃO (HÁPTICO)')}</span>
                <span className="gm-setting-desc">{t('Resposta tátil em impactos e controles')}</span>
              </div>
              <button
                type="button"
                className={`gm-choice-btn ${hapticsOn ? 'is-selected' : ''}`}
                onClick={() => setHapticsOn(soundEngine.toggleHaptics())}
              >
                {hapticsOn ? t('LIGADO') : t('DESLIGADO')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface SettingsModalProps {
  open: boolean;
  initialCategory?: SettingsCategory;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialCategory = 'ui',
  onClose,
}) => {
  const [category, setCategory] = useState<SettingsCategory>(initialCategory);
  const [titleTaps, setTitleTaps] = useState(0);

  useEffect(() => {
    setTitleTaps(0);
    if (!open) return;
    setCategory(initialCategory);
  }, [open, initialCategory]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'back' || act === 'pause') {
        soundEngine.playUiClick();
        onClose();
      } else if (act === 'tabPrev') {
        soundEngine.playUiClick();
        setCategory((c) => (c === 'ui' ? 'audio' : c === 'controls' ? 'ui' : 'controls'));
      } else if (act === 'tabNext') {
        soundEngine.playUiClick();
        setCategory((c) => (c === 'ui' ? 'controls' : c === 'controls' ? 'audio' : 'ui'));
      }
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubPad();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="gm-settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('Configurações do Jogo')}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          soundEngine.playUiClick();
          onClose();
        }
      }}
    >
      <div className="gm-settings-sheet">
        <div className="gm-settings-header">
          <div className="gm-settings-title-block" onClick={() => setTitleTaps((n) => n + 1)}>
            <h2 className="gm-settings-title">{t('CONFIGURAÇÕES')}</h2>
            <div className="gm-settings-hairline" aria-hidden="true" />
          </div>
          <button
            type="button"
            className="gm-settings-close-btn"
            aria-label={t('Fechar configurações')}
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
          >
            ✕
          </button>
        </div>

        <DevModeRow asking={titleTaps >= DEV_MODE_TAPS} />
        <SettingsPanels activeCategory={category} onCategoryChange={setCategory} showLanguage />

        <div className="gm-settings-footer">
          <button
            type="button"
            className="gm-settings-done-btn"
            onClick={() => {
              soundEngine.playUiConfirm();
              onClose();
            }}
          >
            {t('CONCLUIR')}
          </button>
        </div>
      </div>
    </div>
  );
};
