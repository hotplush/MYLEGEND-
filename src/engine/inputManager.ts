import type { ControlSettings, InputDeviceType, SavedGamepadMap } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { saveManager } from './saveManager';
import { t } from '../i18n';

export type GamepadButtonMap = SavedGamepadMap;

export interface GamepadCombatFrame {
  connected: boolean;
  anyInput: boolean;
  moveX: number;
  jumpPressed: boolean;
  attackPressed: boolean;
  attackHeld: boolean;
  dashPressed: boolean;
  blockHeld: boolean;
  downHeld: boolean;
  throwPressed: boolean;
  special1Pressed: boolean;
  special2Pressed: boolean;
  special3Pressed: boolean;
  pausePressed: boolean;
}

export type MenuNavAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back'
  | 'tabPrev'
  | 'tabNext'
  | 'altAction'
  | 'random'
  | 'pause';

export interface DeviceHints {
  jump: string;
  attack: string;
  charge: string;
  dash: string;
  block: string;
  throwKey: string;
  sp1: string;
  sp2: string;
  sp3: string;
  confirm: string;
  back: string;
  tabSwitch: string;
  controlsStrip: string;
}

interface GamepadHapticActuatorLike {
  playEffect?: (
    type: string,
    params: {
      startDelay?: number;
      duration: number;
      weakMagnitude: number;
      strongMagnitude: number;
    }
  ) => Promise<unknown>;
}

interface PrevPadState {
  jump: boolean;
  attack: boolean;
  dash: boolean;
  throwBtn: boolean;
  special1: boolean;
  special2: boolean;
  special3: boolean;
  pause: boolean;
}

function makeEmptyPrev(): PrevPadState {
  return {
    jump: false,
    attack: false,
    dash: false,
    throwBtn: false,
    special1: false,
    special2: false,
    special3: false,
    pause: false,
  };
}

function loadInitialDevice(): InputDeviceType {
  if (typeof window === 'undefined') return 'keyboard';
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return hasTouch ? 'touch' : 'keyboard';
}

class UnifiedInputManager {
  private activeDevice: InputDeviceType = loadInitialDevice();
  private settings: ControlSettings = { ...saveManager.getSave().preferences.controlSettings };
  private deadzone = this.settings.gamepadDeadzone ?? 0.22;
  private gamepadMap: GamepadButtonMap = { ...saveManager.getSave().preferences.gamepadMap };

  private deviceListeners = new Set<(dev: InputDeviceType) => void>();
  private settingsListeners = new Set<(cfg: ControlSettings) => void>();

  private prevCombatState: PrevPadState[] = [0, 1, 2, 3].map(makeEmptyPrev);
  private prevMenuButtons = new Map<string, boolean>();
  private lastDirNavTime = 0;

  private globalListenersAttached = false;

  constructor() {
    this.attachGlobalDetectors();
  }

  private attachGlobalDetectors(): void {
    if (this.globalListenersAttached || typeof window === 'undefined') return;
    this.globalListenersAttached = true;

    window.addEventListener(
      'keydown',
      () => {
        this.setActiveDevice('keyboard');
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e: PointerEvent) => {
        if (e.pointerType === 'touch') {
          this.setActiveDevice('touch');
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'gamepadconnected',
      () => {
        this.setActiveDevice('gamepad');
      },
      { passive: true }
    );
  }

  public getActiveDevice(): InputDeviceType {
    return this.activeDevice;
  }

  public setActiveDevice(next: InputDeviceType): void {
    if (this.activeDevice === next) return;
    this.activeDevice = next;
    for (const cb of this.deviceListeners) {
      cb(next);
    }
  }

  public subscribeDevice(cb: (dev: InputDeviceType) => void): () => void {
    this.deviceListeners.add(cb);
    return () => {
      this.deviceListeners.delete(cb);
    };
  }

  public getSettings(): ControlSettings {
    return this.settings;
  }

  public updateSettings(patch: Partial<ControlSettings>): ControlSettings {
    this.settings = saveManager.updateControlSettings(patch);
    this.deadzone = this.settings.gamepadDeadzone ?? this.deadzone;
    for (const cb of this.settingsListeners) {
      cb(this.settings);
    }
    return this.settings;
  }

  public subscribeSettings(cb: (cfg: ControlSettings) => void): () => void {
    this.settingsListeners.add(cb);
    return () => {
      this.settingsListeners.delete(cb);
    };
  }

  public setDeadzone(value: number): void {
    const clean = Math.round(Math.max(0.1, Math.min(0.45, value)) * 100) / 100;
    this.deadzone = clean;
    this.updateSettings({ gamepadDeadzone: clean });
  }

  public getDeadzone(): number {
    return this.deadzone;
  }

  public getGamepadMapping(): GamepadButtonMap {
    return { ...this.gamepadMap };
  }

  public setGamepadMapping(patch: Partial<GamepadButtonMap>): void {
    this.gamepadMap = saveManager.updateGamepadMap(patch);
  }

  public getHints(device: InputDeviceType = this.activeDevice): DeviceHints {
    if (device === 'gamepad') {
      return {
        jump: 'A',
        attack: 'X',
        charge: t('SEGURE X'),
        dash: 'LB/A',
        block: 'LT',
        throwKey: 'RT',
        sp1: 'Y',
        sp2: 'B',
        sp3: 'RB',
        confirm: 'A',
        back: 'B',
        tabSwitch: 'LB/RB',
        controlsStrip: t('D-PAD/STICK MOVER · LT DEF/PARRY · RT AGARRÃO · LB/A DASH · X ATK · Y/B/RB PODERES'),
      };
    }
    if (device === 'touch') {
      const moveHint =
        this.settings.moveControlMode === 'joystick' && this.settings.joystickUpJump
          ? t('Joystick para mover e pular')
          : t('Toque para mover');
      return {
        jump: t('PULO'),
        attack: 'ATK',
        charge: t('SEGURE'),
        dash: 'DASH',
        block: t('DEF'),
        throwKey: t('AGAR'),
        sp1: 'SP1',
        sp2: 'SP2',
        sp3: 'ULT',
        confirm: t('TOQUE'),
        back: t('VOLTAR'),
        tabSwitch: t('ABAS'),
        controlsStrip: t`${moveHint} · DEF no tempo = Parry · Frente + ATK ou AGAR = Agarrão · Pulo no ar = Air Tech`,
      };
    }
    return {
      jump: 'W',
      attack: 'J',
      charge: t('SEGURE J'),
      dash: 'SHFT',
      block: 'S',
      throwKey: 'H',
      sp1: 'K',
      sp2: 'L',
      sp3: 'U',
      confirm: 'ENTER',
      back: 'ESC',
      tabSwitch: 'Q/E',
      controlsStrip: t('A/D MOVER · W PULO/AIR TECH · S DEF/PARRY · H AGARRÃO · SHIFT DASH · J ATK · K/L/U PODERES'),
    };
  }

  private getConnectedPads(): Gamepad[] {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return [];
    }
    try {
      const list = navigator.getGamepads();
      const out: Gamepad[] = [];
      for (let i = 0; i < list.length; i++) {
        const gp = list[i];
        if (gp && gp.connected) out.push(gp);
      }
      return out;
    } catch {
      return [];
    }
  }

  private isAnyBtnPressed(pad: Gamepad, indices: number[]): boolean {
    for (let i = 0; i < indices.length; i++) {
      const b = pad.buttons[indices[i]];
      if (b && (b.pressed || b.value > 0.35)) return true;
    }
    return false;
  }

  public resetCombatEdgeState(): void {
    this.prevCombatState = [0, 1, 2, 3].map(makeEmptyPrev);
  }

  public connectedPadCount(): number {
    return Math.min(4, this.getConnectedPads().length);
  }

  /**
   * Polling nativo de alta performance dentro do loop fixo de 60 FPS do CombatEngine.
   * Suporta até 4 controles (slots 0 a 3), D-Pad + Analógico Esquerdo com deadzone.
   */
  public pollCombatGamepad(slot: number): GamepadCombatFrame {
    const pads = this.getConnectedPads();
    const pad = pads[slot];
    if (!pad) {
      return {
        connected: false,
        anyInput: false,
        moveX: 0,
        jumpPressed: false,
        attackPressed: false,
        attackHeld: false,
        dashPressed: false,
        blockHeld: false,
        downHeld: false,
        throwPressed: false,
        special1Pressed: false,
        special2Pressed: false,
        special3Pressed: false,
        pausePressed: false,
      };
    }

    const prev = this.prevCombatState[slot];
    const axisX = pad.axes[0] ?? 0;
    const axisY = pad.axes[1] ?? 0;

    const dpadLeft = this.isAnyBtnPressed(pad, [14]);
    const dpadRight = this.isAnyBtnPressed(pad, [15]);
    let moveX = 0;
    if (dpadLeft) moveX = -1;
    else if (dpadRight) moveX = 1;
    else if (Math.abs(axisX) >= this.deadzone) {
      moveX = axisX > 0 ? 1 : -1;
    }

    const jumpNow = this.isAnyBtnPressed(pad, this.gamepadMap.jump) || axisY < -0.58;
    const attackNow = this.isAnyBtnPressed(pad, this.gamepadMap.attack);
    const dashNow = this.isAnyBtnPressed(pad, this.gamepadMap.dash);
    const blockNow = this.isAnyBtnPressed(pad, this.gamepadMap.block);
    const throwNow = this.isAnyBtnPressed(pad, this.gamepadMap.throwBtn);
    const sp1Now = this.isAnyBtnPressed(pad, this.gamepadMap.special1);
    const sp2Now = this.isAnyBtnPressed(pad, this.gamepadMap.special2);
    const sp3Now = this.isAnyBtnPressed(pad, this.gamepadMap.special3);
    const pauseNow = this.isAnyBtnPressed(pad, this.gamepadMap.pause);

    const jumpPressed = jumpNow && !prev.jump;
    const attackPressed = attackNow && !prev.attack;
    const dashPressed = dashNow && !prev.dash;
    const throwPressed = throwNow && !prev.throwBtn;
    const special1Pressed = sp1Now && !prev.special1;
    const special2Pressed = sp2Now && !prev.special2;
    const special3Pressed = sp3Now && !prev.special3;
    const pausePressed = pauseNow && !prev.pause;

    prev.jump = jumpNow;
    prev.attack = attackNow;
    prev.dash = dashNow;
    prev.throwBtn = throwNow;
    prev.special1 = sp1Now;
    prev.special2 = sp2Now;
    prev.special3 = sp3Now;
    prev.pause = pauseNow;

    const anyInput =
      moveX !== 0 ||
      jumpNow ||
      attackNow ||
      dashNow ||
      blockNow ||
      throwNow ||
      sp1Now ||
      sp2Now ||
      sp3Now ||
      pauseNow;

    if (anyInput) {
      this.setActiveDevice('gamepad');
    }

    return {
      connected: true,
      anyInput,
      moveX,
      jumpPressed,
      attackPressed,
      attackHeld: attackNow,
      dashPressed,
      blockHeld: blockNow,
      downHeld: axisY > 0.58 || this.isAnyBtnPressed(pad, [13]),
      throwPressed,
      special1Pressed,
      special2Pressed,
      special3Pressed,
      pausePressed,
    };
  }

  /**
   * Polling leve para navegação de Menus (TitleScene, SelectScene, Pause/Outcome) via Gamepad.
   * Retorna um fluxo de ações com auto-repeat seguro de 190ms nas direções.
   */
  public pollMenuActions(nowMs: number): MenuNavAction[] {
    const pads = this.getConnectedPads();
    const pad = pads[0];
    if (!pad) return [];

    const actions: MenuNavAction[] = [];
    const axisX = pad.axes[0] ?? 0;
    const axisY = pad.axes[1] ?? 0;

    const up = this.isAnyBtnPressed(pad, [12]) || axisY < -Math.max(0.45, this.deadzone);
    const down = this.isAnyBtnPressed(pad, [13]) || axisY > Math.max(0.45, this.deadzone);
    const left = this.isAnyBtnPressed(pad, [14]) || axisX < -Math.max(0.45, this.deadzone);
    const right = this.isAnyBtnPressed(pad, [15]) || axisX > Math.max(0.45, this.deadzone);

    const canDirRepeat = nowMs - this.lastDirNavTime >= 190;
    const checkEdge = (key: string, pressed: boolean): boolean => {
      const was = this.prevMenuButtons.get(key) ?? false;
      this.prevMenuButtons.set(key, pressed);
      return pressed && !was;
    };

    if ((checkEdge('up', up) || (up && canDirRepeat)) && !down) {
      this.lastDirNavTime = nowMs;
      actions.push('up');
    } else if ((checkEdge('down', down) || (down && canDirRepeat)) && !up) {
      this.lastDirNavTime = nowMs;
      actions.push('down');
    }

    if ((checkEdge('left', left) || (left && canDirRepeat)) && !right) {
      this.lastDirNavTime = nowMs;
      actions.push('left');
    } else if ((checkEdge('right', right) || (right && canDirRepeat)) && !left) {
      this.lastDirNavTime = nowMs;
      actions.push('right');
    }

    if (checkEdge('confirm', this.isAnyBtnPressed(pad, [0]))) actions.push('confirm');
    if (checkEdge('back', this.isAnyBtnPressed(pad, [1]))) actions.push('back');
    if (checkEdge('altAction', this.isAnyBtnPressed(pad, [2]))) actions.push('altAction');
    if (checkEdge('random', this.isAnyBtnPressed(pad, [3]))) actions.push('random');
    if (checkEdge('tabPrev', this.isAnyBtnPressed(pad, [4]))) actions.push('tabPrev');
    if (checkEdge('tabNext', this.isAnyBtnPressed(pad, [5]))) actions.push('tabNext');
    if (checkEdge('pause', this.isAnyBtnPressed(pad, [9]))) actions.push('pause');

    if (actions.length > 0) {
      this.setActiveDevice('gamepad');
    }

    return actions;
  }

  /**
   * Inscreve uma cena/modal para receber ações de navegação do Gamepad a 60Hz sem vazar timers.
   */
  public subscribeMenuGamepad(onAction: (action: MenuNavAction) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    let rafId = 0;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const acts = this.pollMenuActions(now);
      for (let i = 0; i < acts.length; i++) {
        onAction(acts[i]);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }

  /**
   * Feedback háptico dual-rumble seguro para Gamepads no Android/PC + fallback vibratório mobile.
   */
  public rumble(
    kind: 'light' | 'heavy' | 'parry' | 'guardBreak' | 'ko',
    padSlot = 0
  ): void {
    if (!soundEngine.isHapticsEnabled()) return;
    const pads = this.getConnectedPads();
    const pad = pads[padSlot];
    const actuator = (
      pad as unknown as { vibrationActuator?: GamepadHapticActuatorLike } | undefined
    )?.vibrationActuator;
    if (!actuator || typeof actuator.playEffect !== 'function') return;

    const spec =
      kind === 'ko'
        ? { duration: 380, weakMagnitude: 0.9, strongMagnitude: 1.0 }
        : kind === 'guardBreak'
          ? { duration: 240, weakMagnitude: 0.75, strongMagnitude: 0.85 }
          : kind === 'parry'
            ? { duration: 150, weakMagnitude: 0.9, strongMagnitude: 0.5 }
            : kind === 'heavy'
              ? { duration: 140, weakMagnitude: 0.55, strongMagnitude: 0.78 }
              : { duration: 60, weakMagnitude: 0.25, strongMagnitude: 0.2 };

    try {
      void actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: spec.duration,
          weakMagnitude: spec.weakMagnitude,
          strongMagnitude: spec.strongMagnitude,
        })
        .catch(() => {});
    } catch {
      // Safe fallback for browsers/controllers without dual-rumble support
    }
  }
}

export const inputManager = new UnifiedInputManager();
