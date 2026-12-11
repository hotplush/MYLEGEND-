# MYLEGEND — Y2K Chrome / Dorfic 3D Alien-Medieval Arena Fighter

> ### 📦 Download Direto do APK Android (Galaxy Tab S9 FE / Tablets & Celulares)
> **[⬇️ Baixar `MYLEGEND-v2.0-TabS9FE.apk` (694 KB · Assinado v2+v3 · Tela Cheia Paisagem)](./apk/MYLEGEND-v2.0-TabS9FE.apk)**
> *(Toque no link acima e clique em **Download raw file** no GitHub para baixar e instalar diretamente no Android.)*

Jogo de combate 2D travado a **60 FPS** com estética de hardware **Y2K Chrome + Dorfic 3D + Placas Cyber-Ciano**, cenários atmosféricos 3D alienígena-medieval em 5 camadas de parallax e build automático para **Android (PWA + Capacitor + APK)**.

## Arquitetura Modular

```
├── .github/workflows/android-apk.yml   # CI automático: build web -> Capacitor sync -> APK Artifact
├── capacitor.config.ts                 # Configuração nativa Android (@capacitor/core + @capacitor/android)
├── public/
│   ├── manifest.json                   # PWA fullscreen landscape com safe-area & ícones maskable
│   ├── service-worker.js               # Cache offline-first dos sprites e assets
│   ├── icons/                          # Ícones 192x192 e 512x512
│   └── sprites/                        # Sprites PNG transparentes (ancoragem bottom-center)
│       ├── lava-knight.png             # Cavaleiro Cinza de Lava [QUALIDADE: HERÓI]
│       └── neon-crab.png               # Caranguejo Neon Rosa [QUALIDADE: MONSTRO]
└── src/
    ├── audio/soundEngine.ts            # Sintetizador procedural Web Audio API (UI + combate)
    ├── balance/fighters.ts             # Roster, habilidades, SURVIVAL_CONFIG e VERSUS_BALANCE
    ├── components/y2k-ui/              # Biblioteca de hardware SVG (Y2K Chrome, Dorfic 3D, Cyber-Cyan)
    ├── engine/                         # Loop fixo 60 FPS, física, IA 1v1, ondas Survival, afterimages
    ├── renderer/alienMedievalRenderer.ts # Renderizador CGI 3D pré-renderizado (5 camadas de parallax)
    ├── scenes/                         # Cena 1 (Intro), Cena 2 (Seleção Showcase), Cena 3 (Combate)
    ├── styles/y2k-hardware.css         # Viewport fixa 100vw x 100vh + safe-area notch
    └── types/game.ts                   # Contratos TypeScript
```

## Controles

| Ação | Teclado | Touch (Android / Mobile) |
|---|---|---|
| Mover | `A` / `D` ou `◀` / `▶` | Analógico virtual Y2K (esquerda) |
| Pulo | `W` ou `▲` | Botão `PULO` ou analógico para cima |
| Esquiva / Dash | `Shift` ou `Espaço` | Botão `ESQUIVA` |
| Ataque Básico | `J` | Orbe grande Dorfic Laranja (`ATK`) |
| Especiais 1 / 2 / 3 | `K` / `L` / `U` | 3 Orbes metálicos em arco com anel de cooldown |

## Desenvolvimento Local & Deploy Android

```bash
# Instalar dependências
npm install

# Rodar servidor local de desenvolvimento
npm run dev

# Build de produção
npm run build

# Sincronizar projeto Android nativo via Capacitor
npx cap add android
npm run cap:sync
```

A cada `push` em `main`, o workflow `.github/workflows/android-apk.yml` gera automaticamente o `.apk` pronto para download na aba **Actions -> Artifacts**.
