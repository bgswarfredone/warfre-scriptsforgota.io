// ==UserScript==
// @name         Cursor FX — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @supportURL   https://www.youtube.com/@warfrecraft
// @version      1.1
// @description  Efectos ultraligeros para el cursor en Gota.io (cinta suavizada/láser, degradado real, partículas, estrellas, doble onda, ráfaga independiente, pulso opcional en Espacio/W/clic der., sprite atlas y dirty rect). Atajo: F4. Hecho por Warfre!
// @author       Warfre!
// @copyright    2026, Warfre! (México) - Todos los derechos reservados
// @match        *://*.gota.io/*
// @icon         https://gota.io/favicon.ico
// @license      All Rights Reserved
// @grant        none
// @run-at       document-idle
// @noframes
// @downloadURL  https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/cursor-fx-warfre.user.js
// @updateURL    https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/cursor-fx-warfre.user.js
// ==/UserScript==

/**
 * ============================================================================
 *  CURSOR FX — HECHO POR WARFRE! (v1.1)
 *  Derechos de Autor (c) 2026 Warfre! — Todos los derechos reservados.
 *  Autor: Warfre! | País: México
 *  Canal Oficial de YouTube: https://www.youtube.com/@warfrecraft
 * ----------------------------------------------------------------------------
 *  - Un solo <canvas> 2D fijo con pointer-events: none (cero cambios al DOM).
 *  - Sprite atlas offscreen para brillo suave en 1 drawImage (cero shadowBlur).
 *  - Limpieza por zona (dirty rect) en vez de borrar toda la pantalla.
 *  - Tope de FPS opcional (Nativo / 60 / 30) y reposo inteligente en RGB.
 *  - Memoria fija preasignada (0 basura para el collector en partida).
 *  - Atajos (sin tocar F1–F3 ni F5–F10):
 *      • F4  → Abrir / cerrar menú de Cursor FX
 *      • Esc → Cerrar menú si está abierto
 * ============================================================================
 */

(function () {
    'use strict';

    if (window.__WF_CURSOR_FX_ACTIVO__) return;
    window.__WF_CURSOR_FX_ACTIVO__ = true;

    const AUTOR_OFICIAL = 'Warfre!';
    const URL_CANAL = 'https://www.youtube.com/@warfrecraft';
    const CLAVE_GUARDADO = 'warfre_cursor_fx_v1';
    const EXPORT_PREFIX = 'WFCFX1:';

    const HEX_RE = /^#[0-9a-f]{6}$/i;
    const TWO_PI = Math.PI * 2;
    const MAX_PART = 120;
    const MAX_TRAIL = 32;
    const MAX_WAVES = 16;
    const MAX_CLICK_QUEUE = 10;

    // Índices de paleta (0=C1, 1=C2, 2..25=degradado C1→C2, 26..385=RGB 360°)
    const PALETTE_SLOT_C1 = 0;
    const PALETTE_SLOT_C2 = 1;
    const PALETTE_DUO_OFFSET = 2;
    const DUO_STEPS = 24;
    const PALETTE_HUE_OFFSET = 26;
    const COL_DUO_GRADIENT = 65535;

    // Atlas offscreen de brillo suave (50 cuadros × 32×32 px ≈ 200 KB)
    const GLOW_TILE = 32;
    const GLOW_HUE_BUCKETS = 24;
    const GLOW_HUE_OFFSET = 2 + DUO_STEPS;
    const GLOW_TILE_COUNT = GLOW_HUE_OFFSET + GLOW_HUE_BUCKETS;

    const SWATCHES = Object.freeze([
        '#ffffff', '#22d3ee', '#a3e635', '#a855f7',
        '#ef4444', '#f97316', '#facc15', '#f472b6'
    ]);

    const MODOS_DONDE = Object.freeze(['siempre', 'menu', 'partida']);
    const MODOS_ESTELA = Object.freeze(['ninguna', 'cinta', 'puntos', 'aros', 'rombos', 'estrellas', 'chispas']);
    const MODOS_CINTA_ESTILO = Object.freeze(['normal', 'laser']);
    const MODOS_CLIC = Object.freeze(['ninguno', 'onda', 'doble', 'estallido', 'ambos']);
    const MODOS_ESTALLIDO_FORMA = Object.freeze(['auto', 'puntos', 'rombos', 'estrellas', 'chispas']);
    const MODOS_PUNTERO = Object.freeze(['ninguno', 'anillo', 'mira', 'punto']);
    const MODOS_COLOR = Object.freeze(['fijo', 'duo', 'rgb']);
    const MODOS_FPS = Object.freeze([0, 60, 30]);
    const MODOS_TABS = Object.freeze(['efectos', 'estilo']);

    const PRESET_LABELS = Object.freeze({
        tactico: 'Táctico',
        rgb: 'RGB',
        neon: 'Neón',
        sigilo: 'Sigilo',
        minimal: 'Minimal',
        custom: 'Manual'
    });

    const PRESETS = Object.freeze({
        tactico: {
            estela: 'cinta',
            cintaEstilo: 'normal',
            clic: 'onda',
            estallidoForma: 'auto',
            puntero: 'mira',
            colorModo: 'fijo',
            color1: '#ffffff',
            color2: '#a1a1aa',
            tamano: 1.0,
            cantidad: 0.65,
            duracion: 0.45,
            opacidad: 0.85,
            velocidadRgb: 1.0,
            brillo: false
        },
        rgb: {
            estela: 'puntos',
            cintaEstilo: 'normal',
            clic: 'ambos',
            estallidoForma: 'estrellas',
            puntero: 'anillo',
            colorModo: 'rgb',
            tamano: 1.15,
            cantidad: 0.85,
            duracion: 0.6,
            opacidad: 0.9,
            velocidadRgb: 1.2,
            brillo: true
        },
        neon: {
            estela: 'cinta',
            cintaEstilo: 'laser',
            clic: 'doble',
            estallidoForma: 'chispas',
            puntero: 'ninguno',
            colorModo: 'duo',
            color1: '#00f5d4',
            color2: '#a855f7',
            tamano: 1.1,
            cantidad: 0.8,
            duracion: 0.52,
            opacidad: 0.92,
            velocidadRgb: 1.0,
            brillo: true
        },
        sigilo: {
            estela: 'puntos',
            cintaEstilo: 'normal',
            clic: 'onda',
            estallidoForma: 'auto',
            puntero: 'ninguno',
            colorModo: 'fijo',
            color1: '#d4d4d8',
            color2: '#71717a',
            tamano: 0.8,
            cantidad: 0.35,
            duracion: 0.4,
            opacidad: 0.5,
            velocidadRgb: 1.0,
            brillo: false
        },
        minimal: {
            estela: 'ninguna',
            cintaEstilo: 'normal',
            clic: 'onda',
            estallidoForma: 'auto',
            puntero: 'anillo',
            colorModo: 'fijo',
            color1: '#ffffff',
            color2: '#a1a1aa',
            tamano: 0.95,
            cantidad: 0.5,
            duracion: 0.38,
            opacidad: 0.75,
            velocidadRgb: 1.0,
            brillo: false
        }
    });

    const HINT_DONDE = Object.freeze({
        siempre: 'Se muestra tanto en el menú principal como jugando.',
        menu: 'Solo en el menú principal; se apaga al entrar a partida.',
        partida: 'Solo durante la partida; oculto en el menú principal.'
    });

    const HINT_ESTELA = Object.freeze({
        ninguna: 'Sin rastro al mover el mouse.',
        cinta: 'Curva continua suave (normal o estilo láser).',
        puntos: 'Partículas flotantes ligeras (estilo menú).',
        aros: 'Anillos pequeños que se expanden y desaparecen.',
        rombos: 'Rombos pequeños girando suavemente.',
        estrellas: 'Estrellas ligeras de 4 puntas girando.',
        chispas: 'Trazos rápidos detrás del movimiento.'
    });

    const HINT_CLIC = Object.freeze({
        ninguno: 'Sin animación al hacer clic.',
        onda: 'Un anillo limpio que se abre desde el clic.',
        doble: 'Dos anillos seguidos usando la misma onda.',
        estallido: 'Ráfaga corta de partículas alrededor del clic.',
        ambos: 'Onda expansiva más ráfaga de partículas.'
    });

    const HINT_PUNTERO = Object.freeze({
        ninguno: 'Deja solo tu cursor normal.',
        anillo: 'Aro fino que se contrae al hacer clic.',
        mira: 'Cruz abierta reactiva a la velocidad.',
        punto: 'Punto pequeño en la punta del cursor.'
    });

    const ESTILO_KEYS = new Set([
        'estela', 'cintaEstilo', 'clic', 'estallidoForma', 'puntero',
        'colorModo', 'color1', 'color2', 'tamano', 'cantidad',
        'duracion', 'opacidad', 'velocidadRgb', 'brillo'
    ]);

    const EXPORT_KEYS = [
        'activo', 'donde', 'estela', 'cintaEstilo', 'clic', 'estallidoForma',
        'puntero', 'pulsoControles', 'ocultarCursor', 'colorModo', 'color1', 'color2',
        'tamano', 'cantidad', 'duracion', 'opacidad', 'velocidadRgb',
        'brillo', 'fpsCap', 'ahorroEscala', 'presetActivo'
    ];

    function crearDefaults() {
        return {
            activo: true,
            donde: 'siempre',
            estela: 'puntos',
            cintaEstilo: 'normal',
            clic: 'ambos',
            estallidoForma: 'auto',
            puntero: 'ninguno',
            pulsoControles: true,
            ocultarCursor: false,
            colorModo: 'duo',
            color1: '#ffffff',
            color2: '#22d3ee',
            tamano: 1.0,
            cantidad: 0.7,
            duracion: 0.55,
            opacidad: 0.85,
            velocidadRgb: 1.1,
            brillo: true,
            fpsCap: 0,
            ahorroEscala: false,
            presetActivo: 'custom',
            ultimaTab: 'efectos',
            panelX: null,
            panelY: null
        };
    }

    function clampNum(v, min, max, fallback) {
        return (typeof v === 'number' && Number.isFinite(v)) ? Math.min(max, Math.max(min, v)) : fallback;
    }

    function sanitizarPrefs(raw, base, incluirPosicion = true) {
        if (!raw || typeof raw !== 'object') return base;

        if (typeof raw.activo === 'boolean') base.activo = raw.activo;
        if (typeof raw.pulsoControles === 'boolean') base.pulsoControles = raw.pulsoControles;
        if (typeof raw.ocultarCursor === 'boolean') base.ocultarCursor = raw.ocultarCursor;
        if (typeof raw.brillo === 'boolean') base.brillo = raw.brillo;
        if (typeof raw.ahorroEscala === 'boolean') base.ahorroEscala = raw.ahorroEscala;

        if (MODOS_DONDE.includes(raw.donde)) base.donde = raw.donde;
        if (MODOS_ESTELA.includes(raw.estela)) base.estela = raw.estela;
        if (MODOS_CINTA_ESTILO.includes(raw.cintaEstilo)) base.cintaEstilo = raw.cintaEstilo;
        if (MODOS_CLIC.includes(raw.clic)) base.clic = raw.clic;
        if (MODOS_ESTALLIDO_FORMA.includes(raw.estallidoForma)) base.estallidoForma = raw.estallidoForma;
        if (MODOS_PUNTERO.includes(raw.puntero)) base.puntero = raw.puntero;
        if (MODOS_COLOR.includes(raw.colorModo)) base.colorModo = raw.colorModo;
        if (MODOS_FPS.includes(raw.fpsCap)) base.fpsCap = raw.fpsCap;

        if (raw.presetActivo && Object.prototype.hasOwnProperty.call(PRESET_LABELS, raw.presetActivo)) {
            base.presetActivo = raw.presetActivo;
        }
        if (typeof raw.color1 === 'string' && HEX_RE.test(raw.color1)) base.color1 = raw.color1.toLowerCase();
        if (typeof raw.color2 === 'string' && HEX_RE.test(raw.color2)) base.color2 = raw.color2.toLowerCase();

        base.tamano = clampNum(raw.tamano, 0.5, 2.0, base.tamano);
        base.cantidad = clampNum(raw.cantidad, 0.25, 1.0, base.cantidad);
        base.duracion = clampNum(raw.duracion, 0.2, 1.0, base.duracion);
        base.opacidad = clampNum(raw.opacidad, 0.2, 1.0, base.opacidad);
        base.velocidadRgb = clampNum(raw.velocidadRgb, 0.3, 3.0, base.velocidadRgb);

        if (incluirPosicion) {
            if (MODOS_TABS.includes(raw.ultimaTab)) base.ultimaTab = raw.ultimaTab;
            if (typeof raw.panelX === 'number' && Number.isFinite(raw.panelX)) base.panelX = raw.panelX;
            if (typeof raw.panelY === 'number' && Number.isFinite(raw.panelY)) base.panelY = raw.panelY;
        }
        return base;
    }

    function cargarPrefs() {
        const base = crearDefaults();
        try {
            const raw = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
            return sanitizarPrefs(raw, base, true);
        } catch {}
        return base;
    }

    function guardarPrefs() {
        try {
            localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(prefs));
        } catch {}
    }

    function estaEscribiendo(el) {
        if (!el || el === document.body) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
    }

    // === TABLA DE COLORES + ATLAS OFFSCREEN DE BRILLO (0 allocs por frame) ===
    const COLOR_STRINGS = new Array(PALETTE_HUE_OFFSET + 360);
    const glowAtlas = document.createElement('canvas');
    glowAtlas.width = GLOW_TILE * GLOW_TILE_COUNT;
    glowAtlas.height = GLOW_TILE;
    const glowCtx = glowAtlas.getContext('2d');

    function parseHexRgb(hex) {
        const clean = HEX_RE.test(hex) ? hex : '#ffffff';
        return [
            parseInt(clean.slice(1, 3), 16),
            parseInt(clean.slice(3, 5), 16),
            parseInt(clean.slice(5, 7), 16)
        ];
    }

    function pintarGlowTile(tileIdx, r, g, b) {
        if (!glowCtx) return;
        const half = GLOW_TILE * 0.5;
        const ox = tileIdx * GLOW_TILE;
        glowCtx.clearRect(ox, 0, GLOW_TILE, GLOW_TILE);
        const grad = glowCtx.createRadialGradient(ox + half, half, 0, ox + half, half, half);
        grad.addColorStop(0.0, `rgba(${r},${g},${b},0.68)`);
        grad.addColorStop(0.36, `rgba(${r},${g},${b},0.28)`);
        grad.addColorStop(0.72, `rgba(${r},${g},${b},0.06)`);
        grad.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
        glowCtx.fillStyle = grad;
        glowCtx.fillRect(ox, 0, GLOW_TILE, GLOW_TILE);
    }

    function hueToRgb(deg) {
        const h = (deg % 360) / 60;
        const x = 1 - Math.abs((h % 2) - 1);
        let r = 0, g = 0, b = 0;
        if (h < 1) { r = 1; g = x; }
        else if (h < 2) { r = x; g = 1; }
        else if (h < 3) { g = 1; b = x; }
        else if (h < 4) { g = x; b = 1; }
        else if (h < 5) { r = x; b = 1; }
        else { r = 1; b = x; }
        return [
            Math.round((r * 0.85 + 0.15) * 255),
            Math.round((g * 0.85 + 0.15) * 255),
            Math.round((b * 0.85 + 0.15) * 255)
        ];
    }

    (function inicializarTablaHueYAtlas() {
        for (let deg = 0; deg < 360; deg++) {
            const rgb = hueToRgb(deg);
            COLOR_STRINGS[PALETTE_HUE_OFFSET + deg] = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        }
        for (let b = 0; b < GLOW_HUE_BUCKETS; b++) {
            const rgb = hueToRgb(b * (360 / GLOW_HUE_BUCKETS));
            pintarGlowTile(GLOW_HUE_OFFSET + b, rgb[0], rgb[1], rgb[2]);
        }
    })();

    const prefs = cargarPrefs();

    function sincronizarColores() {
        const c1 = parseHexRgb(prefs.color1);
        const c2 = parseHexRgb(prefs.color2);
        COLOR_STRINGS[PALETTE_SLOT_C1] = `rgb(${c1[0]},${c1[1]},${c1[2]})`;
        COLOR_STRINGS[PALETTE_SLOT_C2] = `rgb(${c2[0]},${c2[1]},${c2[2]})`;
        pintarGlowTile(PALETTE_SLOT_C1, c1[0], c1[1], c1[2]);
        pintarGlowTile(PALETTE_SLOT_C2, c2[0], c2[1], c2[2]);

        for (let i = 0; i < DUO_STEPS; i++) {
            const t = i / (DUO_STEPS - 1);
            const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
            const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
            const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
            COLOR_STRINGS[PALETTE_DUO_OFFSET + i] = `rgb(${r},${g},${b})`;
            pintarGlowTile(PALETTE_DUO_OFFSET + i, r, g, b);
        }
    }
    sincronizarColores();

    function resolverSlotColor(colCode, progress) {
        if (colCode === COL_DUO_GRADIENT) {
            const idx = Math.min(DUO_STEPS - 1, Math.max(0, (progress * DUO_STEPS) | 0));
            return PALETTE_DUO_OFFSET + idx;
        }
        return colCode;
    }

    function slotAGlowTile(slot) {
        if (slot < PALETTE_HUE_OFFSET) return slot;
        const deg = slot - PALETTE_HUE_OFFSET;
        return GLOW_HUE_OFFSET + Math.min(GLOW_HUE_BUCKETS - 1, (deg / (360 / GLOW_HUE_BUCKETS)) | 0);
    }

    // Pools preasignados (Structure of Arrays: 0 allocs en partida)
    const pActive = new Uint8Array(MAX_PART);
    const pKind = new Uint8Array(MAX_PART); // 0=punto, 1=aro, 2=rombo, 3=chispa, 4=estrella
    const pX = new Float32Array(MAX_PART);
    const pY = new Float32Array(MAX_PART);
    const pVx = new Float32Array(MAX_PART);
    const pVy = new Float32Array(MAX_PART);
    const pAge = new Float32Array(MAX_PART);
    const pLife = new Float32Array(MAX_PART);
    const pSize = new Float32Array(MAX_PART);
    const pRot = new Float32Array(MAX_PART);
    const pVrot = new Float32Array(MAX_PART);
    const pCol = new Uint16Array(MAX_PART);
    let pCursor = 0;
    let pAlive = 0;

    const wActive = new Uint8Array(MAX_WAVES);
    const wDouble = new Uint8Array(MAX_WAVES);
    const wX = new Float32Array(MAX_WAVES);
    const wY = new Float32Array(MAX_WAVES);
    const wAge = new Float32Array(MAX_WAVES);
    const wLife = new Float32Array(MAX_WAVES);
    const wMaxR = new Float32Array(MAX_WAVES);
    const wCol = new Uint16Array(MAX_WAVES);
    let wCursor = 0;
    let wAlive = 0;

    const tX = new Float32Array(MAX_TRAIL);
    const tY = new Float32Array(MAX_TRAIL);
    const tAge = new Float32Array(MAX_TRAIL);
    const tCol = new Uint16Array(MAX_TRAIL);
    const tBreak = new Uint8Array(MAX_TRAIL);
    const aliveTrailIdx = new Int16Array(MAX_TRAIL);
    let tHead = 0;
    let tCount = 0;

    // Cola de acciones: 0=clic izq, 1=pulso fuerte (Espacio/clic der.), 2=micro-pulso (W)
    const clickQueueX = new Float32Array(MAX_CLICK_QUEUE);
    const clickQueueY = new Float32Array(MAX_CLICK_QUEUE);
    const clickQueueType = new Uint8Array(MAX_CLICK_QUEUE);
    let clickQueueLen = 0;

    // Estado del canvas, dirty rect y bucle
    let canvas = null;
    let ctx = null;
    let canvasW = 0;
    let canvasH = 0;
    let canvasDpr = 1;
    let dirtyHasRect = false;
    let dirtyX = 0;
    let dirtyY = 0;
    let dirtyW = 0;
    let dirtyH = 0;
    let fMinX = 0;
    let fMinY = 0;
    let fMaxX = -1;
    let fMaxY = -1;

    let rafId = 0;
    let idleTimerId = 0;
    let lastFrameMs = 0;
    let lastMoveMs = 0;
    let lastSplitPulseMs = 0;
    let lastFeedPulseMs = 0;
    let windowHasFocus = true;

    let mouseX = -9999;
    let mouseY = -9999;
    let mouseInside = false;
    let lastEmitX = -9999;
    let lastEmitY = -9999;
    let lastTrailX = -9999;
    let lastTrailY = -9999;
    let lastSpeedX = -9999;
    let lastSpeedY = -9999;
    let miraSpread = 0;
    let clickPulse = 0;
    let hueDeg = 0;

    // Caché ligera de detección menú vs partida (sin MutationObserver ni getClientRects)
    let mainWrapCache = null;
    let menuElCache = null;
    let lastMenuCheckMs = 0;
    let enMenuCache = true;
    let cursorOcultoAplicado = false;

    // Referencias UI
    let panelEl = null;
    let toastEl = null;
    let toastTxt = null;
    let timerToast = null;
    let panelAbierto = false;
    let tabActiva = MODOS_TABS.includes(prefs.ultimaTab) ? prefs.ultimaTab : 'efectos';
    let timerEstado = null;
    let uiRefs = null;

    function expandDirty(x, y, pad) {
        const minX = x - pad;
        const minY = y - pad;
        const maxX = x + pad;
        const maxY = y + pad;
        if (minX < fMinX) fMinX = minX;
        if (minY < fMinY) fMinY = minY;
        if (maxX > fMaxX) fMaxX = maxX;
        if (maxY > fMaxY) fMaxY = maxY;
    }

    function limpiarCanvasFull() {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvasW, canvasH);
        dirtyHasRect = false;
    }

    function elementoVisible(el) {
        if (!el) return false;
        if (el.hidden || el.style.display === 'none' || el.style.visibility === 'hidden') return false;
        const st = getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.05;
    }

    function estaEnMenu(ahora) {
        if (ahora - lastMenuCheckMs < 350) return enMenuCache;
        lastMenuCheckMs = ahora;
        if (!mainWrapCache || !mainWrapCache.isConnected) {
            mainWrapCache = document.getElementById('main') || document.getElementById('main-content');
        }
        if (!menuElCache || !menuElCache.isConnected) {
            menuElCache = document.getElementById('main-center') || mainWrapCache;
        }
        if (!menuElCache) {
            enMenuCache = false;
            return false;
        }
        if (mainWrapCache && mainWrapCache !== menuElCache) {
            if (!elementoVisible(mainWrapCache)) {
                enMenuCache = false;
                return false;
            }
        }
        enMenuCache = elementoVisible(menuElCache);
        return enMenuCache;
    }

    function actualizarCursorNativo(ahora) {
        const debeOcultar =
            prefs.ocultarCursor &&
            prefs.activo &&
            prefs.puntero !== 'ninguno' &&
            !panelAbierto &&
            !document.hidden &&
            windowHasFocus &&
            !estaEnMenu(ahora);
        if (debeOcultar !== cursorOcultoAplicado) {
            cursorOcultoAplicado = debeOcultar;
            document.documentElement.classList.toggle('wf-cfx-nocursor', debeOcultar);
        }
    }

    function debeMostrarAqui(ahora) {
        if (!prefs.activo || document.hidden) return false;
        if (prefs.donde === 'siempre') return true;
        const enMenu = estaEnMenu(ahora);
        return prefs.donde === 'menu' ? enMenu : !enMenu;
    }

    function elegirColorNuevo(paraPuntero = false) {
        if (prefs.colorModo === 'rgb') {
            return PALETTE_HUE_OFFSET + ((hueDeg | 0) % 360);
        }
        if (prefs.colorModo === 'duo') {
            return paraPuntero ? (clickPulse > 0.12 ? PALETTE_SLOT_C2 : PALETTE_SLOT_C1) : COL_DUO_GRADIENT;
        }
        return PALETTE_SLOT_C1;
    }

    function kindDesdeNombre(nombre) {
        if (nombre === 'aros') return 1;
        if (nombre === 'rombos') return 2;
        if (nombre === 'chispas') return 3;
        if (nombre === 'estrellas') return 4;
        return 0;
    }

    function limpiarPools() {
        if (pAlive > 0) {
            pActive.fill(0);
            pAlive = 0;
        }
        if (wAlive > 0) {
            wActive.fill(0);
            wAlive = 0;
        }
        tCount = 0;
        clickQueueLen = 0;
        clickPulse = 0;
        miraSpread = 0;
        lastEmitX = -9999;
        lastEmitY = -9999;
        lastTrailX = -9999;
        lastTrailY = -9999;
        lastSpeedX = -9999;
        lastSpeedY = -9999;
    }

    function redimensionarCanvas() {
        if (!canvas || !ctx) return;
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        const maxDpr = prefs.ahorroEscala ? 1 : 1.5;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        if (w === canvasW && h === canvasH && dpr === canvasDpr) return;
        canvasW = w;
        canvasH = h;
        canvasDpr = dpr;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        dirtyHasRect = false;
    }

    function spawnParticula(x, y, vx, vy, kind, size, life, rot, vrot, colCode) {
        const cap = Math.max(20, Math.round(MAX_PART * prefs.cantidad));
        if (pAlive >= cap) {
            const idx = pCursor;
            pCursor = (pCursor + 1) % MAX_PART;
            pKind[idx] = kind;
            pX[idx] = x; pY[idx] = y;
            pVx[idx] = vx; pVy[idx] = vy;
            pAge[idx] = 0; pLife[idx] = life;
            pSize[idx] = size;
            pRot[idx] = rot; pVrot[idx] = vrot;
            pCol[idx] = colCode;
            if (!pActive[idx]) pAlive++;
            pActive[idx] = 1;
            return;
        }
        for (let tries = 0; tries < MAX_PART; tries++) {
            const idx = pCursor;
            pCursor = (pCursor + 1) % MAX_PART;
            if (!pActive[idx]) {
                pActive[idx] = 1;
                pKind[idx] = kind;
                pX[idx] = x; pY[idx] = y;
                pVx[idx] = vx; pVy[idx] = vy;
                pAge[idx] = 0; pLife[idx] = life;
                pSize[idx] = size;
                pRot[idx] = rot; pVrot[idx] = vrot;
                pCol[idx] = colCode;
                pAlive++;
                return;
            }
        }
    }

    function spawnOnda(x, y, maxR, life, colCode, esDoble = false) {
        const idx = wCursor;
        wCursor = (wCursor + 1) % MAX_WAVES;
        if (!wActive[idx]) wAlive++;
        wActive[idx] = 1;
        wDouble[idx] = esDoble ? 1 : 0;
        wX[idx] = x;
        wY[idx] = y;
        wAge[idx] = 0;
        wLife[idx] = life;
        wMaxR[idx] = maxR;
        wCol[idx] = colCode;
    }

    function agregarPuntoCinta(x, y, esCorte) {
        const idx = tHead;
        tHead = (tHead + 1) % MAX_TRAIL;
        tX[idx] = x;
        tY[idx] = y;
        tAge[idx] = 0;
        tCol[idx] = elegirColorNuevo(false);
        tBreak[idx] = esCorte ? 1 : 0;
        if (tCount < MAX_TRAIL) tCount++;
    }

    function emitirEstela(dx, dy, dist) {
        const modo = prefs.estela;
        if (modo === 'ninguna') return;

        if (modo === 'cinta') {
            if (lastTrailX < -9000 || dist > 180) {
                agregarPuntoCinta(mouseX, mouseY, true);
                lastTrailX = mouseX;
                lastTrailY = mouseY;
            } else {
                const tdx = mouseX - lastTrailX;
                const tdy = mouseY - lastTrailY;
                if (tdx * tdx + tdy * tdy >= 9) {
                    agregarPuntoCinta(mouseX, mouseY, false);
                    lastTrailX = mouseX;
                    lastTrailY = mouseY;
                }
            }
            return;
        }

        if (dist > 260) {
            lastEmitX = mouseX;
            lastEmitY = mouseY;
            return;
        }

        const step = 18 - prefs.cantidad * 11;
        if (dist < step) return;

        const count = Math.min(5, Math.max(1, Math.floor(dist / step)));
        const invDist = dist > 0.001 ? 1 / dist : 0;
        const dirX = dx * invDist;
        const dirY = dy * invDist;
        const kind = kindDesdeNombre(modo);
        const tam = prefs.tamano;
        const dur = prefs.duracion;

        for (let i = 1; i <= count; i++) {
            const frac = i / count;
            const px = lastEmitX + dx * frac;
            const py = lastEmitY + dy * frac;
            const col = elegirColorNuevo(false);
            const life = dur * (0.78 + Math.random() * 0.36);

            if (kind === 0) {
                const ang = Math.random() * TWO_PI;
                const spd = 10 + Math.random() * 26;
                spawnParticula(
                    px + (Math.random() - 0.5) * 4,
                    py + (Math.random() - 0.5) * 4,
                    Math.cos(ang) * spd - dirX * 12,
                    Math.sin(ang) * spd - dirY * 12 - 8,
                    0, (2.4 + Math.random() * 2.8) * tam, life, 0, 0, col
                );
            } else if (kind === 1) {
                spawnParticula(
                    px, py, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14,
                    1, (4.5 + Math.random() * 2.5) * tam, life, 0, 0, col
                );
            } else if (kind === 2) {
                const ang = Math.random() * TWO_PI;
                const spd = 12 + Math.random() * 24;
                spawnParticula(
                    px, py, Math.cos(ang) * spd, Math.sin(ang) * spd,
                    2, (3.4 + Math.random() * 2.4) * tam, life,
                    Math.random() * Math.PI, (Math.random() - 0.5) * 5.2, col
                );
            } else if (kind === 4) {
                const ang = Math.random() * TWO_PI;
                const spd = 10 + Math.random() * 22;
                spawnParticula(
                    px + (Math.random() - 0.5) * 5,
                    py + (Math.random() - 0.5) * 5,
                    Math.cos(ang) * spd, Math.sin(ang) * spd - 6,
                    4, (4.4 + Math.random() * 2.6) * tam, life,
                    Math.random() * Math.PI, (Math.random() - 0.5) * 4.0, col
                );
            } else {
                const spread = (Math.random() - 0.5) * 1.1;
                const baseAng = Math.atan2(-dirY, -dirX) + spread;
                const spd = 45 + Math.random() * 85;
                spawnParticula(
                    px, py, Math.cos(baseAng) * spd, Math.sin(baseAng) * spd,
                    3, (5.5 + Math.random() * 5.0) * tam, dur * (0.48 + Math.random() * 0.28),
                    baseAng, 0, col
                );
            }
        }
        lastEmitX = mouseX;
        lastEmitY = mouseY;
    }

    function obtenerFormaEstallido() {
        if (prefs.estallidoForma !== 'auto') return kindDesdeNombre(prefs.estallidoForma);
        if (prefs.estela === 'rombos') return 2;
        if (prefs.estela === 'chispas') return 3;
        if (prefs.estela === 'estrellas') return 4;
        return 0;
    }

    function procesarAccionCola(x, y, tipo) {
        const tam = prefs.tamano;
        const dur = prefs.duracion;

        // Pulso táctil de controles de Gota.io (1 = Espacio/clic der., 2 = W)
        if (tipo === 1 || tipo === 2) {
            const colPulso = prefs.colorModo === 'duo'
                ? PALETTE_SLOT_C2
                : elegirColorNuevo(false);
            if (tipo === 1) {
                spawnOnda(x, y, 36 * tam, Math.max(0.22, dur * 0.65), colPulso, false);
                clickPulse = Math.max(clickPulse, 0.85);
            } else {
                spawnOnda(x, y, 22 * tam, 0.20, colPulso, false);
                clickPulse = Math.max(clickPulse, 0.45);
            }
            return;
        }

        // Clic izquierdo normal
        clickPulse = 1.0;
        const modo = prefs.clic;
        if (modo === 'ninguno') return;

        const colBase = elegirColorNuevo(false);
        if (modo === 'onda' || modo === 'doble' || modo === 'ambos') {
            const esDoble = modo === 'doble';
            spawnOnda(x, y, 42 * tam, Math.max(0.28, dur * (esDoble ? 1.0 : 0.85)), colBase, esDoble);
        }

        if (modo === 'estallido' || modo === 'ambos') {
            const total = Math.round(6 + prefs.cantidad * 8);
            const kind = obtenerFormaEstallido();
            for (let i = 0; i < total; i++) {
                const ang = (TWO_PI * i) / total + (Math.random() - 0.5) * 0.35;
                const spd = (kind === 3 ? 95 : 55) + Math.random() * (kind === 3 ? 95 : 65);
                const col = prefs.colorModo === 'rgb'
                    ? PALETTE_HUE_OFFSET + (((hueDeg + i * (360 / total)) | 0) % 360)
                    : (prefs.colorModo === 'duo' ? COL_DUO_GRADIENT : PALETTE_SLOT_C1);
                spawnParticula(
                    x, y, Math.cos(ang) * spd, Math.sin(ang) * spd,
                    kind,
                    (kind === 3 ? 7.5 : (kind === 4 ? 4.8 : 3.4)) * tam,
                    dur * (0.62 + Math.random() * 0.25),
                    ang,
                    (kind === 2 || kind === 4) ? (Math.random() - 0.5) * 6 : 0,
                    col
                );
            }
        }
    }

    function dibujarEstrella4(cx, cy, s, rot) {
        const inner = s * 0.28;
        const c = Math.cos(rot);
        const sn = Math.sin(rot);
        const c45 = (c - sn) * 0.70710678;
        const s45 = (c + sn) * 0.70710678;

        ctx.beginPath();
        ctx.moveTo(cx + c * s, cy + sn * s);
        ctx.lineTo(cx + c45 * inner, cy + s45 * inner);
        ctx.lineTo(cx - sn * s, cy - c * s);
        ctx.lineTo(cx - s45 * inner, cy + c45 * inner);
        ctx.lineTo(cx - c * s, cy - sn * s);
        ctx.lineTo(cx - c45 * inner, cy - s45 * inner);
        ctx.lineTo(cx + sn * s, cy + c * s);
        ctx.lineTo(cx + s45 * inner, cy - c45 * inner);
        ctx.closePath();
        ctx.fill();
    }

    function drawGlowTile(tileIdx, cx, cy, halfSize, alpha) {
        if (!glowCtx || halfSize <= 0.5 || alpha <= 0.01) return;
        ctx.globalAlpha = alpha;
        ctx.drawImage(
            glowAtlas,
            tileIdx * GLOW_TILE, 0, GLOW_TILE, GLOW_TILE,
            cx - halfSize, cy - halfSize, halfSize * 2, halfSize * 2
        );
    }

    function dibujarOndaAnillo(x, y, maxR, p, colCode, tam, opBase, brillo) {
        const inv = 1 - p;
        const ease = 1 - inv * inv * inv;
        const r = 4 + (maxR - 4) * ease;
        const slot = resolverSlotColor(colCode, p);
        const colStr = COLOR_STRINGS[slot];
        const lwGlow = (4.2 * inv + 1.1) * tam;
        const lwCore = Math.max(0.9, 2.0 * inv * tam);

        if (brillo) {
            ctx.globalAlpha = opBase * inv * 0.24;
            ctx.strokeStyle = colStr;
            ctx.lineWidth = lwGlow;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TWO_PI);
            ctx.stroke();
        }
        ctx.globalAlpha = opBase * inv;
        ctx.strokeStyle = colStr;
        ctx.lineWidth = lwCore;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TWO_PI);
        ctx.stroke();

        expandDirty(x, y, r + (brillo ? lwGlow : lwCore) + 3);
    }

    function despertarIdleRgb() {
        idleTimerId = 0;
        if (!prefs.activo || document.hidden || prefs.puntero === 'ninguno' || prefs.colorModo !== 'rgb') return;
        if (!rafId) rafId = requestAnimationFrame(renderFrame);
    }

    function renderFrame(ahora) {
        rafId = 0;
        if (!debeMostrarAqui(ahora)) {
            limpiarPools();
            limpiarCanvasFull();
            actualizarCursorNativo(ahora);
            return;
        }
        actualizarCursorNativo(ahora);

        // Tope opcional de FPS del overlay (el primer frame al despertar siempre entra directo)
        if (prefs.fpsCap > 0 && lastFrameMs > 0) {
            const minInterval = (1000 / prefs.fpsCap) - 1.5;
            if ((ahora - lastFrameMs) < minInterval) {
                rafId = requestAnimationFrame(renderFrame);
                return;
            }
        }

        const dt = lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (ahora - lastFrameMs) * 0.001)) : 0.016;
        lastFrameMs = ahora;

        if (prefs.colorModo === 'rgb') {
            hueDeg = (hueDeg + dt * 115 * prefs.velocidadRgb) % 360;
        }

        if (clickQueueLen > 0) {
            for (let i = 0; i < clickQueueLen; i++) {
                procesarAccionCola(clickQueueX[i], clickQueueY[i], clickQueueType[i]);
            }
            clickQueueLen = 0;
        }

        // Reactividad de velocidad para la mira
        if (mouseInside && prefs.puntero === 'mira') {
            if (lastSpeedX > -9000) {
                const sdx = mouseX - lastSpeedX;
                const sdy = mouseY - lastSpeedY;
                const speed = Math.sqrt(sdx * sdx + sdy * sdy) / dt;
                const targetSpread = Math.min(8.5, speed * 0.0042);
                miraSpread += (targetSpread - miraSpread) * Math.min(1, dt * 14);
            }
            lastSpeedX = mouseX;
            lastSpeedY = mouseY;
        } else {
            miraSpread = 0;
            lastSpeedX = -9999;
            lastSpeedY = -9999;
        }

        if (mouseInside && prefs.estela !== 'ninguna') {
            if (lastEmitX < -9000) {
                lastEmitX = mouseX;
                lastEmitY = mouseY;
                if (prefs.estela === 'cinta') {
                    agregarPuntoCinta(mouseX, mouseY, true);
                    lastTrailX = mouseX;
                    lastTrailY = mouseY;
                }
            } else {
                const dx = mouseX - lastEmitX;
                const dy = mouseY - lastEmitY;
                const distSq = dx * dx + dy * dy;
                if (distSq >= 9) {
                    const dist = Math.sqrt(distSq);
                    emitirEstela(dx, dy, dist);
                    if (prefs.estela === 'cinta') {
                        lastEmitX = mouseX;
                        lastEmitY = mouseY;
                    }
                }
            }
        }

        if (clickPulse > 0) {
            clickPulse = Math.max(0, clickPulse - dt * 8.5);
        }

        // Dirty rect: borra solo el área usada en el frame anterior
        if (dirtyHasRect) {
            ctx.clearRect(dirtyX, dirtyY, dirtyW, dirtyH);
        }
        fMinX = 1e9;
        fMinY = 1e9;
        fMaxX = -1e9;
        fMaxY = -1e9;

        const opBase = prefs.opacidad;
        const brillo = prefs.brillo;
        const cintaMaxLife = Math.max(0.18, prefs.duracion * 0.62);
        const esLaser = prefs.cintaEstilo === 'laser';
        let algoVivo = false;

        // 1. Cinta suavizada con curvas cuadráticas (+ modo láser)
        if (tCount > 0) {
            const oldestIdx = (tHead - tCount + MAX_TRAIL) % MAX_TRAIL;
            let vivos = 0;
            for (let i = 0; i < tCount; i++) {
                const idx = (oldestIdx + i) % MAX_TRAIL;
                tAge[idx] += dt;
                if (tAge[idx] < cintaMaxLife) {
                    aliveTrailIdx[vivos++] = idx;
                }
            }
            tCount = vivos;

            if (vivos > 0) {
                algoVivo = true;
                const maxW = 4.6 * prefs.tamano;
                const padBase = maxW * (esLaser || brillo ? 2.6 : 1.4) + 5;
                let runStart = 0;

                while (runStart < vivos) {
                    let runEnd = runStart + 1;
                    while (runEnd < vivos && !tBreak[aliveTrailIdx[runEnd]]) {
                        runEnd++;
                    }
                    const runLen = runEnd - runStart;

                    if (runLen >= 2) {
                        for (let k = runStart; k < runEnd; k++) {
                            const idx = aliveTrailIdx[k];
                            const cx = tX[idx];
                            const cy = tY[idx];
                            expandDirty(cx, cy, padBase);

                            const ratio = 1 - tAge[idx] / cintaMaxLife;
                            const slot = resolverSlotColor(tCol[idx], 1 - ratio);
                            const colStr = COLOR_STRINGS[slot];
                            const w = Math.max(0.7, maxW * ratio);

                            let xStart, yStart, xEnd, yEnd, useQuad = false;
                            if (k === runStart) {
                                const nxt = aliveTrailIdx[k + 1];
                                xStart = cx; yStart = cy;
                                xEnd = (cx + tX[nxt]) * 0.5;
                                yEnd = (cy + tY[nxt]) * 0.5;
                            } else if (k === runEnd - 1) {
                                const prv = aliveTrailIdx[k - 1];
                                xStart = (tX[prv] + cx) * 0.5;
                                yStart = (tY[prv] + cy) * 0.5;
                                xEnd = cx; yEnd = cy;
                            } else {
                                const prv = aliveTrailIdx[k - 1];
                                const nxt = aliveTrailIdx[k + 1];
                                xStart = (tX[prv] + cx) * 0.5;
                                yStart = (tY[prv] + cy) * 0.5;
                                xEnd = (cx + tX[nxt]) * 0.5;
                                yEnd = (cy + tY[nxt]) * 0.5;
                                useQuad = true;
                            }

                            if (esLaser) {
                                ctx.globalAlpha = opBase * ratio * (brillo ? 0.5 : 0.38);
                                ctx.strokeStyle = colStr;
                                ctx.lineWidth = w * (brillo ? 2.5 : 1.75);
                                ctx.beginPath();
                                ctx.moveTo(xStart, yStart);
                                if (useQuad) ctx.quadraticCurveTo(cx, cy, xEnd, yEnd);
                                else ctx.lineTo(xEnd, yEnd);
                                ctx.stroke();

                                ctx.globalAlpha = opBase * ratio;
                                ctx.strokeStyle = '#ffffff';
                                ctx.lineWidth = Math.max(0.85, w * 0.48);
                                ctx.beginPath();
                                ctx.moveTo(xStart, yStart);
                                if (useQuad) ctx.quadraticCurveTo(cx, cy, xEnd, yEnd);
                                else ctx.lineTo(xEnd, yEnd);
                                ctx.stroke();
                            } else {
                                if (brillo) {
                                    ctx.globalAlpha = opBase * ratio * 0.26;
                                    ctx.strokeStyle = colStr;
                                    ctx.lineWidth = w * 2.4;
                                    ctx.beginPath();
                                    ctx.moveTo(xStart, yStart);
                                    if (useQuad) ctx.quadraticCurveTo(cx, cy, xEnd, yEnd);
                                    else ctx.lineTo(xEnd, yEnd);
                                    ctx.stroke();
                                }
                                ctx.globalAlpha = opBase * ratio;
                                ctx.strokeStyle = colStr;
                                ctx.lineWidth = w;
                                ctx.beginPath();
                                ctx.moveTo(xStart, yStart);
                                if (useQuad) ctx.quadraticCurveTo(cx, cy, xEnd, yEnd);
                                else ctx.lineTo(xEnd, yEnd);
                                ctx.stroke();
                            }
                        }
                    }
                    runStart = runEnd;
                }
            }
        }

        // 2. Ondas de clic y pulsos de controles (soporte doble onda sin memoria extra)
        if (wAlive > 0) {
            for (let i = 0; i < MAX_WAVES; i++) {
                if (!wActive[i]) continue;
                wAge[i] += dt;
                const p = wAge[i] / wLife[i];
                const esDoble = wDouble[i] === 1;
                if (p >= (esDoble ? 1.26 : 1)) {
                    wActive[i] = 0;
                    wAlive--;
                    continue;
                }
                algoVivo = true;
                if (p < 1) {
                    dibujarOndaAnillo(wX[i], wY[i], wMaxR[i], p, wCol[i], prefs.tamano, opBase, brillo);
                }
                if (esDoble && p > 0.26) {
                    dibujarOndaAnillo(wX[i], wY[i], wMaxR[i] * 0.78, p - 0.26, wCol[i], prefs.tamano, opBase * 0.85, brillo);
                }
            }
        }

        // 3. Partículas (brillo vía sprite atlas en 1 drawImage)
        if (pAlive > 0) {
            const drag = Math.exp(-3.2 * dt);
            for (let i = 0; i < MAX_PART; i++) {
                if (!pActive[i]) continue;
                pAge[i] += dt;
                const p = pAge[i] / pLife[i];
                if (p >= 1) {
                    pActive[i] = 0;
                    pAlive--;
                    continue;
                }
                algoVivo = true;
                pVx[i] *= drag;
                pVy[i] *= drag;
                pX[i] += pVx[i] * dt;
                pY[i] += pVy[i] * dt;

                const inv = 1 - p;
                const kind = pKind[i];
                const px = pX[i];
                const py = pY[i];
                const slot = resolverSlotColor(pCol[i], p);
                const colStr = COLOR_STRINGS[slot];

                if (kind === 0) {
                    const r = pSize[i] * (0.35 + inv * 0.65);
                    if (brillo) {
                        const glowR = r * 2.85;
                        drawGlowTile(slotAGlowTile(slot), px, py, glowR, opBase * inv * 0.85);
                        expandDirty(px, py, glowR + 2);
                    } else {
                        expandDirty(px, py, r + 2);
                    }
                    ctx.globalAlpha = opBase * inv;
                    ctx.fillStyle = colStr;
                    ctx.beginPath();
                    ctx.arc(px, py, r, 0, TWO_PI);
                    ctx.fill();
                } else if (kind === 1) {
                    const r = pSize[i] * (0.55 + p * 1.45);
                    const lw = Math.max(0.9, 1.8 * inv);
                    ctx.globalAlpha = opBase * inv;
                    ctx.strokeStyle = colStr;
                    ctx.lineWidth = lw;
                    ctx.beginPath();
                    ctx.arc(px, py, r, 0, TWO_PI);
                    ctx.stroke();
                    expandDirty(px, py, r + lw + 2);
                } else if (kind === 2) {
                    pRot[i] += pVrot[i] * dt;
                    const s = pSize[i] * (0.4 + inv * 0.6);
                    const c = Math.cos(pRot[i]) * s;
                    const sn = Math.sin(pRot[i]) * s;
                    ctx.globalAlpha = opBase * inv;
                    ctx.fillStyle = colStr;
                    ctx.beginPath();
                    ctx.moveTo(px + c, py + sn);
                    ctx.lineTo(px - sn * 0.72, py + c * 0.72);
                    ctx.lineTo(px - c, py - sn);
                    ctx.lineTo(px + sn * 0.72, py - c * 0.72);
                    ctx.closePath();
                    ctx.fill();
                    expandDirty(px, py, s + 2);
                } else if (kind === 4) {
                    pRot[i] += pVrot[i] * dt;
                    const s = pSize[i] * (0.4 + inv * 0.65);
                    if (brillo) {
                        const glowR = s * 2.15;
                        drawGlowTile(slotAGlowTile(slot), px, py, glowR, opBase * inv * 0.75);
                        expandDirty(px, py, glowR + 2);
                    } else {
                        expandDirty(px, py, s + 2);
                    }
                    ctx.globalAlpha = opBase * inv;
                    ctx.fillStyle = colStr;
                    dibujarEstrella4(px, py, s, pRot[i]);
                } else {
                    const len = pSize[i] * (0.35 + inv * 0.65);
                    const ca = Math.cos(pRot[i]) * len;
                    const sa = Math.sin(pRot[i]) * len;
                    const lw = Math.max(1.0, 2.0 * inv * prefs.tamano);
                    ctx.globalAlpha = opBase * inv;
                    ctx.strokeStyle = colStr;
                    ctx.lineWidth = lw;
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    ctx.lineTo(px + ca, py + sa);
                    ctx.stroke();
                    expandDirty(px + ca * 0.5, py + sa * 0.5, len * 0.6 + lw + 2);
                }
            }
        }

        // 4. Puntero extra reactivo
        const punteroActivo = mouseInside && prefs.puntero !== 'ninguno';
        if (punteroActivo) {
            const pSlot = elegirColorNuevo(true);
            const colStr = COLOR_STRINGS[pSlot];
            const escalaClic = 1 - clickPulse * 0.25;
            const tam = prefs.tamano * escalaClic;

            if (prefs.puntero === 'anillo') {
                const r = 11 * tam;
                if (brillo) {
                    ctx.globalAlpha = opBase * 0.25;
                    ctx.strokeStyle = colStr;
                    ctx.lineWidth = 4.4;
                    ctx.beginPath();
                    ctx.arc(mouseX, mouseY, r, 0, TWO_PI);
                    ctx.stroke();
                }
                ctx.globalAlpha = opBase;
                ctx.strokeStyle = colStr;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, r, 0, TWO_PI);
                ctx.stroke();
                expandDirty(mouseX, mouseY, r + (brillo ? 6 : 3));
            } else if (prefs.puntero === 'mira') {
                const g = (5 + miraSpread) * tam;
                const l = g + 6 * tam;
                ctx.globalAlpha = opBase;
                ctx.strokeStyle = colStr;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(mouseX - l, mouseY); ctx.lineTo(mouseX - g, mouseY);
                ctx.moveTo(mouseX + g, mouseY); ctx.lineTo(mouseX + l, mouseY);
                ctx.moveTo(mouseX, mouseY - l); ctx.lineTo(mouseX, mouseY - g);
                ctx.moveTo(mouseX, mouseY + g); ctx.lineTo(mouseX, mouseY + l);
                ctx.stroke();
                expandDirty(mouseX, mouseY, l + 4);
            } else {
                const r = 3.2 * tam;
                if (brillo) {
                    const glowR = r * 3.0;
                    drawGlowTile(slotAGlowTile(pSlot), mouseX, mouseY, glowR, opBase * 0.85);
                    expandDirty(mouseX, mouseY, glowR + 2);
                } else {
                    expandDirty(mouseX, mouseY, r + 2);
                }
                ctx.globalAlpha = opBase;
                ctx.fillStyle = colStr;
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, r, 0, TWO_PI);
                ctx.fill();
            }
        }

        ctx.globalAlpha = 1;

        if (fMaxX >= fMinX && fMaxY >= fMinY) {
            const pad = 4;
            const x0 = Math.max(0, Math.floor(fMinX - pad));
            const y0 = Math.max(0, Math.floor(fMinY - pad));
            const x1 = Math.min(canvasW, Math.ceil(fMaxX + pad));
            const y1 = Math.min(canvasH, Math.ceil(fMaxY + pad));
            dirtyX = x0;
            dirtyY = y0;
            dirtyW = Math.max(0, x1 - x0);
            dirtyH = Math.max(0, y1 - y0);
            dirtyHasRect = dirtyW > 0 && dirtyH > 0;
        } else {
            dirtyHasRect = false;
        }

        // Reposo inteligente: duerme RGB quieto (~12 Hz) y detiene todo si no hay animación
        const hayAnim = algoVivo || clickPulse > 0 || miraSpread > 0.25;
        if (hayAnim) {
            rafId = requestAnimationFrame(renderFrame);
        } else if (punteroActivo && prefs.colorModo === 'rgb') {
            if ((ahora - lastMoveMs) < 2000) {
                rafId = requestAnimationFrame(renderFrame);
            } else {
                if (idleTimerId) clearTimeout(idleTimerId);
                idleTimerId = setTimeout(despertarIdleRgb, 80);
            }
        } else {
            lastFrameMs = 0;
        }
    }

    function asegurarLoop() {
        if (idleTimerId) {
            clearTimeout(idleTimerId);
            idleTimerId = 0;
        }
        if (rafId || !ctx) return;
        const ahora = performance.now();
        if (!debeMostrarAqui(ahora)) {
            limpiarCanvasFull();
            actualizarCursorNativo(ahora);
            return;
        }
        rafId = requestAnimationFrame(renderFrame);
    }

    function detenerLoopYLimpiar() {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        if (idleTimerId) {
            clearTimeout(idleTimerId);
            idleTimerId = 0;
        }
        lastFrameMs = 0;
        limpiarPools();
        limpiarCanvasFull();
        actualizarCursorNativo(performance.now());
    }

    // === MENÚ SENCILLO NEGRO Y BLANCO (CERO backdrop-filter) ===
    function mostrarToast(msg, esApagado = false) {
        if (!toastEl || !toastTxt) return;
        toastTxt.textContent = msg;
        toastEl.classList.toggle('wf-cfx-off', esApagado);
        toastEl.classList.add('wf-cfx-show');
        clearTimeout(timerToast);
        timerToast = setTimeout(() => toastEl.classList.remove('wf-cfx-show'), 1800);
    }

    function posicionarPanel() {
        if (!panelEl) return;
        const w = panelEl.offsetWidth || 352;
        const h = panelEl.offsetHeight || 440;
        const maxX = Math.max(8, window.innerWidth - w - 8);
        const maxY = Math.max(8, window.innerHeight - Math.min(h, window.innerHeight - 16) - 8);
        const x = prefs.panelX === null ? Math.max(8, window.innerWidth - w - 18) : clampNum(prefs.panelX, 8, maxX, 16);
        const y = prefs.panelY === null ? 64 : clampNum(prefs.panelY, 8, maxY, 64);
        panelEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }

    function setTextIfChanged(el, txt) {
        if (el && el.textContent !== txt) el.textContent = txt;
    }

    function setSliderUI(el, lbl, val, text) {
        if (el && document.activeElement !== el) el.value = String(val);
        if (lbl) lbl.textContent = text;
    }

    function renderTab(id, persistir = false) {
        if (!MODOS_TABS.includes(id)) id = 'efectos';
        tabActiva = id;
        if (persistir && prefs.ultimaTab !== id) {
            prefs.ultimaTab = id;
            guardarPrefs();
        }
        if (!uiRefs) return;
        for (let i = 0; i < uiRefs.tabBtns.length; i++) {
            uiRefs.tabBtns[i].classList.toggle('wf-cfx-on', uiRefs.tabBtns[i].dataset.tab === id);
        }
        for (let i = 0; i < uiRefs.tabPanes.length; i++) {
            uiRefs.tabPanes[i].classList.toggle('wf-cfx-on', uiRefs.tabPanes[i].dataset.pane === id);
        }
    }

    function actualizarEstadoPill() {
        if (!uiRefs) return;
        const ahora = performance.now();
        const visibleAqui = debeMostrarAqui(ahora);
        uiRefs.pillDot.classList.toggle('wf-cfx-live', visibleAqui);
        if (!prefs.activo) {
            setTextIfChanged(uiRefs.pillTxt, 'PAUSA');
        } else if (visibleAqui) {
            setTextIfChanged(uiRefs.pillTxt, 'ACTIVO');
        } else {
            setTextIfChanged(uiRefs.pillTxt, prefs.donde === 'menu' ? 'EN PARTIDA' : 'EN MENÚ');
        }
    }

    function actualizarUI() {
        if (!uiRefs) return;
        actualizarEstadoPill();

        uiRefs.chkActivo.checked = prefs.activo;
        uiRefs.chkPulso.checked = prefs.pulsoControles;
        uiRefs.chkOcultar.checked = prefs.ocultarCursor;
        uiRefs.chkBrillo.checked = prefs.brillo;
        uiRefs.chkAhorro.checked = prefs.ahorroEscala;

        for (let i = 0; i < uiRefs.segs.length; i++) {
            const b = uiRefs.segs[i];
            const k = b.dataset.seg;
            const v = k === 'fpsCap' ? Number(b.dataset.val) : b.dataset.val;
            b.classList.toggle('wf-cfx-on', prefs[k] === v);
        }
        for (let i = 0; i < uiRefs.presets.length; i++) {
            const b = uiRefs.presets[i];
            b.classList.toggle('wf-cfx-on', prefs.presetActivo === b.dataset.preset);
        }
        for (let i = 0; i < uiRefs.swatches.length; i++) {
            const sw = uiRefs.swatches[i];
            sw.classList.toggle('wf-cfx-on', prefs[sw.dataset.target].toLowerCase() === sw.dataset.col);
        }

        setTextIfChanged(uiRefs.hintDonde, HINT_DONDE[prefs.donde] || '');
        setTextIfChanged(uiRefs.hintEstela, HINT_ESTELA[prefs.estela] || '');
        setTextIfChanged(uiRefs.hintClic, HINT_CLIC[prefs.clic] || '');
        setTextIfChanged(uiRefs.hintPuntero, HINT_PUNTERO[prefs.puntero] || '');

        uiRefs.rowCintaEstilo.style.display = prefs.estela === 'cinta' ? 'flex' : 'none';
        uiRefs.rowEstallidoForma.style.display = (prefs.clic === 'estallido' || prefs.clic === 'ambos') ? 'flex' : 'none';
        uiRefs.rowOcultar.style.display = prefs.puntero === 'ninguno' ? 'none' : 'flex';

        uiRefs.boxC1.style.display = prefs.colorModo === 'rgb' ? 'none' : 'flex';
        uiRefs.boxC2.style.display = prefs.colorModo === 'duo' ? 'flex' : 'none';
        uiRefs.rowRgb.style.display = prefs.colorModo === 'rgb' ? 'flex' : 'none';

        if (document.activeElement !== uiRefs.c1) uiRefs.c1.value = prefs.color1;
        if (document.activeElement !== uiRefs.c2) uiRefs.c2.value = prefs.color2;

        setSliderUI(uiRefs.rTam, uiRefs.vTam, Math.round(prefs.tamano * 100), `${prefs.tamano.toFixed(2)}×`);
        setSliderUI(uiRefs.rCant, uiRefs.vCant, Math.round(prefs.cantidad * 100), `${Math.round(prefs.cantidad * 100)}%`);
        setSliderUI(uiRefs.rDur, uiRefs.vDur, Math.round(prefs.duracion * 100), `${prefs.duracion.toFixed(2)} s`);
        setSliderUI(uiRefs.rOp, uiRefs.vOp, Math.round(prefs.opacidad * 100), `${Math.round(prefs.opacidad * 100)}%`);
        setSliderUI(uiRefs.rRgb, uiRefs.vRgb, Math.round(prefs.velocidadRgb * 10), `${prefs.velocidadRgb.toFixed(1)}×`);
    }

    function aplicarCambiosVisuales(reiniciarCinta = false) {
        sincronizarColores();
        redimensionarCanvas();
        if (reiniciarCinta || prefs.estela !== 'cinta') {
            tCount = 0;
            lastTrailX = -9999;
            lastTrailY = -9999;
        }
        lastMenuCheckMs = 0;
        actualizarCursorNativo(performance.now());
        if (!prefs.activo) {
            detenerLoopYLimpiar();
        } else {
            asegurarLoop();
        }
    }

    function exportarConfig() {
        const out = {};
        for (let i = 0; i < EXPORT_KEYS.length; i++) {
            const k = EXPORT_KEYS[i];
            out[k] = prefs[k];
        }
        const payload = EXPORT_PREFIX + JSON.stringify(out);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(payload).then(() => {
                mostrarToast('Configuración copiada', false);
            }).catch(() => {
                window.prompt('Copia tu código de configuración:', payload);
            });
        } else {
            window.prompt('Copia tu código de configuración:', payload);
        }
    }

    function importarConfig() {
        const entrada = window.prompt('Pega el código de Cursor FX (empieza con WFCFX1:):');
        if (!entrada) return;
        const limpia = entrada.trim();
        if (!limpia.startsWith(EXPORT_PREFIX)) {
            mostrarToast('Código inválido', true);
            return;
        }
        try {
            const raw = JSON.parse(limpia.slice(EXPORT_PREFIX.length));
            if (!raw || typeof raw !== 'object') throw new Error('bad');
            const clon = Object.assign({}, prefs);
            sanitizarPrefs(raw, clon, false);
            Object.assign(prefs, clon);
            guardarPrefs();
            aplicarCambiosVisuales(true);
            actualizarUI();
            mostrarToast('Configuración importada', false);
        } catch {
            mostrarToast('No se pudo leer el código', true);
        }
    }

    function abrirPanel() {
        if (!panelEl) return;
        panelAbierto = true;
        actualizarCursorNativo(performance.now());
        renderTab(tabActiva, false);
        actualizarUI();
        panelEl.classList.add('wf-cfx-show');
        posicionarPanel();
        if (!timerEstado) timerEstado = setInterval(actualizarEstadoPill, 400);
    }

    function cerrarPanel() {
        if (!panelEl) return;
        panelAbierto = false;
        panelEl.classList.remove('wf-cfx-show');
        if (timerEstado) {
            clearInterval(timerEstado);
            timerEstado = null;
        }
        lastMenuCheckMs = 0;
        actualizarCursorNativo(performance.now());
    }

    function generarSwatchesHTML(targetKey) {
        let html = '';
        for (let i = 0; i < SWATCHES.length; i++) {
            const c = SWATCHES[i];
            html += `<button type="button" class="wf-cfx-sw" data-swatch="1" data-target="${targetKey}" data-col="${c}" style="background:${c}" title="${c}"></button>`;
        }
        return html;
    }

    function iniciar() {
        if (!document.head || !document.body) {
            setTimeout(iniciar, 50);
            return;
        }
        if (document.getElementById('wf-cfx-canvas')) return;

        // Estilos aislados (#wf-cfx-* y regla opcional html.wf-cfx-nocursor)
        const estilo = document.createElement('style');
        estilo.id = 'wf-cfx-estilos';
        estilo.textContent = `
            #wf-cfx-canvas {
                position: fixed;
                inset: 0;
                width: 100vw;
                height: 100vh;
                pointer-events: none;
                z-index: 999993;
            }

            html.wf-cfx-nocursor,
            html.wf-cfx-nocursor canvas,
            html.wf-cfx-nocursor body {
                cursor: none !important;
            }
            html.wf-cfx-nocursor #wf-cfx-panel,
            html.wf-cfx-nocursor #wf-cfx-panel *,
            html.wf-cfx-nocursor input,
            html.wf-cfx-nocursor textarea,
            html.wf-cfx-nocursor select {
                cursor: auto !important;
            }
            html.wf-cfx-nocursor #wf-cfx-panel button,
            html.wf-cfx-nocursor #wf-cfx-panel a,
            html.wf-cfx-nocursor #wf-cfx-panel label {
                cursor: pointer !important;
            }

            #wf-cfx-panel, #wf-cfx-toast {
                --wf-cfx-font: 'Ubuntu', 'Segoe UI', system-ui, -apple-system, sans-serif;
                --wf-cfx-bg: #0b0b0c;
                --wf-cfx-head: #050506;
                --wf-cfx-card: #131315;
                --wf-cfx-ctrl: #080809;
                --wf-cfx-line: rgba(255, 255, 255, 0.11);
                --wf-cfx-line-2: rgba(255, 255, 255, 0.24);
                --wf-cfx-tx: #f5f5f5;
                --wf-cfx-dim: #9a9a9e;
                --wf-cfx-acc: #ffffff;
                --wf-cfx-acc-tx: #09090b;
                --wf-cfx-off-track: #26262a;
                --wf-cfx-off-knob: #8a8a90;
                font-family: var(--wf-cfx-font);
            }

            #wf-cfx-toast {
                position: fixed;
                bottom: 58px;
                left: 50%;
                transform: translate3d(-50%, 0, 0);
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 7px 14px;
                background: var(--wf-cfx-bg);
                border: 1px solid var(--wf-cfx-line-2);
                border-radius: 6px;
                color: var(--wf-cfx-tx);
                font-size: 12px;
                font-weight: 500;
                box-shadow: 0 10px 26px rgba(0, 0, 0, 0.72);
                pointer-events: none;
                user-select: none;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.14s ease, visibility 0.14s ease;
                z-index: 999998;
            }
            #wf-cfx-toast.wf-cfx-show { opacity: 1; visibility: visible; }
            #wf-cfx-toast .wf-cfx-dot {
                width: 7px; height: 7px; border-radius: 50%; background: var(--wf-cfx-acc);
            }
            #wf-cfx-toast.wf-cfx-off .wf-cfx-dot {
                background: transparent; border: 1.5px solid var(--wf-cfx-dim);
            }

            #wf-cfx-panel, #wf-cfx-panel * { box-sizing: border-box; }
            #wf-cfx-panel {
                position: fixed;
                left: 0;
                top: 0;
                width: 352px;
                max-width: calc(100vw - 16px);
                max-height: calc(100vh - 16px);
                display: none;
                flex-direction: column;
                border-radius: 8px;
                background: var(--wf-cfx-bg);
                border: 1px solid var(--wf-cfx-line-2);
                border-top: 2px solid var(--wf-cfx-acc);
                box-shadow: 0 18px 44px rgba(0, 0, 0, 0.85);
                color: var(--wf-cfx-tx);
                font-size: 12px;
                line-height: 1.35;
                user-select: none;
                overflow: hidden;
                z-index: 999999;
            }
            #wf-cfx-panel.wf-cfx-show { display: flex; }

            #wf-cfx-panel .wf-cfx-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 9px 12px;
                background: var(--wf-cfx-head);
                border-bottom: 1px solid var(--wf-cfx-line);
                cursor: grab;
                flex-shrink: 0;
            }
            #wf-cfx-panel .wf-cfx-head:active { cursor: grabbing; }
            #wf-cfx-panel .wf-cfx-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
            #wf-cfx-panel .wf-cfx-title-wrap strong {
                font-size: 12.5px;
                font-weight: 700;
                letter-spacing: 0.45px;
                color: var(--wf-cfx-acc);
                white-space: nowrap;
            }
            #wf-cfx-panel .wf-cfx-ver {
                font-size: 9.5px;
                color: var(--wf-cfx-dim);
                font-weight: 600;
            }
            #wf-cfx-panel .wf-cfx-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 2px 7px;
                border-radius: 99px;
                background: var(--wf-cfx-card);
                border: 1px solid var(--wf-cfx-line);
                font-size: 9.5px;
                font-weight: 700;
                letter-spacing: 0.35px;
                color: var(--wf-cfx-dim);
            }
            #wf-cfx-panel .wf-cfx-pdot { width: 6px; height: 6px; border-radius: 50%; background: #52525b; }
            #wf-cfx-panel .wf-cfx-pdot.wf-cfx-live { background: #ffffff; }
            #wf-cfx-panel .wf-cfx-close {
                appearance: none;
                width: 24px;
                height: 24px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border: 1px solid transparent;
                border-radius: 5px;
                background: transparent;
                color: var(--wf-cfx-dim);
                font-size: 13px;
                cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-close:hover {
                background: var(--wf-cfx-card);
                color: var(--wf-cfx-acc);
                border-color: var(--wf-cfx-line-2);
            }

            #wf-cfx-panel .wf-cfx-tabs {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 4px;
                padding: 7px 12px 0;
                background: var(--wf-cfx-head);
                border-bottom: 1px solid var(--wf-cfx-line);
                flex-shrink: 0;
            }
            #wf-cfx-panel .wf-cfx-tab {
                appearance: none;
                padding: 7px 6px;
                border: none;
                border-bottom: 2px solid transparent;
                border-radius: 5px 5px 0 0;
                background: transparent;
                color: var(--wf-cfx-dim);
                font-family: inherit;
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-tab:hover { color: var(--wf-cfx-tx); background: rgba(255, 255, 255, 0.05); }
            #wf-cfx-panel .wf-cfx-tab.wf-cfx-on {
                color: var(--wf-cfx-acc);
                background: var(--wf-cfx-bg);
                border-bottom-color: var(--wf-cfx-acc);
            }

            #wf-cfx-panel .wf-cfx-body {
                padding: 11px 12px;
                overflow-y: auto;
                max-height: min(540px, calc(100vh - 130px));
                scrollbar-width: thin;
                scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
            }
            #wf-cfx-panel .wf-cfx-body::-webkit-scrollbar { width: 5px; }
            #wf-cfx-panel .wf-cfx-body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 3px; }

            #wf-cfx-panel .wf-cfx-pane { display: none; flex-direction: column; gap: 9px; }
            #wf-cfx-panel .wf-cfx-pane.wf-cfx-on { display: flex; }

            #wf-cfx-panel .wf-cfx-master {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 9px 10px;
                border-radius: 6px;
                background: var(--wf-cfx-card);
                border: 1px solid var(--wf-cfx-line);
                cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-master:hover { border-color: var(--wf-cfx-line-2); }
            #wf-cfx-panel .wf-cfx-master-lbl {
                display: flex;
                align-items: center;
                gap: 7px;
                font-size: 12.2px;
                font-weight: 600;
                color: var(--wf-cfx-acc);
            }
            #wf-cfx-panel .wf-cfx-switch { position: relative; width: 36px; height: 20px; flex-shrink: 0; }
            #wf-cfx-panel .wf-cfx-switch input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; z-index: 2; }
            #wf-cfx-panel .wf-cfx-switch i {
                display: block; width: 100%; height: 100%; border-radius: 99px;
                background: var(--wf-cfx-off-track); border: 1px solid var(--wf-cfx-line);
                transition: background-color 0.14s ease;
            }
            #wf-cfx-panel .wf-cfx-switch i::after {
                content: ""; position: absolute; top: 3px; left: 3px;
                width: 14px; height: 14px; border-radius: 50%; background: var(--wf-cfx-off-knob);
                transition: transform 0.14s ease, background-color 0.14s ease;
            }
            #wf-cfx-panel .wf-cfx-switch input:checked + i { background: var(--wf-cfx-acc); border-color: var(--wf-cfx-acc); }
            #wf-cfx-panel .wf-cfx-switch input:checked + i::after { transform: translateX(16px); background: var(--wf-cfx-acc-tx); }

            #wf-cfx-panel .wf-cfx-sec {
                display: flex;
                flex-direction: column;
                gap: 6px;
                padding: 9px;
                border-radius: 6px;
                background: var(--wf-cfx-card);
                border: 1px solid var(--wf-cfx-line);
            }
            #wf-cfx-panel .wf-cfx-stitle {
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 11px;
                font-weight: 600;
                color: var(--wf-cfx-dim);
            }
            #wf-cfx-panel .wf-cfx-subrow {
                display: flex;
                flex-direction: column;
                gap: 4px;
                padding-top: 2px;
            }
            #wf-cfx-panel .wf-cfx-sublbl {
                font-size: 10px;
                color: var(--wf-cfx-dim);
                font-weight: 600;
            }
            #wf-cfx-panel .wf-cfx-hint {
                margin: 0;
                font-size: 10px;
                line-height: 1.3;
                color: var(--wf-cfx-dim);
            }
            #wf-cfx-panel .wf-cfx-kbd {
                padding: 1px 5px;
                border-radius: 4px;
                background: var(--wf-cfx-ctrl);
                border: 1px solid var(--wf-cfx-line-2);
                color: var(--wf-cfx-tx);
                font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
                font-size: 9.5px;
                font-weight: 600;
            }

            #wf-cfx-panel .wf-cfx-seg {
                display: grid;
                grid-auto-flow: column;
                grid-auto-columns: 1fr;
                gap: 3px;
                padding: 3px;
                border-radius: 6px;
                background: var(--wf-cfx-ctrl);
                border: 1px solid var(--wf-cfx-line);
            }
            #wf-cfx-panel .wf-cfx-seg button,
            #wf-cfx-panel .wf-cfx-btn {
                appearance: none;
                border: 1px solid transparent;
                border-radius: 4px;
                background: transparent;
                color: var(--wf-cfx-dim);
                font-family: inherit;
                font-size: 10.6px;
                font-weight: 600;
                padding: 5px 3px;
                cursor: pointer;
                text-align: center;
                white-space: nowrap;
            }
            #wf-cfx-panel .wf-cfx-seg button:hover { color: var(--wf-cfx-acc); background: rgba(255, 255, 255, 0.08); }
            #wf-cfx-panel .wf-cfx-seg button.wf-cfx-on {
                background: var(--wf-cfx-acc);
                border-color: var(--wf-cfx-acc);
                color: var(--wf-cfx-acc-tx);
            }

            #wf-cfx-panel .wf-cfx-grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
            #wf-cfx-panel .wf-cfx-grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
            #wf-cfx-panel .wf-cfx-presets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
            #wf-cfx-panel .wf-cfx-btn {
                background: var(--wf-cfx-ctrl);
                border-color: var(--wf-cfx-line-2);
                color: var(--wf-cfx-tx);
                padding: 6px 4px;
                font-size: 10.5px;
            }
            #wf-cfx-panel .wf-cfx-btn:hover { background: rgba(255, 255, 255, 0.12); color: var(--wf-cfx-acc); border-color: rgba(255, 255, 255, 0.42); }
            #wf-cfx-panel .wf-cfx-btn.wf-cfx-on { background: var(--wf-cfx-acc); border-color: var(--wf-cfx-acc); color: var(--wf-cfx-acc-tx); }

            #wf-cfx-panel .wf-cfx-colbox {
                display: flex;
                flex-direction: column;
                gap: 5px;
                padding: 6px 8px;
                border-radius: 5px;
                background: var(--wf-cfx-ctrl);
                border: 1px solid var(--wf-cfx-line);
            }
            #wf-cfx-panel .wf-cfx-coltop {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 11px;
                color: var(--wf-cfx-tx);
            }
            #wf-cfx-panel .wf-cfx-coltop input[type="color"] {
                width: 28px; height: 20px; padding: 0;
                border: 1px solid var(--wf-cfx-line-2); border-radius: 4px;
                background: transparent; cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-swrow {
                display: grid;
                grid-template-columns: repeat(8, 1fr);
                gap: 5px;
            }
            #wf-cfx-panel .wf-cfx-sw {
                appearance: none;
                width: 100%;
                height: 16px;
                border-radius: 4px;
                border: 1px solid rgba(255, 255, 255, 0.25);
                padding: 0;
                cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-sw.wf-cfx-on {
                outline: 2px solid #ffffff;
                outline-offset: 1px;
            }
            #wf-cfx-panel .wf-cfx-colrow {
                display: flex;
                flex-direction: column;
                gap: 4px;
                padding: 7px 8px;
                border-radius: 5px;
                background: var(--wf-cfx-ctrl);
                border: 1px solid var(--wf-cfx-line);
            }

            #wf-cfx-panel .wf-cfx-srow { display: flex; flex-direction: column; gap: 3px; }
            #wf-cfx-panel .wf-cfx-shead { display: flex; justify-content: space-between; font-size: 11px; color: var(--wf-cfx-tx); }
            #wf-cfx-panel .wf-cfx-shead b { color: var(--wf-cfx-acc); font-weight: 700; font-variant-numeric: tabular-nums; }
            #wf-cfx-panel .wf-cfx-srow input[type="range"] {
                width: 100%; height: 5px; margin: 2px 0; appearance: none;
                border-radius: 99px; background: var(--wf-cfx-off-track); outline: none; cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-srow input[type="range"]::-webkit-slider-thumb {
                appearance: none; width: 14px; height: 14px; border-radius: 50%;
                background: var(--wf-cfx-acc); border: 2px solid var(--wf-cfx-bg); cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-srow input[type="range"]::-moz-range-thumb {
                width: 14px; height: 14px; border-radius: 50%;
                background: var(--wf-cfx-acc); border: 2px solid var(--wf-cfx-bg); cursor: pointer;
            }

            #wf-cfx-panel .wf-cfx-trow {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 6px 8px;
                border-radius: 5px;
                background: var(--wf-cfx-ctrl);
                border: 1px solid var(--wf-cfx-line);
                cursor: pointer;
            }
            #wf-cfx-panel .wf-cfx-trow:hover { border-color: var(--wf-cfx-line-2); }
            #wf-cfx-panel .wf-cfx-tinfo { display: flex; flex-direction: column; gap: 1px; }
            #wf-cfx-panel .wf-cfx-tinfo b { font-size: 11px; font-weight: 600; color: var(--wf-cfx-tx); }
            #wf-cfx-panel .wf-cfx-tinfo small { font-size: 9.5px; color: var(--wf-cfx-dim); }

            #wf-cfx-panel .wf-cfx-foot {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 7px 12px;
                background: var(--wf-cfx-head);
                border-top: 1px solid var(--wf-cfx-line);
                font-size: 10px;
                color: var(--wf-cfx-dim);
                flex-shrink: 0;
            }
            #wf-cfx-panel .wf-cfx-foot a { color: var(--wf-cfx-acc); text-decoration: none; font-weight: 700; }
            #wf-cfx-panel .wf-cfx-foot a:hover { text-decoration: underline; }
        `;
        document.head.appendChild(estilo);

        // Canvas único fijo
        canvas = document.createElement('canvas');
        canvas.id = 'wf-cfx-canvas';
        ctx = canvas.getContext('2d', { alpha: true });
        document.body.appendChild(canvas);
        redimensionarCanvas();

        // Toast discreto
        toastEl = document.createElement('div');
        toastEl.id = 'wf-cfx-toast';
        toastEl.innerHTML = '<span class="wf-cfx-dot"></span><span id="wf-cfx-toast-txt"></span>';
        document.body.appendChild(toastEl);
        toastTxt = toastEl.querySelector('#wf-cfx-toast-txt');

        // Menú sencillo negro y blanco (F4)
        panelEl = document.createElement('div');
        panelEl.id = 'wf-cfx-panel';
        panelEl.innerHTML = `
            <div class="wf-cfx-head" id="wf-cfx-drag">
                <div class="wf-cfx-title-wrap">
                    <strong>CURSOR FX</strong>
                    <span class="wf-cfx-ver">v1.1</span>
                    <span class="wf-cfx-pill"><span class="wf-cfx-pdot" id="wf-cfx-pdot"></span><span id="wf-cfx-ptxt">ACTIVO</span></span>
                </div>
                <button type="button" class="wf-cfx-close" id="wf-cfx-cerrar" title="Cerrar (Esc)">✕</button>
            </div>

            <div class="wf-cfx-tabs">
                <button type="button" class="wf-cfx-tab" data-tab="efectos">Efectos</button>
                <button type="button" class="wf-cfx-tab" data-tab="estilo">Estilo</button>
            </div>

            <div class="wf-cfx-body">
                <!-- PESTAÑA 1: EFECTOS -->
                <div class="wf-cfx-pane" data-pane="efectos">
                    <label class="wf-cfx-master">
                        <span class="wf-cfx-master-lbl">Activar efectos <kbd class="wf-cfx-kbd">F4</kbd></span>
                        <span class="wf-cfx-switch"><input type="checkbox" id="wf-cfx-activo"><i></i></span>
                    </label>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Perfiles rápidos</span></div>
                        <div class="wf-cfx-presets">
                            <button type="button" class="wf-cfx-btn" data-preset="tactico" title="Cinta blanca limpia, onda y mira reactiva">Táctico</button>
                            <button type="button" class="wf-cfx-btn" data-preset="rgb" title="Puntos RGB con brillo suave, estrellas y anillo">RGB</button>
                            <button type="button" class="wf-cfx-btn" data-preset="neon" title="Cinta láser cian→morado y doble onda">Neón</button>
                            <button type="button" class="wf-cfx-btn" data-preset="sigilo" title="Discreto y ultra ligero">Sigilo</button>
                            <button type="button" class="wf-cfx-btn" data-preset="minimal" title="Solo anillo y onda de clic">Minimal</button>
                        </div>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Mostrar en</span></div>
                        <div class="wf-cfx-seg">
                            <button type="button" data-seg="donde" data-val="siempre">Siempre</button>
                            <button type="button" data-seg="donde" data-val="menu">Solo menú</button>
                            <button type="button" data-seg="donde" data-val="partida">Partida</button>
                        </div>
                        <p class="wf-cfx-hint" id="wf-cfx-hint-donde"></p>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Al mover el cursor</span></div>
                        <div class="wf-cfx-grid4">
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="ninguna">Nada</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="cinta">Cinta</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="puntos">Puntos</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="aros">Aros</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="rombos">Rombos</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="estrellas">Estrellas</button>
                            <button type="button" class="wf-cfx-btn" data-seg="estela" data-val="chispas">Chispas</button>
                        </div>
                        <div class="wf-cfx-subrow" id="wf-cfx-row-cinta-estilo">
                            <span class="wf-cfx-sublbl">Estilo de cinta</span>
                            <div class="wf-cfx-seg">
                                <button type="button" data-seg="cintaEstilo" data-val="normal">Normal</button>
                                <button type="button" data-seg="cintaEstilo" data-val="laser">Láser (núcleo blanco)</button>
                            </div>
                        </div>
                        <p class="wf-cfx-hint" id="wf-cfx-hint-estela"></p>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Al hacer clic</span></div>
                        <div class="wf-cfx-seg">
                            <button type="button" data-seg="clic" data-val="ninguno">Nada</button>
                            <button type="button" data-seg="clic" data-val="onda">Onda</button>
                            <button type="button" data-seg="clic" data-val="doble">Doble</button>
                            <button type="button" data-seg="clic" data-val="estallido">Ráfaga</button>
                            <button type="button" data-seg="clic" data-val="ambos">Ambos</button>
                        </div>
                        <div class="wf-cfx-subrow" id="wf-cfx-row-estallido-forma">
                            <span class="wf-cfx-sublbl">Forma de la ráfaga</span>
                            <div class="wf-cfx-seg">
                                <button type="button" data-seg="estallidoForma" data-val="auto">Auto</button>
                                <button type="button" data-seg="estallidoForma" data-val="puntos">Puntos</button>
                                <button type="button" data-seg="estallidoForma" data-val="rombos">Rombos</button>
                                <button type="button" data-seg="estallidoForma" data-val="estrellas">Estrel.</button>
                                <button type="button" data-seg="estallidoForma" data-val="chispas">Chispas</button>
                            </div>
                        </div>
                        <p class="wf-cfx-hint" id="wf-cfx-hint-clic"></p>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Puntero extra y controles</span></div>
                        <div class="wf-cfx-seg">
                            <button type="button" data-seg="puntero" data-val="ninguno">Nada</button>
                            <button type="button" data-seg="puntero" data-val="anillo">Anillo</button>
                            <button type="button" data-seg="puntero" data-val="mira">Mira</button>
                            <button type="button" data-seg="puntero" data-val="punto">Punto</button>
                        </div>
                        <p class="wf-cfx-hint" id="wf-cfx-hint-puntero"></p>

                        <label class="wf-cfx-trow" id="wf-cfx-row-ocultar" title="Solo oculta el cursor nativo mientras juegas; regresa en el menú y al abrir F4">
                            <span class="wf-cfx-tinfo">
                                <b>Ocultar cursor nativo jugando</b>
                                <small>Vuelve en menú, al abrir F4 o cambiar de pestaña.</small>
                            </span>
                            <span class="wf-cfx-switch"><input type="checkbox" id="wf-cfx-ocultar"><i></i></span>
                        </label>

                        <label class="wf-cfx-trow" title="Agrega un micro-pulso en el cursor al usar Espacio, W o clic derecho en partida">
                            <span class="wf-cfx-tinfo">
                                <b>Pulso en Espacio / W / clic der.</b>
                                <small>Onda ligera sincronizada con split y feed.</small>
                            </span>
                            <span class="wf-cfx-switch"><input type="checkbox" id="wf-cfx-pulso"><i></i></span>
                        </label>
                    </div>
                </div>

                <!-- PESTAÑA 2: ESTILO -->
                <div class="wf-cfx-pane" data-pane="estilo">
                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Color</span></div>
                        <div class="wf-cfx-seg">
                            <button type="button" data-seg="colorModo" data-val="fijo">1 color</button>
                            <button type="button" data-seg="colorModo" data-val="duo">Degradado</button>
                            <button type="button" data-seg="colorModo" data-val="rgb">RGB</button>
                        </div>
                        <div class="wf-cfx-colbox" id="wf-cfx-box-c1">
                            <div class="wf-cfx-coltop">
                                <span>Color principal</span>
                                <input type="color" id="wf-cfx-c1">
                            </div>
                            <div class="wf-cfx-swrow">${generarSwatchesHTML('color1')}</div>
                        </div>
                        <div class="wf-cfx-colbox" id="wf-cfx-box-c2">
                            <div class="wf-cfx-coltop">
                                <span>Segundo color (degradado)</span>
                                <input type="color" id="wf-cfx-c2">
                            </div>
                            <div class="wf-cfx-swrow">${generarSwatchesHTML('color2')}</div>
                        </div>
                        <div class="wf-cfx-colrow" id="wf-cfx-row-rgb">
                            <div class="wf-cfx-srow">
                                <div class="wf-cfx-shead"><span>Velocidad RGB</span><b id="wf-cfx-v-rgb">1.1×</b></div>
                                <input type="range" id="wf-cfx-r-rgb" min="3" max="30" step="1">
                            </div>
                        </div>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Ajustes</span></div>
                        <div class="wf-cfx-srow">
                            <div class="wf-cfx-shead"><span>Tamaño</span><b id="wf-cfx-v-tam">1.00×</b></div>
                            <input type="range" id="wf-cfx-r-tam" min="50" max="200" step="5">
                        </div>
                        <div class="wf-cfx-srow">
                            <div class="wf-cfx-shead"><span>Cantidad</span><b id="wf-cfx-v-cant">70%</b></div>
                            <input type="range" id="wf-cfx-r-cant" min="25" max="100" step="5">
                        </div>
                        <div class="wf-cfx-srow">
                            <div class="wf-cfx-shead"><span>Duración</span><b id="wf-cfx-v-dur">0.55 s</b></div>
                            <input type="range" id="wf-cfx-r-dur" min="20" max="100" step="5">
                        </div>
                        <div class="wf-cfx-srow">
                            <div class="wf-cfx-shead"><span>Opacidad</span><b id="wf-cfx-v-op">85%</b></div>
                            <input type="range" id="wf-cfx-r-op" min="20" max="100" step="5">
                        </div>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Rendimiento</span></div>
                        <div class="wf-cfx-subrow">
                            <span class="wf-cfx-sublbl">Tope de FPS del efecto (útil en 144/240 Hz)</span>
                            <div class="wf-cfx-seg">
                                <button type="button" data-seg="fpsCap" data-val="0">Nativo</button>
                                <button type="button" data-seg="fpsCap" data-val="60">60 FPS</button>
                                <button type="button" data-seg="fpsCap" data-val="30">30 FPS</button>
                            </div>
                        </div>
                        <label class="wf-cfx-trow" title="Usa sprites pre-renderizados en memoria sin usar shadowBlur">
                            <span class="wf-cfx-tinfo">
                                <b>Brillo suave (atlas)</b>
                                <small>Resplandor ligero en 1 solo dibujo, sin blur.</small>
                            </span>
                            <span class="wf-cfx-switch"><input type="checkbox" id="wf-cfx-brillo"><i></i></span>
                        </label>
                        <label class="wf-cfx-trow" title="Limita la resolución del canvas a 1× (ideal para laptops o monitores 2K/4K)">
                            <span class="wf-cfx-tinfo">
                                <b>Modo ultra ligero</b>
                                <small>Escala 1× en el canvas para equipos modestos.</small>
                            </span>
                            <span class="wf-cfx-switch"><input type="checkbox" id="wf-cfx-ahorro"><i></i></span>
                        </label>
                    </div>

                    <div class="wf-cfx-sec">
                        <div class="wf-cfx-stitle"><span>Respaldo rápido</span></div>
                        <div class="wf-cfx-grid2">
                            <button type="button" class="wf-cfx-btn" id="wf-cfx-export">Copiar config</button>
                            <button type="button" class="wf-cfx-btn" id="wf-cfx-import">Importar</button>
                        </div>
                    </div>

                    <div class="wf-cfx-grid2">
                        <button type="button" class="wf-cfx-btn" id="wf-cfx-center">Centrar</button>
                        <button type="button" class="wf-cfx-btn" id="wf-cfx-reset">Restablecer</button>
                    </div>
                </div>
            </div>

            <div class="wf-cfx-foot">
                <span>Hecho por <a href="${URL_CANAL}" target="_blank" rel="noopener noreferrer">${AUTOR_OFICIAL}</a> · © 2026</span>
                <span><kbd class="wf-cfx-kbd">F4</kbd> Menú</span>
            </div>
        `;
        document.body.appendChild(panelEl);

        uiRefs = {
            pillDot: panelEl.querySelector('#wf-cfx-pdot'),
            pillTxt: panelEl.querySelector('#wf-cfx-ptxt'),
            tabBtns: Array.from(panelEl.querySelectorAll('.wf-cfx-tab')),
            tabPanes: Array.from(panelEl.querySelectorAll('.wf-cfx-pane')),
            chkActivo: panelEl.querySelector('#wf-cfx-activo'),
            chkPulso: panelEl.querySelector('#wf-cfx-pulso'),
            chkOcultar: panelEl.querySelector('#wf-cfx-ocultar'),
            chkBrillo: panelEl.querySelector('#wf-cfx-brillo'),
            chkAhorro: panelEl.querySelector('#wf-cfx-ahorro'),
            segs: Array.from(panelEl.querySelectorAll('button[data-seg]')),
            presets: Array.from(panelEl.querySelectorAll('button[data-preset]')),
            swatches: Array.from(panelEl.querySelectorAll('button[data-swatch]')),
            hintDonde: panelEl.querySelector('#wf-cfx-hint-donde'),
            hintEstela: panelEl.querySelector('#wf-cfx-hint-estela'),
            hintClic: panelEl.querySelector('#wf-cfx-hint-clic'),
            hintPuntero: panelEl.querySelector('#wf-cfx-hint-puntero'),
            rowCintaEstilo: panelEl.querySelector('#wf-cfx-row-cinta-estilo'),
            rowEstallidoForma: panelEl.querySelector('#wf-cfx-row-estallido-forma'),
            rowOcultar: panelEl.querySelector('#wf-cfx-row-ocultar'),
            boxC1: panelEl.querySelector('#wf-cfx-box-c1'),
            boxC2: panelEl.querySelector('#wf-cfx-box-c2'),
            rowRgb: panelEl.querySelector('#wf-cfx-row-rgb'),
            c1: panelEl.querySelector('#wf-cfx-c1'),
            c2: panelEl.querySelector('#wf-cfx-c2'),
            rRgb: panelEl.querySelector('#wf-cfx-r-rgb'), vRgb: panelEl.querySelector('#wf-cfx-v-rgb'),
            rTam: panelEl.querySelector('#wf-cfx-r-tam'), vTam: panelEl.querySelector('#wf-cfx-v-tam'),
            rCant: panelEl.querySelector('#wf-cfx-r-cant'), vCant: panelEl.querySelector('#wf-cfx-v-cant'),
            rDur: panelEl.querySelector('#wf-cfx-r-dur'), vDur: panelEl.querySelector('#wf-cfx-v-dur'),
            rOp: panelEl.querySelector('#wf-cfx-r-op'), vOp: panelEl.querySelector('#wf-cfx-v-op')
        };

        // Evita que clics o rueda dentro del menú se filtren al juego
        ['mousedown', 'mouseup', 'pointerdown', 'wheel'].forEach((ev) => {
            panelEl.addEventListener(ev, (e) => e.stopPropagation());
        });

        // Arrastre por la cabecera
        const dragHead = panelEl.querySelector('#wf-cfx-drag');
        let dragging = false;
        let dragOffX = 0;
        let dragOffY = 0;

        dragHead.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button')) return;
            dragging = true;
            const r = panelEl.getBoundingClientRect();
            dragOffX = e.clientX - r.left;
            dragOffY = e.clientY - r.top;
            try { dragHead.setPointerCapture(e.pointerId); } catch {}
        });
        dragHead.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const maxX = Math.max(8, window.innerWidth - panelEl.offsetWidth - 8);
            const maxY = Math.max(8, window.innerHeight - 60);
            prefs.panelX = Math.round(clampNum(e.clientX - dragOffX, 8, maxX, 16));
            prefs.panelY = Math.round(clampNum(e.clientY - dragOffY, 8, maxY, 64));
            panelEl.style.transform = `translate3d(${prefs.panelX}px, ${prefs.panelY}px, 0)`;
        });
        const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            guardarPrefs();
        };
        dragHead.addEventListener('pointerup', endDrag);
        dragHead.addEventListener('pointercancel', endDrag);

        // Eventos del panel
        panelEl.addEventListener('change', (e) => {
            const t = e.target;
            if (!t) return;
            if (t.id === 'wf-cfx-activo') {
                prefs.activo = Boolean(t.checked);
                guardarPrefs();
                aplicarCambiosVisuales(true);
                mostrarToast(prefs.activo ? 'Cursor FX: Activado' : 'Cursor FX: En pausa', !prefs.activo);
                actualizarUI();
            } else if (t.id === 'wf-cfx-pulso') {
                prefs.pulsoControles = Boolean(t.checked);
                guardarPrefs();
                actualizarUI();
            } else if (t.id === 'wf-cfx-ocultar') {
                prefs.ocultarCursor = Boolean(t.checked);
                guardarPrefs();
                actualizarCursorNativo(performance.now());
                actualizarUI();
            } else if (t.id === 'wf-cfx-brillo') {
                prefs.brillo = Boolean(t.checked);
                prefs.presetActivo = 'custom';
                guardarPrefs();
                aplicarCambiosVisuales();
                actualizarUI();
            } else if (t.id === 'wf-cfx-ahorro') {
                prefs.ahorroEscala = Boolean(t.checked);
                guardarPrefs();
                aplicarCambiosVisuales();
                actualizarUI();
            } else if (t.type === 'range' || t.type === 'color') {
                guardarPrefs();
            }
        });

        panelEl.addEventListener('input', (e) => {
            e.stopPropagation();
            const t = e.target;
            if (t.id === 'wf-cfx-c1') {
                prefs.color1 = t.value.toLowerCase();
                prefs.presetActivo = 'custom';
                sincronizarColores();
                asegurarLoop();
            } else if (t.id === 'wf-cfx-c2') {
                prefs.color2 = t.value.toLowerCase();
                prefs.presetActivo = 'custom';
                sincronizarColores();
                asegurarLoop();
            } else if (t.id === 'wf-cfx-r-rgb') {
                prefs.velocidadRgb = parseFloat(t.value) / 10;
                prefs.presetActivo = 'custom';
                uiRefs.vRgb.textContent = `${prefs.velocidadRgb.toFixed(1)}×`;
            } else if (t.id === 'wf-cfx-r-tam') {
                prefs.tamano = parseFloat(t.value) / 100;
                prefs.presetActivo = 'custom';
                uiRefs.vTam.textContent = `${prefs.tamano.toFixed(2)}×`;
                asegurarLoop();
            } else if (t.id === 'wf-cfx-r-cant') {
                prefs.cantidad = parseFloat(t.value) / 100;
                prefs.presetActivo = 'custom';
                uiRefs.vCant.textContent = `${Math.round(prefs.cantidad * 100)}%`;
            } else if (t.id === 'wf-cfx-r-dur') {
                prefs.duracion = parseFloat(t.value) / 100;
                prefs.presetActivo = 'custom';
                uiRefs.vDur.textContent = `${prefs.duracion.toFixed(2)} s`;
            } else if (t.id === 'wf-cfx-r-op') {
                prefs.opacidad = parseFloat(t.value) / 100;
                prefs.presetActivo = 'custom';
                uiRefs.vOp.textContent = `${Math.round(prefs.opacidad * 100)}%`;
                asegurarLoop();
            }
            for (let i = 0; i < uiRefs.presets.length; i++) {
                uiRefs.presets[i].classList.toggle('wf-cfx-on', prefs.presetActivo === uiRefs.presets[i].dataset.preset);
            }
            for (let i = 0; i < uiRefs.swatches.length; i++) {
                const sw = uiRefs.swatches[i];
                sw.classList.toggle('wf-cfx-on', prefs[sw.dataset.target].toLowerCase() === sw.dataset.col);
            }
        });

        panelEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.target.closest('#wf-cfx-cerrar')) {
                cerrarPanel();
                return;
            }
            const tabBtn = e.target.closest('.wf-cfx-tab');
            if (tabBtn) {
                renderTab(tabBtn.dataset.tab, true);
                return;
            }
            const swBtn = e.target.closest('button[data-swatch]');
            if (swBtn) {
                prefs[swBtn.dataset.target] = swBtn.dataset.col;
                prefs.presetActivo = 'custom';
                guardarPrefs();
                aplicarCambiosVisuales();
                actualizarUI();
                return;
            }
            const presetBtn = e.target.closest('button[data-preset]');
            if (presetBtn) {
                const pid = presetBtn.dataset.preset;
                const p = PRESETS[pid];
                if (p) {
                    Object.assign(prefs, p);
                    prefs.presetActivo = pid;
                    guardarPrefs();
                    aplicarCambiosVisuales(true);
                    mostrarToast(`Perfil: ${PRESET_LABELS[pid]}`, false);
                    actualizarUI();
                }
                return;
            }
            const segBtn = e.target.closest('button[data-seg]');
            if (segBtn) {
                const k = segBtn.dataset.seg;
                const v = k === 'fpsCap' ? Number(segBtn.dataset.val) : segBtn.dataset.val;
                prefs[k] = v;
                if (ESTILO_KEYS.has(k)) prefs.presetActivo = 'custom';
                guardarPrefs();
                aplicarCambiosVisuales(k === 'estela' || k === 'cintaEstilo');
                actualizarUI();
                return;
            }
            if (e.target.closest('#wf-cfx-export')) {
                exportarConfig();
            } else if (e.target.closest('#wf-cfx-import')) {
                importarConfig();
            } else if (e.target.closest('#wf-cfx-center')) {
                const w = panelEl.offsetWidth || 352;
                const h = panelEl.offsetHeight || 440;
                prefs.panelX = Math.max(8, Math.round((window.innerWidth - w) * 0.5));
                prefs.panelY = Math.max(20, Math.round((window.innerHeight - h) * 0.5));
                guardarPrefs();
                posicionarPanel();
                mostrarToast('Menú centrado', false);
            } else if (e.target.closest('#wf-cfx-reset')) {
                Object.assign(prefs, crearDefaults());
                guardarPrefs();
                aplicarCambiosVisuales(true);
                posicionarPanel();
                actualizarUI();
                mostrarToast('Ajustes restablecidos', false);
            }
        });

        function encolarAccion(x, y, tipo) {
            if (clickQueueLen < MAX_CLICK_QUEUE) {
                clickQueueX[clickQueueLen] = x;
                clickQueueY[clickQueueLen] = y;
                clickQueueType[clickQueueLen] = tipo;
                clickQueueLen++;
            }
            lastMoveMs = performance.now();
            asegurarLoop();
        }

        // Listeners ligeros y pasivos (cero render dentro de los eventos)
        window.addEventListener('pointermove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            mouseInside = true;
            lastMoveMs = performance.now();
            if (prefs.activo) asegurarLoop();
        }, { passive: true });

        window.addEventListener('pointerdown', (e) => {
            if (!prefs.activo) return;
            if (e.target && e.target.closest && e.target.closest('#wf-cfx-panel')) return;
            mouseX = e.clientX;
            mouseY = e.clientY;
            mouseInside = true;

            if (e.button === 0) {
                if (prefs.clic !== 'ninguno' || prefs.puntero !== 'ninguno') {
                    encolarAccion(e.clientX, e.clientY, 0);
                }
            } else if (e.button === 2 && prefs.pulsoControles) {
                const ahora = performance.now();
                if (ahora - lastSplitPulseMs >= 110 && !estaEnMenu(ahora) && debeMostrarAqui(ahora)) {
                    lastSplitPulseMs = ahora;
                    encolarAccion(e.clientX, e.clientY, 1);
                }
            }
        }, { passive: true });

        document.documentElement.addEventListener('pointerleave', () => {
            mouseInside = false;
            lastEmitX = -9999;
            lastEmitY = -9999;
            lastTrailX = -9999;
            lastTrailY = -9999;
            lastSpeedX = -9999;
            lastSpeedY = -9999;
            if (pAlive === 0 && wAlive === 0 && tCount === 0) limpiarCanvasFull();
        }, { passive: true });

        window.addEventListener('focus', () => {
            windowHasFocus = true;
            actualizarCursorNativo(performance.now());
        });

        window.addEventListener('blur', () => {
            windowHasFocus = false;
            mouseInside = false;
            lastEmitX = -9999;
            lastEmitY = -9999;
            lastTrailX = -9999;
            lastTrailY = -9999;
            lastSpeedX = -9999;
            lastSpeedY = -9999;
            actualizarCursorNativo(performance.now());
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                detenerLoopYLimpiar();
            } else {
                lastMenuCheckMs = 0;
                actualizarCursorNativo(performance.now());
            }
        });

        window.addEventListener('resize', () => {
            redimensionarCanvas();
            lastMenuCheckMs = 0;
            if (panelAbierto) posicionarPanel();
            actualizarCursorNativo(performance.now());
            if (prefs.activo && mouseInside) asegurarLoop();
        }, { passive: true });

        // Atajos exclusivos: F4 (menú) y Esc (cerrar si está abierto)
        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            if (e.key === 'Escape' && panelAbierto) {
                e.preventDefault();
                e.stopPropagation();
                cerrarPanel();
                return;
            }
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            if (estaEscribiendo(e.target)) return;

            if (e.key === 'F4' || e.code === 'F4') {
                e.preventDefault();
                e.stopPropagation();
                if (panelAbierto) cerrarPanel();
                else abrirPanel();
            }
        }, true);

        // Pulso pasivo opcional con controles de Gota.io (solo en partida, nunca bloquea Espacio ni W)
        window.addEventListener('keydown', (e) => {
            if (!prefs.activo || !prefs.pulsoControles || panelAbierto || !mouseInside) return;
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            if (estaEscribiendo(e.target)) return;
            const ahora = performance.now();
            if (estaEnMenu(ahora) || !debeMostrarAqui(ahora)) return;

            if (e.code === 'Space' && !e.repeat) {
                if (ahora - lastSplitPulseMs >= 110) {
                    lastSplitPulseMs = ahora;
                    encolarAccion(mouseX, mouseY, 1);
                }
            } else if (e.code === 'KeyW') {
                if (ahora - lastFeedPulseMs >= 140) {
                    lastFeedPulseMs = ahora;
                    encolarAccion(mouseX, mouseY, 2);
                }
            }
        }, { passive: true });

        mostrarToast('Cursor FX v1.1 · Hecho por Warfre! (F4)', false);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar, { once: true });
    } else {
        iniciar();
    }
})();
