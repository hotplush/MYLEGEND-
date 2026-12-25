#!/usr/bin/env python3
"""Monta os efeitos sonoros em public/audio/sfx a partir dos pacotes CC0 do Kenney.

Uso:  python3 scripts/build_sfx.py PASTA1 [PASTA2 ...]
As pastas são os pacotes descompactados "Impact Sounds", "Sci-Fi Sounds",
"RPG Audio", "Digital Audio" e "Interface Sounds". Precisa de ffmpeg.

Cada som é uma lista de camadas: (arquivo, início_s, ganho_dB, tom, duração_máx_s).
O início das camadas de impacto segue o quadro em que o golpe acerta na animação.
"""
import pathlib
import re
import subprocess
import sys

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "audio" / "sfx"


def L(name, at=0.0, gain=0.0, pitch=1.0, dur=None):
    return (name, at, gain, pitch, dur)


def punch(n):
    return f"impactPunch_heavy_00{n}"


SOUNDS = {}

# ---------------------------------------------------------------- golpes comuns
for i, n in enumerate((0, 1, 2, 3), 1):
    SOUNDS[f"hit_light_{i}"] = [L(f"impactPunch_medium_00{n}"), L(f"impactGeneric_light_00{n}", gain=-9)]
for i, n in enumerate((0, 1, 2), 1):
    SOUNDS[f"hit_heavy_{i}"] = [L(punch(n)), L(f"impactSoft_heavy_00{n}", gain=-4)]
for i, n in enumerate((3, 4, 1), 1):
    SOUNDS[f"hit_finisher_{i}"] = [
        L(punch(n), pitch=0.72),
        L(f"impactPlate_medium_00{n}", gain=-8, pitch=0.8),
        L(f"explosion_crunch_00{n}", gain=-10, pitch=1.25, dur=0.4),
    ]
for i in (1, 2, 3):
    SOUNDS[f"swing_light_{i}"] = [L(f"cloth_{i}", pitch=1.7, dur=0.16)]
    SOUNDS[f"swing_heavy_{i}"] = [L(f"cloth_{i + 1}", pitch=0.95, dur=0.26), L(f"draw_knife_{i}", gain=-8, pitch=1.1, dur=0.2)]
SOUNDS["swing_finisher_1"] = [L("cloth_4", pitch=0.75, dur=0.3), L("thruster_fire_000", gain=-9, pitch=2.2, dur=0.18)]
SOUNDS["dash_1"] = [L("cloth_1", pitch=1.15, dur=0.22), L("thruster_fire_001", gain=-8, pitch=1.9, dur=0.2)]
SOUNDS["dash_2"] = [L("cloth_3", pitch=1.3, dur=0.2), L("thruster_fire_002", gain=-8, pitch=2.1, dur=0.18)]
SOUNDS["charge_tick"] = [L("force_field_000", pitch=1.4, dur=0.09)]
SOUNDS["charge_max"] = [L("impactBell_heavy_001", pitch=1.9, dur=0.45), L("force_field_002", gain=-10, pitch=1.6, dur=0.3)]
SOUNDS["charge_release"] = [L(punch(2), pitch=0.75), L("explosion_crunch_002", gain=-4), L("thruster_fire_003", gain=-10, pitch=1.3, dur=0.3)]
for i, n in enumerate((0, 1, 2), 1):
    SOUNDS[f"block_{i}"] = [L(f"impactMetal_medium_00{n}", pitch=0.85), L(f"impactPlate_light_00{n}", gain=-8)]
SOUNDS["parry"] = [L("impactBell_heavy_001", pitch=1.5, dur=0.8), L("impactMetal_light_002", gain=-2, pitch=1.2)]
SOUNDS["guard_crush"] = [L("impactGlass_heavy_000"), L("impactPlate_heavy_002", gain=-3, pitch=0.8), L("explosion_crunch_003", gain=-8, dur=0.5)]
for i, n in enumerate((0, 2), 1):
    SOUNDS[f"crystal_{i}"] = [L(f"impactGlass_medium_00{n}", pitch=1.1), L(f"impactGlass_light_00{n}", 0.05, -4, 1.35)]
SOUNDS["ko"] = [L(punch(0), pitch=0.55), L("low_frequency_explosion_000", gain=-3, dur=1.1), L("impactBell_heavy_003", gain=-12, pitch=0.45, dur=1.1)]
for i in range(1, 6):
    SOUNDS[f"footstep_{i}"] = [L(f"footstep_concrete_00{i - 1}")]
for i, n in enumerate((0, 1, 2), 1):
    SOUNDS[f"land_{i}"] = [L(f"impactSoft_medium_00{n}", pitch=0.9)]
SOUNDS["perfect_dodge"] = [L("phaseJump1", pitch=1.2, gain=-4), L("impactGlass_light_000", 0.05, -2, 1.5)]
SOUNDS["super_flash"] = [L("phaserUp7", gain=-4, pitch=0.9, dur=0.45), L("explosion_crunch_000", 0.18, 0, 0.8), L(punch(4), 0.18, -2, 0.6)]
SOUNDS["boss_intro"] = [L("low_frequency_explosion_001", pitch=0.7), L("impactBell_heavy_000", gain=-5, pitch=0.42), L("impactBell_heavy_000", 0.45, -5, 0.4)]
SOUNDS["boss_phase"] = [L("force_field_000", pitch=0.4, dur=0.9), L("low_frequency_explosion_000", 0.1, 0, 0.8), L("phaserUp4", 0.0, -9, 0.5)]
SOUNDS["loot_heal"] = [L("impactGlass_light_001", 0.0, 0, 1.2), L("impactGlass_light_001", 0.07, 0, 1.5), L("impactGlass_light_001", 0.14, 0, 1.8)]
SOUNDS["loot_energy"] = [L("impactGlass_light_003", pitch=1.4), L("force_field_001", 0.02, -8, 1.8, 0.3)]
SOUNDS["loot_item"] = [L("handle_coins", pitch=1.1), L("impactGlass_light_004", 0.05, -6, 1.7)]
SOUNDS["wave_clear"] = [L("impactBell_heavy_002", 0.0, -3, 1.0, 0.9), L("impactBell_heavy_002", 0.13, -3, 1.26, 0.9), L("impactBell_heavy_002", 0.26, -2, 1.5, 1.0)]
SOUNDS["ui_click"] = [L("click_002")]
SOUNDS["ui_confirm"] = [L("confirmation_001")]
SOUNDS["ui_switch"] = [L("switch_003")]


# ------------------------------------------- especiais: um som próprio por golpe
def special(char, n, *layers):
    SOUNDS[f"sp_{char}_{n}"] = list(layers)


# Ceifador: pedra de túmulo, erupção fria, foice.
special("soul_reaper", 1, L("cloth_1", 0, -4, 0.7), L("force_field_001", 0, -10, 0.6, 0.5),
        L("impactMining_000", 0.20, 0, 0.8), L("impactMining_001", 0.29, 0, 0.72), L("impactMining_002", 0.38, 0, 0.65),
        L("impactPlate_heavy_001", 0.20, -6, 0.7))
special("soul_reaper", 2, L("force_field_003", 0, -8, 0.5, 0.45), L("low_frequency_explosion_000", 0.29, 0, 1.0, 0.9),
        L("explosion_crunch_000", 0.39, -4, 1.0, 0.6), L("explosion_crunch_002", 0.53, -5, 0.85, 0.6),
        L("impactGlass_medium_001", 0.31, -7, 0.6))
special("soul_reaper", 3, L("draw_knife_1", 0, -3, 0.8), L("knife_slice", 0.25, 0, 0.9), L("knife_slice_2", 0.40, 0, 1.05),
        L("knife_slice", 0.55, 0, 0.95), L("knife_slice_2", 0.70, 0, 0.68), L("impactBell_heavy_002", 0.70, -8, 0.75, 0.8),
        L(punch(1), 0.70, -5, 0.7))

# Caboclo: escudo que estoura, fogo fátuo, raízes.
special("musg", 1, L("force_field_000", 0, -5, 1.0, 0.4), L("impactPlate_heavy_000", 0.27), L("explosion_crunch_001", 0.30, -3, 1.0, 0.6),
        L("slime_000", 0.32, -4, 0.8, 0.5))
special("musg", 2, L("force_field_004", 0, -4, 1.45, 0.35), L("thruster_fire_000", 0.27, -2, 1.5, 0.55),
        L("phaserUp3", 0.27, -13, 0.8, 0.45), L("force_field_002", 0.40, -9, 1.2, 0.4))
special("musg", 3, L("creak_1", 0, -2, 0.6, 0.45), L("creak_3", 0.15, -3, 0.75, 0.45), L("impactWood_heavy_000", 0.33, 0, 0.7),
        L("low_frequency_explosion_001", 0.33, -8, 1.2, 0.8), L("slime_001", 0.43, -6, 0.6, 0.6),
        L("impactWood_heavy_003", 0.63, 0, 0.58))

# Curupira: pisada em fogo, lança, mordida de onça.
special("curupira", 1, L("cloth_2", 0, -10, 0.8, 0.2), L("impactSoft_heavy_000", 0.22, 0, 0.65), L("thruster_fire_001", 0.27, -3, 0.8, 0.65),
        L("explosion_crunch_003", 0.27, -2, 0.9, 0.7))
special("curupira", 2, L("draw_knife_3", 0, -2, 0.85), L("thruster_fire_002", 0.25, -2, 1.8, 0.28), L("chop", 0.25, 0, 0.8),
        L("impactWood_medium_000", 0.27, -3, 1.0))
special("curupira", 3, L("thruster_fire_003", 0, -4, 0.5, 0.55), L("space_engine_low_000", 0, -8, 1.7, 0.45),
        L("chop", 0.40, 0, 0.62), L(punch(1), 0.40, -1, 0.7), L("explosion_crunch_004", 0.60, -2, 0.75, 0.8),
        L(punch(3), 0.60, -2, 0.6))

# Cuca: caldeirão, vassoura, cauda.
special("cuca", 1, L("metal_pot_1", 0, -3), L("metal_pot_3", 0.08, -5), L("slime_000", 0.10, -6, 1.35, 0.3),
        L("explosion_crunch_001", 0.27, -3, 1.4, 0.35), L("explosion_crunch_003", 0.39, -3, 1.55, 0.35),
        L("explosion_crunch_004", 0.51, -3, 1.3, 0.35))
special("cuca", 2, L("cloth_4", 0, -2, 0.7), L("thruster_fire_004", 0.13, -3, 1.2, 0.5), L("impactWood_light_002", 0.13, -2, 0.9),
        L("cloth_2", 0.27, -4, 1.3), L("explosion_crunch_002", 0.61, -2, 1.1, 0.6))
special("cuca", 3, L("creak_2", 0, -6, 0.5, 0.4), L("cloth_belt", 0.10, -4, 0.5, 0.35), L(punch(4), 0.40, 0, 0.5),
        L("impactSoft_heavy_002", 0.40, 0, 0.55), L("low_frequency_explosion_000", 0.40, -4, 0.8, 1.0),
        L("impactBell_heavy_000", 0.40, -14, 0.5, 0.8), L("impactPlate_heavy_004", 0.58, -3, 0.6))

# Caranguejo Neon: plasma elétrico.
special("neon_crab", 1, L("phaserUp1", 0, -12, 1.4, 0.14), L("laser_large_000", 0.13), L("zap1", 0.13, -6, 0.9), L("phaserDown1", 0.15, -12, 1.0, 0.4))
special("neon_crab", 2, L("phaseJump3", 0, -8, 0.7), L("impactMetal_heavy_000", 0.20, 0, 0.7),
        L("low_frequency_explosion_001", 0.20, -3, 1.0, 0.8), L("force_field_002", 0.22, -7, 0.7, 0.5))
special("neon_crab", 3, L("phaserUp5", 0, -7, 1.0, 0.3), L("laser_large_002", 0.27, 0, 0.7), L("space_engine_small_000", 0.27, -5, 1.6, 0.5),
        L("laser_large_004", 0.32, -4, 0.5))

# Ceifador Antigo (chefe): mesma família da morte, mais grave e pesada.
special("reaper_boss", 1, L("knife_slice_2", 0.18, 0, 0.55), L("force_field_001", 0, -6, 0.45, 0.6), L("phaserDown2", 0.18, -10, 0.6, 0.6))
special("reaper_boss", 2, L("creak_1", 0, -4, 0.4, 0.55), L("impactMining_003", 0.19, 0, 0.5),
        L("low_frequency_explosion_000", 0.19, -2, 0.6, 1.2), L("force_field_003", 0.19, -8, 0.35, 0.9))
special("reaper_boss", 3, L("phaserUp1", 0, -8, 0.5, 0.35), L("laser_large_001", 0.19, 0, 0.45), L("space_engine_low_002", 0.19, -5, 1.1, 0.6),
        L("impactBell_heavy_004", 0.19, -9, 0.45, 0.9))

# Caranguejos da Horda: pequeno agudo, médio metálico, colosso grave.
special("crab_drone", 1, L("laser_small_000", 0.12, 0, 1.3))
special("crab_drone", 2, L("impactMetal_light_000", 0.12, 0, 1.1), L("impactSoft_medium_000", 0.12, -3))
special("crab_drone", 3, L("laser_small_002", 0.12, 0, 0.9), L("zap2", 0.12, -8, 1.25))
special("crab_medium", 1, L("laser_retro_001", 0.15, 0, 0.85), L("zap1", 0.15, -8, 1.1))
special("crab_medium", 2, L("impactMetal_medium_001", 0.17, 0, 0.8), L("impactTin_medium_000", 0.20, -5), L("impactSoft_heavy_001", 0.17, -3))
special("crab_medium", 3, L("phaserUp6", 0, -9, 1.0, 0.25), L("laser_retro_003", 0.19, 0, 0.7))
special("crab_giant", 1, L("laser_large_003", 0.19, 0, 0.6), L("impactMetal_heavy_002", 0.19, -5, 0.6))
special("crab_giant", 2, L("low_frequency_explosion_001", 0.22, 0, 0.7, 1.0), L("impactPlate_heavy_003", 0.22, -3, 0.5),
        L("explosion_crunch_000", 0.26, -5, 0.7, 0.8))
special("crab_giant", 3, L("phaserUp2", 0, -9, 0.6, 0.3), L("space_engine_large_000", 0.24, -5, 1.2, 0.65), L("laser_large_004", 0.24, 0, 0.45))

# Inimigos da Horda: curtos e baixos na mistura, para o aviso ser claro sem cansar.
SOUNDS["sp_bucha"] = [L("cloth_2", 0, -6, 1.5, 0.15), L("knife_slice", 0.20, -2, 1.4, 0.18), L("impactWood_light_001", 0.20, -6, 1.3)]
SOUNDS["sp_corredor"] = [L("creak_2", 0, -8, 1.5, 0.25), L("thruster_fire_002", 0.45, -3, 1.6, 0.3), L("cloth_4", 0.45, 0, 1.2, 0.25)]
SOUNDS["sp_atirador"] = [L("creak_3", 0, -9, 1.7, 0.28), L("slime_001", 0.45, 0, 1.5, 0.25), L("laser_retro_004", 0.45, -9, 0.7, 0.2)]
SOUNDS["sp_urubu"] = [L("phaserDown3", 0, -9, 1.2, 0.3), L("cloth_1", 0.45, -2, 0.65), L("cloth_3", 0.58, -3, 0.75), L("knife_slice_2", 0.61, -4, 0.8, 0.2)]
SOUNDS["sp_guarda_lamina"] = [L("draw_knife_2", 0, -5, 0.75, 0.25), L("chop", 0.24, 0, 0.72), L("impactMetal_light_003", 0.24, -6, 0.65)]
SOUNDS["sp_bruto"] = [L("creak_1", 0, -5, 0.45, 0.65), L("impactPunch_heavy_002", 0.72, 0, 0.45), L("low_frequency_explosion_001", 0.72, -5, 0.9, 0.8),
                      L("impactPlank_medium_002", 0.72, -5, 0.55)]


# -------------------------------------------------------------------- montagem
def run(args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", *args], capture_output=True, text=True)


def peak_db(path):
    m = re.search(r"max_volume: (-?[\d.]+) dB", run(["-i", str(path), "-af", "volumedetect", "-f", "null", "-"]).stderr)
    return float(m.group(1)) if m else 0.0


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sources = {}
    for folder in sys.argv[1:]:
        for f in pathlib.Path(folder).rglob("*.ogg"):
            sources.setdefault(f.stem, f)
    missing = sorted({l[0] for layers in SOUNDS.values() for l in layers} - sources.keys())
    if missing:
        sys.exit(f"Arquivos de origem não encontrados: {', '.join(missing)}")

    OUT.mkdir(parents=True, exist_ok=True)
    peaks = {}
    tmp = OUT / "_mix.wav"
    for key, layers in SOUNDS.items():
        inputs, chains, labels = [], [], []
        for i, (name, at, gain, pitch, dur) in enumerate(layers):
            src = sources[name]
            if name not in peaks:
                peaks[name] = peak_db(src)
            inputs += ["-i", str(src)]
            chain = [
                "aresample=44100",
                "aformat=channel_layouts=mono",
                "silenceremove=start_periods=1:start_threshold=-45dB",
                f"asetrate={int(44100 * pitch)}",
                "aresample=44100",
            ]
            if dur:
                fade = min(0.12, dur * 0.4)
                chain += [f"atrim=0:{dur}", f"afade=t=out:st={dur - fade:.3f}:d={fade:.3f}"]
            chain += [f"volume={gain - peaks[name]:.2f}dB", f"adelay={int(at * 1000)}:all=1"]
            chains.append(f"[{i}:a]{','.join(chain)}[a{i}]")
            labels.append(f"[a{i}]")
        graph = ";".join(chains) + f";{''.join(labels)}amix=inputs={len(layers)}:normalize=0:duration=longest[m]"
        r = run([*inputs, "-filter_complex", graph, "-map", "[m]", "-c:a", "pcm_f32le", str(tmp)])
        if r.returncode:
            sys.exit(f"{key}: {r.stderr[-800:]}")
        target = -9.0 if key.startswith(("footstep", "ui_", "charge_tick")) else -1.5
        r = run(["-i", str(tmp), "-af", f"volume={target - peak_db(tmp):.2f}dB", "-ac", "1",
                 "-c:a", "libvorbis", "-q:a", "4", str(OUT / f"{key}.ogg")])
        if r.returncode:
            sys.exit(f"{key}: {r.stderr[-800:]}")
    tmp.unlink()
    print(f"{len(SOUNDS)} sons gerados em {OUT}")


if __name__ == "__main__":
    main()
