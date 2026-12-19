// ==UserScript==
// @name         Minimapa Táctico — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @supportURL   https://www.youtube.com/@warfrecraft
// @version      1.3
// @description  Indicador táctico WebGL2 + overlays GPU precisos (RGB, halo, mira giratoria, marco, estela) para Gota.io con menú negro y blanco y ayudas claras, cero impacto en FPS. Hecho por Warfre!
// @author       Warfre!
// @copyright    2026, Warfre! (México) - Todos los derechos reservados
// @match        *://*.gota.io/*
// @icon         https://gota.io/favicon.ico
// @license      All Rights Reserved
// @grant        none
// @run-at       document-start
// @noframes
// @downloadURL  https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/minimapa-tactico-warfre.user.js
// @updateURL    https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/minimapa-tactico-warfre.user.js
// ==/UserScript==

/**
 * ============================================================================
 *  MINIMAPA TÁCTICO — HECHO POR WARFRE! (v1.3 — Descripciones claras en UI)
 *  Derechos de Autor (c) 2026 Warfre! — Todos los derechos reservados.
 *  Autor: Warfre! | País: México
 *  Canal Oficial de YouTube: https://www.youtube.com/@warfrecraft
 * ----------------------------------------------------------------------------
 *  - Motor WebGL2 directo intacto (1 bufferSubData de 96 B + restore, 0 allocs).
 *  - Overlays GPU ligeros (transform + opacity, sin backdrop-filter ni blur):
 *    anillo único, halo, mira + giro, rombo, cruz, marco, borde completo,
 *    pulso de marco, ejes X/Y ajustados, sector A1-D4, coords %, estela,
 *    aliados y contador party.
 *  - Conserva clave de guardado v12 para no perder ajustes previos.
 *  - Atajos (se ignoran al escribir en el chat):
 *      • Home → Activar / pausar todo
 *      • F2   → Enfoque (Enfocada / Sin foco / Siempre)
 *      • End  → Objetivo (Auto cámara / Todos / Punto 1, 2...)
 *      • F9   → Abrir / cerrar menú
 *      • Esc  → Cerrar menú
 * ============================================================================
 */

(function () {
    'use strict';

    if (window.__WF_MAP_BLINK_ACTIVO__) return;
    window.__WF_MAP_BLINK_ACTIVO__ = true;

    const AUTOR_OFICIAL = 'Warfre!';
    const URL_CANAL = 'https://www.youtube.com/@warfrecraft';
    const CLAVE_GUARDADO = 'warfre_map_blink_v12';
    const CLAVE_V11 = 'warfre_map_blink_v11';
    const CLAVE_V10 = 'warfre_map_blink_v10';
    const CLAVE_V9 = 'warfre_map_blink_v9';
    const CLAVE_V8 = 'warfre_map_blink_v8';

    const GL = {
        ARRAY_BUFFER: 0x8892,
        ELEMENT_ARRAY_BUFFER: 0x8893,
        TRIANGLES: 4,
        UNSIGNED_BYTE: 0x1401,
        UNSIGNED_SHORT: 0x1403,
        UNSIGNED_INT: 0x1405,
        FLOAT: 0x1406
    };

    const MAX_MIRROR_BYTES = 16384;
    const TRAIL_MAX = 8;
    const ALLY_MAX = 12;
    const SECTOR_COLS = ['A', 'B', 'C', 'D'];
    const HEX_RE = /^#[0-9a-f]{6}$/i;

    const MODOS_FOCO = Object.freeze([
        { id: 'enfocada', label: 'Enfocada' },
        { id: 'desenfocada', label: 'Sin foco' },
        { id: 'siempre', label: 'Siempre' }
    ]);

    const ESTILOS_BLINK = Object.freeze([
        { id: 'pulso', label: 'Pulso' },
        { id: 'latido', label: 'Latido' },
        { id: 'flash', label: 'Flash' },
        { id: 'respira', label: 'Respiración' },
        { id: 'dobleFlash', label: 'Doble flash' },
        { id: 'onda', label: 'Onda' }
    ]);

    const MODOS_TINTE = Object.freeze([
        { id: 'original', label: 'Original' },
        { id: 'foco', label: 'Enfoque' },
        { id: 'fijo', label: 'Fijo' },
        { id: 'arcoiris', label: 'RGB' }
    ]);

    const ESTILOS_ESTELA = Object.freeze([
        { id: 'puntos', label: 'Puntos' },
        { id: 'aros', label: 'Aros' },
        { id: 'rombos', label: 'Rombos' }
    ]);

    const HINT_FOCO = Object.freeze({
        enfocada: 'Solo se activa cuando esta pestaña o ventana está en uso.',
        desenfocada: 'Solo se activa cuando estás en otra pestaña (útil en multibox).',
        siempre: 'Parpadea todo el tiempo, tenga foco esta ventana o no.'
    });

    const HINT_PUNTO = Object.freeze({
        auto: 'Enfoca según tu cámara automáticamente (ideal en party o multibox).',
        todos: 'Aplica los efectos a todos los puntos visibles en el minimapa.',
        indice: 'Fija el efecto en un solo punto por número (#1, #2…) sin seguir la cámara.'
    });

    const HINT_ESTILO = Object.freeze({
        pulso: 'Sube y baja de forma suave y continua.',
        latido: 'Doble golpe seguido, como un latido.',
        flash: 'Enciende y apaga rápido y marcado.',
        respira: 'Cambio lento y suave, menos llamativo.',
        dobleFlash: 'Dos destellos rápidos seguidos de una pausa.',
        onda: 'Golpe fuerte que se desvanece poco a poco.'
    });

    const HINT_TINTE = Object.freeze({
        original: 'Conserva el color que el juego asigna a tu punto.',
        foco: 'Cambia de color según si esta ventana está enfocada o en segundo plano.',
        fijo: 'Usa un solo color elegido para tu punto y capas.',
        arcoiris: 'Ciclo RGB continuo en tu punto y capas activas.'
    });

    const LARGOS_ESTELA = [3, 5, 8];
    const PRESET_LABELS = Object.freeze({
        tactico: 'Táctico',
        rgb: 'RGB',
        neon: 'Neón',
        sigilo: 'Sigilo',
        minimo: 'Mínimo',
        custom: 'Manual'
    });

    const PRESETS = Object.freeze({
        tactico: {
            estilo: 'latido', velocidad: 1.0, velocidadRgb: 1.0, opacidadMin: 0.25,
            escala: true, escalaAmp: 0.42, destello: true, temblor: false, alertaBorde: true,
            tinte: 'foco',
            anillo: true, halo: false, mira: true, miraGiro: true, rombo: false, cruz: true,
            marco: true, bordeCompleto: false, pulsoMarco: false, ejes: true,
            sector: true, coordenadas: false,
            estela: true, estelaLargo: 5, estelaEstilo: 'puntos',
            companeros: true, pulsoParty: false, contadorParty: true
        },
        rgb: {
            estilo: 'pulso', velocidad: 1.0, velocidadRgb: 1.3, opacidadMin: 0.18,
            escala: true, escalaAmp: 0.38, destello: true, temblor: false, alertaBorde: true,
            tinte: 'arcoiris',
            anillo: true, halo: true, mira: true, miraGiro: true, rombo: false, cruz: false,
            marco: true, bordeCompleto: true, pulsoMarco: false, ejes: false,
            sector: true, coordenadas: true,
            estela: true, estelaLargo: 5, estelaEstilo: 'aros',
            companeros: true, pulsoParty: true, contadorParty: true
        },
        neon: {
            estilo: 'onda', velocidad: 1.25, velocidadRgb: 1.5, opacidadMin: 0.15,
            escala: true, escalaAmp: 0.5, destello: true, temblor: true, alertaBorde: true,
            tinte: 'fijo', colorFijo: '#22d3ee',
            anillo: true, halo: true, mira: false, miraGiro: true, rombo: true, cruz: false,
            marco: true, bordeCompleto: true, pulsoMarco: true, ejes: true,
            sector: true, coordenadas: false,
            estela: true, estelaLargo: 8, estelaEstilo: 'rombos',
            companeros: true, pulsoParty: true, contadorParty: false
        },
        sigilo: {
            estilo: 'respira', velocidad: 0.85, velocidadRgb: 0.8, opacidadMin: 0.32,
            escala: true, escalaAmp: 0.22, destello: false, temblor: false, alertaBorde: false,
            tinte: 'original',
            anillo: false, halo: false, mira: false, miraGiro: false, rombo: true, cruz: false,
            marco: false, bordeCompleto: false, pulsoMarco: false, ejes: false,
            sector: true, coordenadas: true,
            estela: false, estelaLargo: 3, estelaEstilo: 'puntos',
            companeros: false, pulsoParty: false, contadorParty: false
        },
        minimo: {
            estilo: 'flash', velocidad: 1.0, velocidadRgb: 1.0, opacidadMin: 0.1,
            escala: false, escalaAmp: 0.3, destello: false, temblor: false, alertaBorde: false,
            tinte: 'original',
            anillo: true, halo: false, mira: false, miraGiro: false, rombo: false, cruz: false,
            marco: false, bordeCompleto: false, pulsoMarco: false, ejes: false,
            sector: false, coordenadas: false,
            estela: false, estelaLargo: 3, estelaEstilo: 'puntos',
            companeros: false, pulsoParty: false, contadorParty: false
        }
    });

    const MINIMAP_KEYS = new Set([
        'escala', 'destello', 'temblor', 'alertaBorde',
        'anillo', 'halo', 'mira', 'miraGiro', 'rombo', 'cruz',
        'marco', 'bordeCompleto', 'pulsoMarco', 'ejes', 'sector', 'coordenadas',
        'estela', 'companeros', 'pulsoParty', 'contadorParty',
        'estilo', 'tinte', 'estelaEstilo', 'estelaLargo'
    ]);

    function crearDefaults() {
        return {
            activo: true,
            modoFoco: 'enfocada',
            modoPunto: 'auto',
            indicePunto: 0,
            presetActivo: 'custom',

            // Punto WebGL2
            estilo: 'latido',
            velocidad: 1.0,
            velocidadRgb: 1.2,
            opacidadMin: 0.24,
            escala: true,
            escalaAmp: 0.42,
            destello: true,
            temblor: false,
            alertaBorde: true,
            tinte: 'arcoiris',
            colorFijo: '#ffffff',
            colorFocusOn: '#34d399',
            colorFocusOff: '#fbbf24',
            colorAlerta: '#f43f5e',

            // Sobre tu punto (GPU)
            anillo: true,
            halo: true,
            mira: true,
            miraGiro: true,
            rombo: false,
            cruz: false,

            // Sobre el minimapa (GPU)
            marco: true,
            bordeCompleto: false,
            pulsoMarco: false,
            ejes: true,
            sector: true,
            coordenadas: false,

            // Movimiento y aliados (pools fijos)
            estela: true,
            estelaLargo: 5,
            estelaEstilo: 'puntos',
            companeros: true,
            pulsoParty: false,
            contadorParty: true,

            // Apariencia de overlays
            tamanoAnillo: 1.0,
            grosorLinea: 1.5,
            opacidadFrame: 0.9,
            velocidadGiro: 5.5,

            panelX: null,
            panelY: null
        };
    }

    function clampNum(v, min, max, fallback) {
        return (typeof v === 'number' && Number.isFinite(v)) ? Math.min(max, Math.max(min, v)) : fallback;
    }

    function aplicarGuardado(base, raw) {
        if (!raw || typeof raw !== 'object') return base;
        const boolKeys = [
            'activo', 'escala', 'destello', 'temblor', 'alertaBorde',
            'anillo', 'halo', 'mira', 'miraGiro', 'rombo', 'cruz',
            'marco', 'bordeCompleto', 'pulsoMarco', 'ejes', 'sector', 'coordenadas',
            'estela', 'companeros', 'pulsoParty', 'contadorParty'
        ];
        for (let i = 0; i < boolKeys.length; i++) {
            const k = boolKeys[i];
            if (typeof raw[k] === 'boolean') base[k] = raw[k];
        }
        if (MODOS_FOCO.some((m) => m.id === raw.modoFoco)) base.modoFoco = raw.modoFoco;
        if (['auto', 'todos', 'indice'].includes(raw.modoPunto)) base.modoPunto = raw.modoPunto;
        if (Number.isInteger(raw.indicePunto) && raw.indicePunto >= 0) base.indicePunto = raw.indicePunto;
        if (ESTILOS_BLINK.some((s) => s.id === raw.estilo)) base.estilo = raw.estilo;
        if (MODOS_TINTE.some((t) => t.id === raw.tinte)) base.tinte = raw.tinte;
        if (ESTILOS_ESTELA.some((s) => s.id === raw.estelaEstilo)) base.estelaEstilo = raw.estelaEstilo;
        if (LARGOS_ESTELA.includes(raw.estelaLargo)) base.estelaLargo = raw.estelaLargo;
        if (raw.presetActivo && Object.prototype.hasOwnProperty.call(PRESET_LABELS, raw.presetActivo)) {
            base.presetActivo = raw.presetActivo;
        } else if (raw.presetActivo === 'radar') {
            base.presetActivo = 'custom';
        }

        const colorKeys = ['colorFijo', 'colorFocusOn', 'colorFocusOff', 'colorAlerta'];
        for (let i = 0; i < colorKeys.length; i++) {
            const k = colorKeys[i];
            if (typeof raw[k] === 'string' && HEX_RE.test(raw[k])) base[k] = raw[k];
        }

        base.velocidad = clampNum(raw.velocidad, 0.5, 2.5, base.velocidad);
        base.velocidadRgb = clampNum(raw.velocidadRgb, 0.4, 3.0, base.velocidadRgb);
        base.opacidadMin = clampNum(raw.opacidadMin, 0, 0.85, base.opacidadMin);
        base.escalaAmp = clampNum(raw.escalaAmp, 0.1, 0.8, base.escalaAmp);
        base.tamanoAnillo = clampNum(raw.tamanoAnillo, 0.8, 1.7, base.tamanoAnillo);
        base.grosorLinea = clampNum(raw.grosorLinea, 1.0, 3.0, base.grosorLinea);
        base.opacidadFrame = clampNum(raw.opacidadFrame, 0.25, 1.0, base.opacidadFrame);
        base.velocidadGiro = clampNum(raw.velocidadGiro, 2.0, 10.0, base.velocidadGiro);
        if (typeof raw.panelX === 'number' && Number.isFinite(raw.panelX)) base.panelX = raw.panelX;
        if (typeof raw.panelY === 'number' && Number.isFinite(raw.panelY)) base.panelY = raw.panelY;
        return base;
    }

    function cargarPrefs() {
        const base = crearDefaults();
        const claves = [CLAVE_GUARDADO, CLAVE_V11, CLAVE_V10, CLAVE_V9, CLAVE_V8];
        for (let i = 0; i < claves.length; i++) {
            try {
                const raw = localStorage.getItem(claves[i]);
                if (raw) return aplicarGuardado(base, JSON.parse(raw));
            } catch {}
        }
        return base;
    }

    function guardarPrefs() {
        try {
            localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(prefs));
        } catch {}
    }

    function hexToRgbBytes(hex, out) {
        const clean = HEX_RE.test(hex) ? hex : '#ffffff';
        out[0] = parseInt(clean.slice(1, 3), 16);
        out[1] = parseInt(clean.slice(3, 5), 16);
        out[2] = parseInt(clean.slice(5, 7), 16);
    }

    function bytesToHex(r, g, b) {
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    function hsvToRgbBytes(h, s, v, out) {
        const i = Math.floor(h * 6);
        const f = h * 6 - i;
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const u = v * (1 - (1 - f) * s);
        let r, g, b;
        switch (i % 6) {
            case 0: r = v; g = u; b = p; break;
            case 1: r = q; g = v; b = p; break;
            case 2: r = p; g = v; b = u; break;
            case 3: r = p; g = q; b = v; break;
            case 4: r = u; g = p; b = v; break;
            default: r = v; g = p; b = q; break;
        }
        out[0] = (r * 255 + 0.5) | 0;
        out[1] = (g * 255 + 0.5) | 0;
        out[2] = (b * 255 + 0.5) | 0;
    }

    function estaEscribiendo(el) {
        if (!el || el === document.body) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
    }

    function toUint8Slice(srcData, srcOffset, length) {
        if (!srcData) return null;
        if (srcData instanceof ArrayBuffer) return new Uint8Array(srcData);
        if (ArrayBuffer.isView(srcData)) {
            const elemBytes = srcData.BYTES_PER_ELEMENT || 1;
            const offBytes = (srcOffset || 0) * elemBytes;
            const avail = Math.max(0, srcData.byteLength - offBytes);
            const lenBytes = length !== undefined ? Math.min(avail, length * elemBytes) : avail;
            return new Uint8Array(srcData.buffer, srcData.byteOffset + offBytes, lenBytes);
        }
        return null;
    }

    function crearVaoState() {
        return { elemBuf: null, attrs: new Array(8) };
    }

    const prefs = cargarPrefs();
    let tieneEnfoque = document.hasFocus() && !document.hidden;
    let tabActiva = 'general';

    // Paletas pre-calculadas en bytes (0 parsing en drawElements)
    const colorFijoBytes = new Uint8Array(3);
    const colorFocusOnBytes = new Uint8Array(3);
    const colorFocusOffBytes = new Uint8Array(3);
    const colorAlertaBytes = new Uint8Array(3);
    const tmpRgb = new Uint8Array(3);
    function sincronizarColoresCache() {
        hexToRgbBytes(prefs.colorFijo, colorFijoBytes);
        hexToRgbBytes(prefs.colorFocusOn, colorFocusOnBytes);
        hexToRgbBytes(prefs.colorFocusOff, colorFocusOffBytes);
        hexToRgbBytes(prefs.colorAlerta, colorAlertaBytes);
    }
    sincronizarColoresCache();

    // Estado WebGL2 (sin getParameter / getUniform / readback)
    const glStates = new WeakMap();
    const bufShadows = new WeakMap();
    const worldQuadBounds = new WeakMap();
    const worldMatLocs = new WeakSet();
    const progAttrLocs = new WeakMap();

    // Pools reutilizables (0 asignaciones por frame)
    let scratchOrig = new Uint8Array(96);
    let scratchMod = new Uint8Array(96);
    let scratchOrigDv = new DataView(scratchOrig.buffer);
    let scratchModDv = new DataView(scratchMod.buffer);
    const multiSlotPool = [];
    const quadsPool = [];
    let quadsLen = 0;
    const dotsPool = [];
    const targetDots = [];
    const skipIdxBuf = [];
    const allyPosX = new Float32Array(ALLY_MAX);
    const allyPosY = new Float32Array(ALLY_MAX);
    const allySize = new Int16Array(ALLY_MAX);

    function getMultiSlot(idx, neededBytes) {
        let slot = multiSlotPool[idx];
        if (!slot || slot.orig.byteLength !== neededBytes) {
            const orig = new Uint8Array(neededBytes);
            const mod = new Uint8Array(neededBytes);
            slot = {
                orig,
                mod,
                origDv: new DataView(orig.buffer),
                modDv: new DataView(mod.buffer),
                byteStart: 0
            };
            multiSlotPool[idx] = slot;
        }
        return slot;
    }

    function getQuadObj(idx) {
        let q = quadsPool[idx];
        if (!q) {
            q = { q: 0, minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0, cx: 0, cy: 0, v0: -1, v1: -1, v2: -1, v3: -1 };
            quadsPool[idx] = q;
        }
        return q;
    }

    // Cámara mundial (Auto selección de tu punto en party/multibox)
    const lastWorldMat = new Float32Array(9);
    let hasWorldMat = false;
    let lastWorldBounds = { minX: -7500, minY: -7500, w: 15000, h: 15000 };

    // Caché de rectángulo del canvas
    let targetCanvas = null;
    let canvasRect = { left: 0, top: 0, width: 1, height: 1 };
    let lastRectMs = 0;

    // Referencias DOM
    let layerEl = null;
    let frameEl = null;
    let gxEl = null;
    let gyEl = null;
    let secEl = null;
    let coordsEl = null;
    let cntEl = null;
    let beaconEl = null;
    const trailEls = [];
    const allyEls = [];
    let avisoEl = null;
    let avisoTxt = null;
    let panelEl = null;
    let uiRefs = null;

    // Cachés de estado visual (solo toca DOM si cambia el valor)
    let lastCssColor = '';
    let lastRainbowCssMs = 0;
    let beaconVisible = false;
    let lastBx = -9999;
    let lastBy = -9999;
    let lastBSize = 0;
    let lastFlashOn = false;
    let flashFlip = false;

    let frameVisible = false;
    let lastFx = -9999;
    let lastFy = -9999;
    let lastFw = -1;
    let lastFh = -1;
    let lastGx = -9999;
    let lastGy = -9999;
    let lastSector = '';
    let lastCoords = '';
    let lastCnt = -1;

    const trailX = new Float32Array(TRAIL_MAX);
    const trailY = new Float32Array(TRAIL_MAX);
    let trailHead = 0;
    let trailCount = 0;
    let lastTrailX = -9999;
    let lastTrailY = -9999;
    let lastMoveMs = 0;
    let trailActive = false;

    let prevAllyCount = 0;
    let timerHeartbeat = null;
    let diagAbierto = false;
    let timerDiag = null;
    let timerAviso = null;

    const estadoUI = {
        puntosEnFrame: 0,
        objetivoIdx: -1,
        sector: '—',
        coords: '—',
        enBorde: false,
        ultimoHitMs: 0
    };

    function getGlState(gl) {
        let st = glStates.get(gl);
        if (!st) {
            const defVao = crearVaoState();
            st = {
                arrayBuf: null,
                defVao,
                vao: defVao,
                vaoMap: new WeakMap(),
                prog: null,
                progMats: new WeakMap()
            };
            glStates.set(gl, st);
        }
        return st;
    }

    function actualizarCanvasRect(canvas, forzar) {
        if (!canvas) return;
        const ahora = performance.now();
        if (!forzar && canvas === targetCanvas && ahora - lastRectMs < 500) return;
        targetCanvas = canvas;
        const r = canvas.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
            canvasRect.left = r.left;
            canvasRect.top = r.top;
            canvasRect.width = r.width;
            canvasRect.height = r.height;
            lastRectMs = ahora;
        }
    }

    function debeParpadear() {
        if (!prefs.activo) return false;
        if (prefs.modoFoco === 'siempre') return true;
        if (prefs.modoFoco === 'enfocada') return tieneEnfoque;
        return !tieneEnfoque;
    }

    function esModoFlash(estilo) {
        return estilo === 'flash' || estilo === 'dobleFlash';
    }

    function ocultarEstela() {
        if (!trailActive && trailCount === 0) return;
        trailActive = false;
        trailCount = 0;
        lastTrailX = -9999;
        lastTrailY = -9999;
        for (let i = 0; i < trailEls.length; i++) trailEls[i].style.opacity = '0';
    }

    function ocultarAliados() {
        if (prevAllyCount === 0) return;
        for (let i = 0; i < prevAllyCount; i++) {
            allyEls[i].style.opacity = '0';
            allyPosX[i] = -9999;
            allyPosY[i] = -9999;
        }
        prevAllyCount = 0;
    }

    function ocultarBeacon() {
        if (!beaconVisible) return;
        beaconVisible = false;
        if (beaconEl) beaconEl.classList.remove('wf-on');
    }

    function ocultarFrame() {
        if (!frameVisible) return;
        frameVisible = false;
        if (frameEl) frameEl.classList.remove('wf-on');
    }

    function ocultarTodo() {
        ocultarBeacon();
        ocultarFrame();
        ocultarEstela();
        ocultarAliados();
        if (timerHeartbeat) {
            clearInterval(timerHeartbeat);
            timerHeartbeat = null;
        }
    }

    function asegurarHeartbeat() {
        if (timerHeartbeat) return;
        timerHeartbeat = setInterval(() => {
            const ahora = performance.now();
            if (!prefs.activo || ahora - estadoUI.ultimoHitMs > 480) {
                ocultarTodo();
                return;
            }
            if (trailActive && ahora - lastMoveMs > 780) {
                trailActive = false;
                for (let i = 0; i < trailEls.length; i++) trailEls[i].style.opacity = '0';
            }
        }, 320);
    }

    function aplicarColorCSS(hex, esArcoiris, ahora) {
        if (!layerEl) return;
        if (esArcoiris && ahora - lastRainbowCssMs < 75) return;
        if (hex === lastCssColor) return;
        if (esArcoiris) lastRainbowCssMs = ahora;
        lastCssColor = hex;
        layerEl.style.setProperty('--wf-c', hex);
    }

    function sincronizarVarsCSS() {
        if (!layerEl) return;
        const ringDur = Math.max(0.45, Math.min(1.6, 0.95 / prefs.velocidad));
        layerEl.style.setProperty('--wf-lw', `${prefs.grosorLinea.toFixed(2)}px`);
        layerEl.style.setProperty('--wf-frame-op', String(prefs.opacidadFrame));
        layerEl.style.setProperty('--wf-spin-dur', `${prefs.velocidadGiro.toFixed(2)}s`);
        layerEl.style.setProperty('--wf-ring-dur', `${ringDur.toFixed(2)}s`);
    }

    function sincronizarClasesBeacon() {
        if (!beaconEl) return;
        const flashMode = esModoFlash(prefs.estilo);
        beaconEl.classList.toggle('wf-ring', prefs.anillo);
        beaconEl.classList.toggle('wf-flash-sync', flashMode);
        beaconEl.classList.toggle('wf-halo', prefs.halo);
        beaconEl.classList.toggle('wf-mira', prefs.mira);
        beaconEl.classList.toggle('wf-mira-spin', prefs.mira && prefs.miraGiro);
        beaconEl.classList.toggle('wf-rombo', prefs.rombo);
        beaconEl.classList.toggle('wf-cruz', prefs.cruz);
    }

    function sincronizarClasesFrame() {
        if (!frameEl) return;
        frameEl.classList.toggle('wf-dim', !debeParpadear());
        frameEl.classList.toggle('wf-corners', prefs.marco);
        frameEl.classList.toggle('wf-border', prefs.bordeCompleto);
        frameEl.classList.toggle('wf-frame-pulse', prefs.pulsoMarco);
        frameEl.classList.toggle('wf-ejes', prefs.ejes);
        frameEl.classList.toggle('wf-sec', prefs.sector);
        frameEl.classList.toggle('wf-coords', prefs.coordenadas);
        frameEl.classList.toggle('wf-cnt', prefs.contadorParty);
    }

    function sincronizarClasesLayer() {
        if (!layerEl) return;
        layerEl.classList.toggle('wf-trail-aros', prefs.estelaEstilo === 'aros');
        layerEl.classList.toggle('wf-trail-rombos', prefs.estelaEstilo === 'rombos');
        layerEl.classList.toggle('wf-party-pulse', prefs.pulsoParty);
    }

    function necesitaBeacon() {
        return prefs.anillo || prefs.halo || prefs.mira || prefs.rombo || prefs.cruz;
    }

    function necesitaFrame() {
        return prefs.marco || prefs.bordeCompleto || prefs.ejes ||
            prefs.sector || prefs.coordenadas || prefs.contadorParty;
    }

    function actualizarOverlays(canvas, bg, dot, dots, skipTarget, nx, ny, a, b, c, d, tx, ty, cssHex, blinkActivo, flashOnEdge, esArcoiris, ahora) {
        if (!layerEl) return;
        asegurarHeartbeat();
        actualizarCanvasRect(canvas, false);

        const scaleX = canvasRect.width / (canvas.width || 1);
        const scaleY = canvasRect.height / (canvas.height || 1);
        const cssX = canvasRect.left + (dot.cx * a + dot.cy * c + tx) * scaleX;
        const cssY = canvasRect.top + (dot.cx * b + dot.cy * d + ty) * scaleY;
        const baseDotPx = Math.max(dot.w, dot.h) * a * scaleX;

        aplicarColorCSS(cssHex, esArcoiris, ahora);

        // 1. Estela (pool fijo de 8)
        if (prefs.estela) {
            if (lastTrailX === -9999) {
                lastTrailX = cssX;
                lastTrailY = cssY;
                trailCount = 0;
                trailHead = 0;
            } else {
                const dx = cssX - lastTrailX;
                const dy = cssY - lastTrailY;
                const d2 = dx * dx + dy * dy;
                if (d2 > 12000) {
                    ocultarEstela();
                    lastTrailX = cssX;
                    lastTrailY = cssY;
                } else if (d2 >= 9) {
                    const maxLen = prefs.estelaLargo;
                    trailX[trailHead] = lastTrailX;
                    trailY[trailHead] = lastTrailY;
                    trailHead = (trailHead + 1) % TRAIL_MAX;
                    if (trailCount < maxLen) trailCount++;
                    lastTrailX = cssX;
                    lastTrailY = cssY;
                    lastMoveMs = ahora;
                    trailActive = true;
                    const invLen = 1 / (maxLen + 1);
                    for (let k = 0; k < TRAIL_MAX; k++) {
                        const el = trailEls[k];
                        if (k < trailCount && k < maxLen) {
                            const ri = (trailHead - 1 - k + TRAIL_MAX) % TRAIL_MAX;
                            const factor = 1 - (k + 1) * invLen;
                            const sc = (0.32 + 0.56 * factor).toFixed(2);
                            const op = (0.08 + 0.56 * factor).toFixed(2);
                            const rot = prefs.estelaEstilo === 'rombos' ? ' rotate(45deg)' : '';
                            el.style.transform = `translate3d(${trailX[ri].toFixed(1)}px, ${trailY[ri].toFixed(1)}px, 0) scale(${sc})${rot}`;
                            el.style.opacity = op;
                        } else {
                            el.style.opacity = '0';
                        }
                    }
                }
            }
        } else {
            ocultarEstela();
        }

        // 2. Beacon principal (anillo único, halo, mira, rombo, cruz)
        if (blinkActivo && necesitaBeacon() && beaconEl) {
            const diam = Math.max(11, Math.min(34, Math.round(baseDotPx * 1.15 * prefs.tamanoAnillo)));
            if (!beaconVisible) {
                beaconVisible = true;
                sincronizarClasesBeacon();
                beaconEl.classList.add('wf-on');
            }
            if (diam !== lastBSize) {
                lastBSize = diam;
                const half = diam * 0.5;
                beaconEl.style.width = `${diam}px`;
                beaconEl.style.height = `${diam}px`;
                beaconEl.style.margin = `${-half}px 0 0 ${-half}px`;
            }
            if (Math.abs(cssX - lastBx) >= 0.25 || Math.abs(cssY - lastBy) >= 0.25) {
                lastBx = cssX;
                lastBy = cssY;
                beaconEl.style.transform = `translate3d(${cssX.toFixed(1)}px, ${cssY.toFixed(1)}px, 0)`;
            }
            if (flashOnEdge && esModoFlash(prefs.estilo) && prefs.anillo) {
                flashFlip = !flashFlip;
                beaconEl.classList.toggle('wf-alt', flashFlip);
            }
        } else {
            ocultarBeacon();
        }

        // 3. Marco + borde + ejes ajustados + sector + coords + contador
        if (necesitaFrame() && frameEl) {
            const fx = canvasRect.left + (bg.minX * a + bg.minY * c + tx) * scaleX;
            const fy = canvasRect.top + (bg.minX * b + bg.minY * d + ty) * scaleY;
            const fw = Math.max(0, bg.w * a * scaleX);
            const fh = Math.max(0, bg.h * d * scaleY);

            if (!frameVisible) {
                frameVisible = true;
                sincronizarClasesFrame();
                frameEl.classList.add('wf-on');
            }
            if (Math.abs(fx - lastFx) >= 0.5 || Math.abs(fy - lastFy) >= 0.5) {
                lastFx = fx;
                lastFy = fy;
                frameEl.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0)`;
            }
            if (Math.abs(fw - lastFw) >= 0.5 || Math.abs(fh - lastFh) >= 0.5) {
                lastFw = fw;
                lastFh = fh;
                frameEl.style.width = `${fw.toFixed(1)}px`;
                frameEl.style.height = `${fh.toFixed(1)}px`;
            }
            if (prefs.ejes && gxEl && gyEl) {
                const ry = Math.max(0, Math.min(fh, cssY - fy));
                const rx = Math.max(0, Math.min(fw, cssX - fx));
                if (Math.abs(ry - lastGy) >= 0.3) {
                    lastGy = ry;
                    gxEl.style.transform = `translate3d(0, ${ry.toFixed(1)}px, 0)`;
                }
                if (Math.abs(rx - lastGx) >= 0.3) {
                    lastGx = rx;
                    gyEl.style.transform = `translate3d(${rx.toFixed(1)}px, 0, 0)`;
                }
            }
            if (prefs.sector && secEl) {
                const col = (nx * 4) | 0;
                const row = ((ny * 4) | 0) + 1;
                const label = `${SECTOR_COLS[col]}${row}`;
                if (label !== lastSector) {
                    lastSector = label;
                    estadoUI.sector = label;
                    secEl.textContent = label;
                }
            }
            if (prefs.coordenadas && coordsEl) {
                const cxPct = Math.round(nx * 100);
                const cyPct = Math.round(ny * 100);
                const cLbl = `${cxPct} · ${cyPct}`;
                if (cLbl !== lastCoords) {
                    lastCoords = cLbl;
                    estadoUI.coords = cLbl;
                    coordsEl.textContent = cLbl;
                }
            }
            if (prefs.contadorParty && cntEl) {
                if (dots.length !== lastCnt) {
                    lastCnt = dots.length;
                    cntEl.textContent = `● ${dots.length}`;
                }
            }
        } else {
            ocultarFrame();
        }

        // 4. Marcadores de aliados (pool fijo de 12)
        if (prefs.companeros && dots.length > 1) {
            let used = 0;
            const singleSkip = skipTarget.length === 1 ? skipTarget[0] : -1;
            for (let i = 0; i < dots.length && used < ALLY_MAX; i++) {
                const dObj = dots[i];
                if (singleSkip >= 0 ? dObj.q === singleSkip : skipTarget.indexOf(dObj.q) !== -1) continue;
                const ax = canvasRect.left + (dObj.cx * a + dObj.cy * c + tx) * scaleX;
                const ay = canvasRect.top + (dObj.cx * b + dObj.cy * d + ty) * scaleY;
                const ad = Math.max(10, Math.min(22, Math.round(Math.max(dObj.w, dObj.h) * a * scaleX * 1.1)));
                const el = allyEls[used];
                if (ad !== allySize[used]) {
                    allySize[used] = ad;
                    const half = ad * 0.5;
                    el.style.width = `${ad}px`;
                    el.style.height = `${ad}px`;
                    el.style.margin = `${-half}px 0 0 ${-half}px`;
                }
                if (Math.abs(ax - allyPosX[used]) >= 0.4 || Math.abs(ay - allyPosY[used]) >= 0.4) {
                    allyPosX[used] = ax;
                    allyPosY[used] = ay;
                    el.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0)`;
                }
                el.style.opacity = prefs.pulsoParty ? '' : '0.52';
                used++;
            }
            for (let i = used; i < prevAllyCount; i++) {
                allyEls[i].style.opacity = '0';
                allyPosX[i] = -9999;
                allyPosY[i] = -9999;
            }
            prevAllyCount = used;
        } else {
            ocultarAliados();
        }
    }

    function inspeccionarCuadMundo(buf, view, dstOffset) {
        if (dstOffset !== 0 || view.byteLength < 96) return;
        const dv = new DataView(view.buffer, view.byteOffset, 96);
        const x0 = dv.getFloat32(0, true);
        const y0 = dv.getFloat32(4, true);
        const x1 = dv.getFloat32(24, true);
        const y1 = dv.getFloat32(28, true);
        const x2 = dv.getFloat32(48, true);
        const y2 = dv.getFloat32(52, true);
        const x3 = dv.getFloat32(72, true);
        const y3 = dv.getFloat32(76, true);
        const w = x1 - x0;
        const h = y2 - y0;
        if (
            Number.isFinite(w) && Number.isFinite(h) &&
            w >= 2000 && w <= 200000 && h >= 2000 && h <= 200000 &&
            Math.abs(y0 - y1) < 1 && Math.abs(x1 - x2) < 1 &&
            Math.abs(y2 - y3) < 1 && Math.abs(x3 - x0) < 1
        ) {
            let b = worldQuadBounds.get(buf);
            if (!b) {
                b = { minX: x0, minY: y0, w, h };
                worldQuadBounds.set(buf, b);
            } else {
                b.minX = x0; b.minY = y0; b.w = w; b.h = h;
            }
        }
    }

    function colorHexDeVertice(vData, vIdx, stride, colorOff) {
        const base = vIdx * stride + colorOff;
        if (base + 3 >= vData.byteLength) return '#ffffff';
        const r = vData[base];
        const g = vData[base + 1];
        const b = vData[base + 2];
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.00392157;
        return lum < 0.25 ? '#ffffff' : bytesToHex(r, g, b);
    }

    function leerIndice(eDv, byteOff, pos, idxType) {
        if (idxType === GL.UNSIGNED_SHORT) {
            const p = byteOff + pos * 2;
            return p + 2 <= eDv.byteLength ? eDv.getUint16(p, true) : -1;
        }
        if (idxType === GL.UNSIGNED_BYTE) {
            const p = byteOff + pos;
            return p < eDv.byteLength ? eDv.getUint8(p) : -1;
        }
        if (idxType === GL.UNSIGNED_INT) {
            const p = byteOff + pos * 4;
            return p + 4 <= eDv.byteLength ? eDv.getUint32(p, true) : -1;
        }
        return -1;
    }

    function buscarAtributosBatch(vao, prog) {
        const hinted = prog ? progAttrLocs.get(prog) : null;
        let posAttr = hinted && hinted.pos >= 0 ? vao.attrs[hinted.pos] : null;
        let colAttr = hinted && hinted.color >= 0 ? vao.attrs[hinted.color] : null;

        if (!posAttr || posAttr.type !== GL.FLOAT || posAttr.size < 2 || !posAttr.buf) {
            posAttr = null;
            for (let i = 0; i < vao.attrs.length; i++) {
                const a = vao.attrs[i];
                if (a && a.buf && a.type === GL.FLOAT && a.size === 2 && a.stride === 24 && a.offset === 0) {
                    posAttr = a;
                    break;
                }
            }
        }
        if (!colAttr || colAttr.type !== GL.UNSIGNED_BYTE || colAttr.size !== 4 || !colAttr.buf) {
            colAttr = null;
            for (let i = 0; i < vao.attrs.length; i++) {
                const a = vao.attrs[i];
                if (a && a.buf && a.type === GL.UNSIGNED_BYTE && a.size === 4 && a.stride === 24 && a.offset === 16) {
                    colAttr = a;
                    break;
                }
            }
        }
        if (!posAttr || !colAttr || posAttr.buf !== colAttr.buf) return null;
        return { vBuf: posAttr.buf, posAttr, colAttr };
    }

    function dibujarSaltandoQuads(gl, origDrawElements, mode, count, idxType, byteOff, totalQuads, skipArr) {
        const idxBytes = idxType === GL.UNSIGNED_BYTE ? 1 : (idxType === GL.UNSIGNED_INT ? 4 : 2);
        const single = skipArr.length === 1 ? skipArr[0] : -1;
        let runStart = 0;
        for (let q = 0; q <= totalQuads; q++) {
            const skip = q < totalQuads && (single >= 0 ? q === single : skipArr.indexOf(q) !== -1);
            if (skip || q === totalQuads) {
                const runQuads = q - runStart;
                if (runQuads > 0) {
                    origDrawElements.call(gl, mode, runQuads * 6, idxType, byteOff + runStart * 6 * idxBytes);
                }
                runStart = q + 1;
            }
        }
    }

    function quadVerticesCompartidos(eDv, byteOff, totalQuads, idxType, skipArr, qObj) {
        const single = skipArr.length === 1 ? skipArr[0] : -1;
        for (let q = 0; q < totalQuads; q++) {
            if (single >= 0 ? q === single : skipArr.indexOf(q) !== -1) continue;
            for (let k = 0; k < 6; k++) {
                const vi = leerIndice(eDv, byteOff, q * 6 + k, idxType);
                if (vi === qObj.v0 || vi === qObj.v1 || vi === qObj.v2 || vi === qObj.v3) return true;
            }
        }
        return false;
    }

    function calcularLatido(t, vel) {
        const period = 920 / vel;
        const ph = (t % period) / period;
        if (ph < 0.13) return Math.sin((ph / 0.13) * Math.PI);
        if (ph >= 0.21 && ph < 0.36) return 0.85 * Math.sin(((ph - 0.21) / 0.15) * Math.PI);
        return 0;
    }

    function aplicarTransformQuad(
        srcData, origData, origDv, modData, modDv,
        byteStart, stride, posOff, colOff, cx, cy,
        scaleFactor, useScale, shakeX, shakeY, useShake,
        alphaBlink, useAlpha, rgbBytes, useRgb, whiteMix
    ) {
        const quadBytes = 4 * stride;
        origData.set(srcData.subarray(byteStart, byteStart + quadBytes), 0);
        modData.set(origData, 0);
        const doColor = useRgb || whiteMix > 0;

        for (let k = 0; k < 4; k++) {
            const base = k * stride;
            if (useScale || useShake) {
                const p = base + posOff;
                let vx = origDv.getFloat32(p, true);
                let vy = origDv.getFloat32(p + 4, true);
                if (useScale) {
                    vx = cx + (vx - cx) * scaleFactor;
                    vy = cy + (vy - cy) * scaleFactor;
                }
                if (useShake) {
                    vx += shakeX;
                    vy += shakeY;
                }
                modDv.setFloat32(p, vx, true);
                modDv.setFloat32(p + 4, vy, true);
            }
            const c = base + colOff;
            if (doColor) {
                let r = useRgb ? rgbBytes[0] : origData[c];
                let g = useRgb ? rgbBytes[1] : origData[c + 1];
                let b = useRgb ? rgbBytes[2] : origData[c + 2];
                if (whiteMix > 0) {
                    r += (255 - r) * whiteMix;
                    g += (255 - g) * whiteMix;
                    b += (255 - b) * whiteMix;
                }
                modData[c] = r > 255 ? 255 : ((r + 0.5) | 0);
                modData[c + 1] = g > 255 ? 255 : ((g + 0.5) | 0);
                modData[c + 2] = b > 255 ? 255 : ((b + 0.5) | 0);
            }
            if (useAlpha) {
                modData[c + 3] = (origData[c + 3] * alphaBlink + 0.5) | 0;
            }
        }
    }

    // === HOOKS WEBGL2 (CERO getParameter / getUniform / readback) ===
    const protoGL2 = typeof WebGL2RenderingContext !== 'undefined' ? WebGL2RenderingContext.prototype : null;

    if (protoGL2 && !protoGL2.__wfMapBlinkV12) {
        protoGL2.__wfMapBlinkV12 = true;

        const origUseProgram = protoGL2.useProgram;
        const origGetUniformLocation = protoGL2.getUniformLocation;
        const origGetAttribLocation = protoGL2.getAttribLocation;
        const origUniformMatrix3fv = protoGL2.uniformMatrix3fv;
        const origCreateVertexArray = protoGL2.createVertexArray;
        const origBindVertexArray = protoGL2.bindVertexArray;
        const origBindBuffer = protoGL2.bindBuffer;
        const origVertexAttribPointer = protoGL2.vertexAttribPointer;
        const origBufferData = protoGL2.bufferData;
        const origBufferSubData = protoGL2.bufferSubData;
        const origDrawElements = protoGL2.drawElements;

        if (typeof origUseProgram === 'function') {
            protoGL2.useProgram = function (prog) {
                getGlState(this).prog = prog || null;
                return origUseProgram.call(this, prog);
            };
        }

        if (typeof origGetUniformLocation === 'function') {
            protoGL2.getUniformLocation = function (prog, name) {
                const loc = origGetUniformLocation.call(this, prog, name);
                if (loc && name === 'uWorldTransformMatrix') worldMatLocs.add(loc);
                return loc;
            };
        }

        if (typeof origGetAttribLocation === 'function') {
            protoGL2.getAttribLocation = function (prog, name) {
                const loc = origGetAttribLocation.call(this, prog, name);
                if (prog && loc >= 0 && (name === 'aPosition' || name === 'aColor')) {
                    let info = progAttrLocs.get(prog);
                    if (!info) {
                        info = { pos: -1, color: -1 };
                        progAttrLocs.set(prog, info);
                    }
                    if (name === 'aPosition') info.pos = loc;
                    else info.color = loc;
                }
                return loc;
            };
        }

        if (typeof origUniformMatrix3fv === 'function') {
            protoGL2.uniformMatrix3fv = function (loc, transpose, data, srcOffset) {
                if (loc && worldMatLocs.has(loc) && !transpose && data) {
                    const st = getGlState(this);
                    if (st.prog) {
                        const off = srcOffset || 0;
                        if (data.length >= off + 9) {
                            let m = st.progMats.get(st.prog);
                            if (!m) {
                                m = new Float32Array(9);
                                st.progMats.set(st.prog, m);
                            }
                            for (let i = 0; i < 9; i++) m[i] = data[off + i];
                        }
                    }
                }
                return origUniformMatrix3fv.apply(this, arguments);
            };
        }

        if (typeof origCreateVertexArray === 'function') {
            protoGL2.createVertexArray = function () {
                const vao = origCreateVertexArray.call(this);
                if (vao) getGlState(this).vaoMap.set(vao, crearVaoState());
                return vao;
            };
        }

        if (typeof origBindVertexArray === 'function') {
            protoGL2.bindVertexArray = function (vao) {
                const st = getGlState(this);
                if (!vao) {
                    st.vao = st.defVao;
                } else {
                    let vs = st.vaoMap.get(vao);
                    if (!vs) {
                        vs = crearVaoState();
                        st.vaoMap.set(vao, vs);
                    }
                    st.vao = vs;
                }
                return origBindVertexArray.call(this, vao);
            };
        }

        if (typeof origBindBuffer === 'function') {
            protoGL2.bindBuffer = function (target, buf) {
                const st = getGlState(this);
                if (target === GL.ARRAY_BUFFER) st.arrayBuf = buf || null;
                else if (target === GL.ELEMENT_ARRAY_BUFFER) st.vao.elemBuf = buf || null;
                return origBindBuffer.call(this, target, buf);
            };
        }

        if (typeof origVertexAttribPointer === 'function') {
            protoGL2.vertexAttribPointer = function (index, size, type, normalized, stride, offset) {
                if (index >= 0 && index < 8) {
                    const st = getGlState(this);
                    let slot = st.vao.attrs[index];
                    if (!slot) {
                        slot = { buf: null, size: 0, type: 0, norm: false, stride: 0, offset: 0 };
                        st.vao.attrs[index] = slot;
                    }
                    slot.buf = st.arrayBuf;
                    slot.size = size;
                    slot.type = type;
                    slot.norm = Boolean(normalized);
                    slot.stride = stride;
                    slot.offset = offset;
                }
                return origVertexAttribPointer.call(this, index, size, type, normalized, stride, offset);
            };
        }

        if (typeof origBufferData === 'function') {
            protoGL2.bufferData = function (target, data, usage, srcOffset, length) {
                const res = origBufferData.apply(this, arguments);
                if (target === GL.ARRAY_BUFFER || target === GL.ELEMENT_ARRAY_BUFFER) {
                    const st = getGlState(this);
                    const buf = target === GL.ARRAY_BUFFER ? st.arrayBuf : st.vao.elemBuf;
                    if (buf) {
                        if (typeof data === 'number') {
                            if (data > 0 && data <= MAX_MIRROR_BYTES) {
                                let sh = bufShadows.get(buf);
                                if (!sh || sh.data.byteLength < data) {
                                    sh = { data: new Uint8Array(data), size: data };
                                    bufShadows.set(buf, sh);
                                } else {
                                    sh.size = data;
                                }
                            } else {
                                bufShadows.delete(buf);
                            }
                        } else {
                            const view = toUint8Slice(data, srcOffset, length);
                            if (view) {
                                if (view.byteLength <= MAX_MIRROR_BYTES) {
                                    let sh = bufShadows.get(buf);
                                    if (!sh || sh.data.byteLength < view.byteLength) {
                                        sh = { data: new Uint8Array(view.byteLength), size: view.byteLength };
                                        bufShadows.set(buf, sh);
                                    } else {
                                        sh.size = view.byteLength;
                                    }
                                    sh.data.set(view, 0);
                                } else {
                                    bufShadows.delete(buf);
                                    if (target === GL.ARRAY_BUFFER) inspeccionarCuadMundo(buf, view, 0);
                                }
                            }
                        }
                    }
                }
                return res;
            };
        }

        if (typeof origBufferSubData === 'function') {
            protoGL2.bufferSubData = function (target, dstOffset, srcData, srcOffset, length) {
                const res = origBufferSubData.apply(this, arguments);
                if (target === GL.ARRAY_BUFFER || target === GL.ELEMENT_ARRAY_BUFFER) {
                    const st = getGlState(this);
                    const buf = target === GL.ARRAY_BUFFER ? st.arrayBuf : st.vao.elemBuf;
                    if (buf) {
                        const view = toUint8Slice(srcData, srcOffset, length);
                        if (view) {
                            const off = dstOffset || 0;
                            const sh = bufShadows.get(buf);
                            if (sh && off + view.byteLength <= sh.data.byteLength) {
                                sh.data.set(view, off);
                            } else if (target === GL.ARRAY_BUFFER && off === 0) {
                                inspeccionarCuadMundo(buf, view, 0);
                            }
                        }
                    }
                }
                return res;
            };
        }

        protoGL2.drawElements = function (mode, count, type, offset) {
            if (!prefs.activo || mode !== GL.TRIANGLES || count < 6 || count % 6 !== 0) {
                return origDrawElements.call(this, mode, count, type, offset);
            }

            const st = getGlState(this);
            const prog = st.prog;
            const mat = prog ? st.progMats.get(prog) : null;
            if (!mat) return origDrawElements.call(this, mode, count, type, offset);

            const a = mat[0];
            const b = mat[1];
            const c = mat[3];
            const d = mat[4];
            const tx = mat[6];
            const ty = mat[7];

            const attrs = buscarAtributosBatch(st.vao, prog);
            if (!attrs) return origDrawElements.call(this, mode, count, type, offset);

            // Cámara mundial (draws[0] de PixiJS)
            if (count === 6 && (offset || 0) === 0) {
                const wb = worldQuadBounds.get(attrs.vBuf);
                if (wb && Math.abs(b) < 0.01 && Math.abs(c) < 0.01 && a > 0.01 && d > 0.01) {
                    lastWorldMat.set(mat);
                    lastWorldBounds = wb;
                    hasWorldMat = true;
                }
                return origDrawElements.call(this, mode, count, type, offset);
            }

            if (count < 12 || count > 600) {
                return origDrawElements.call(this, mode, count, type, offset);
            }
            const canvas = this.canvas;
            const cw = canvas ? canvas.width : 0;
            const ch = canvas ? canvas.height : 0;
            if (cw < 400 || ch < 300) {
                return origDrawElements.call(this, mode, count, type, offset);
            }
            if (
                Math.abs(b) > 0.01 || Math.abs(c) > 0.01 ||
                a < 0.25 || a > 2.2 || Math.abs(a - d) > 0.02 ||
                tx < cw * 0.5 || ty < ch * 0.45
            ) {
                return origDrawElements.call(this, mode, count, type, offset);
            }

            const vSnap = bufShadows.get(attrs.vBuf);
            const eSnap = st.vao.elemBuf ? bufShadows.get(st.vao.elemBuf) : null;
            if (!vSnap || !eSnap) return origDrawElements.call(this, mode, count, type, offset);

            const vDv = new DataView(vSnap.data.buffer, vSnap.data.byteOffset, vSnap.size);
            const eDv = new DataView(eSnap.data.buffer, eSnap.data.byteOffset, eSnap.size);
            const stride = attrs.posAttr.stride || 24;
            const posOff = attrs.posAttr.offset;
            const colOff = attrs.colAttr.offset;
            if (posOff + 8 > stride || colOff + 4 > stride) {
                return origDrawElements.call(this, mode, count, type, offset);
            }
            const maxVerts = Math.floor(Math.max(0, vSnap.size - posOff) / stride);
            const byteOff = offset || 0;
            const totalQuads = count / 6;

            quadsLen = 0;
            let bg = null;

            for (let q = 0; q < totalQuads; q++) {
                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                let v0 = -1, v1 = -1, v2 = -1, v3 = -1;
                let uniq = 0;

                for (let k = 0; k < 6; k++) {
                    const vi = leerIndice(eDv, byteOff, q * 6 + k, type);
                    if (vi < 0 || vi >= maxVerts) { uniq = 0; break; }
                    if (vi !== v0 && vi !== v1 && vi !== v2 && vi !== v3) {
                        if (uniq === 0) v0 = vi;
                        else if (uniq === 1) v1 = vi;
                        else if (uniq === 2) v2 = vi;
                        else if (uniq === 3) v3 = vi;
                        uniq++;
                    }
                    const pBase = posOff + vi * stride;
                    const x = vDv.getFloat32(pBase, true);
                    const y = vDv.getFloat32(pBase + 4, true);
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }

                if (uniq !== 4 || !Number.isFinite(minX)) continue;
                const w = maxX - minX;
                const h = maxY - minY;
                const qObj = getQuadObj(quadsLen++);
                qObj.q = q;
                qObj.minX = minX; qObj.minY = minY;
                qObj.maxX = maxX; qObj.maxY = maxY;
                qObj.w = w; qObj.h = h;
                qObj.cx = (minX + maxX) * 0.5;
                qObj.cy = (minY + maxY) * 0.5;
                qObj.v0 = v0; qObj.v1 = v1; qObj.v2 = v2; qObj.v3 = v3;

                if (w >= 140 && w <= 460 && h >= 140 && h <= 460 && Math.abs(w - h) <= 45) {
                    if (!bg || w * h > bg.w * bg.h) bg = qObj;
                }
            }

            if (!bg) return origDrawElements.call(this, mode, count, type, offset);

            const scrRight = bg.maxX * a + tx;
            const scrBottom = bg.maxY * d + ty;
            if (scrRight < cw - 90 || scrRight > cw + 40 || scrBottom < ch - 90 || scrBottom > ch + 40) {
                return origDrawElements.call(this, mode, count, type, offset);
            }

            dotsPool.length = 0;
            for (let i = 0; i < quadsLen; i++) {
                const qObj = quadsPool[i];
                if (qObj === bg) continue;
                if (
                    qObj.w >= 4 && qObj.w <= 42 && qObj.h >= 4 && qObj.h <= 42 &&
                    Math.abs(qObj.w - qObj.h) <= 10 &&
                    qObj.cx >= bg.minX - 6 && qObj.cx <= bg.maxX + 6 &&
                    qObj.cy >= bg.minY - 6 && qObj.cy <= bg.maxY + 6
                ) {
                    dotsPool.push(qObj);
                }
            }

            if (dotsPool.length === 0) {
                return origDrawElements.call(this, mode, count, type, offset);
            }

            const padX = Math.max(0, -bg.minX);
            const padY = Math.max(0, -bg.minY);
            const innerW = Math.max(10, bg.w - padX * 2);
            const innerH = Math.max(10, bg.h - padY * 2);

            targetDots.length = 0;
            skipIdxBuf.length = 0;
            let elegidoIdx = 0;

            if (prefs.modoPunto === 'todos') {
                for (let i = 0; i < dotsPool.length; i++) {
                    targetDots.push(dotsPool[i]);
                    skipIdxBuf.push(dotsPool[i].q);
                }
            } else if (prefs.modoPunto === 'indice') {
                elegidoIdx = prefs.indicePunto < dotsPool.length ? prefs.indicePunto : 0;
                targetDots.push(dotsPool[elegidoIdx]);
                skipIdxBuf.push(dotsPool[elegidoIdx].q);
            } else {
                if (dotsPool.length > 1 && hasWorldMat) {
                    const worldX = (cw * 0.5 - lastWorldMat[6]) / lastWorldMat[0];
                    const worldY = (ch * 0.5 - lastWorldMat[7]) / lastWorldMat[4];
                    const wx = (worldX - lastWorldBounds.minX) / lastWorldBounds.w;
                    const wy = (worldY - lastWorldBounds.minY) / lastWorldBounds.h;
                    const expX = bg.minX + padX + wx * innerW;
                    const expY = bg.minY + padY + wy * innerH;

                    let bestDist = Infinity;
                    for (let i = 0; i < dotsPool.length; i++) {
                        const dx = dotsPool[i].cx - expX;
                        const dy = dotsPool[i].cy - expY;
                        const d2 = dx * dx + dy * dy;
                        if (d2 < bestDist) {
                            bestDist = d2;
                            elegidoIdx = i;
                        }
                    }
                }
                targetDots.push(dotsPool[elegidoIdx]);
                skipIdxBuf.push(dotsPool[elegidoIdx].q);
            }

            const t = performance.now();
            const dotPrincipal = targetDots[0];
            let nx = (dotPrincipal.cx - (bg.minX + padX)) / innerW;
            let ny = (dotPrincipal.cy - (bg.minY + padY)) / innerH;
            if (nx < 0) nx = 0; else if (nx > 0.9999) nx = 0.9999;
            if (ny < 0) ny = 0; else if (ny > 0.9999) ny = 0.9999;
            const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
            const enBorde = prefs.alertaBorde && edgeDist < 0.14;

            estadoUI.puntosEnFrame = dotsPool.length;
            estadoUI.objetivoIdx = elegidoIdx;
            estadoUI.enBorde = enBorde;
            estadoUI.ultimoHitMs = t;

            const blinkActivo = debeParpadear();
            const vel = prefs.velocidad;
            let alphaBlink = 1;
            let scaleFactor = 1;
            let whiteMix = 0;
            let shakeX = 0;
            let shakeY = 0;
            let flashOnEdge = false;

            if (blinkActivo) {
                const amp = prefs.escalaAmp;
                if (prefs.estilo === 'flash') {
                    const cycle = 280 / vel;
                    const on = (Math.floor(t / cycle) % 2) === 0;
                    if (on && !lastFlashOn) flashOnEdge = true;
                    lastFlashOn = on;
                    alphaBlink = on ? 1 : 0;
                    if (on) {
                        const kick = Math.max(0, 1 - ((t % cycle) / cycle) * 1.45);
                        if (prefs.escala) scaleFactor = 1 + amp * 0.65 * kick;
                        if (prefs.destello) whiteMix = kick * 0.65;
                        if (prefs.temblor && kick > 0.25) {
                            shakeX = Math.sin(t * 0.15) * 1.75 * kick;
                            shakeY = Math.cos(t * 0.19) * 1.75 * kick;
                        }
                    }
                } else if (prefs.estilo === 'dobleFlash') {
                    const period = 900 / vel;
                    const ph = (t % period) / period;
                    let on = false;
                    let kick = 0;
                    if (ph < 0.14) { on = true; kick = 1 - ph / 0.14; }
                    else if (ph >= 0.24 && ph < 0.38) { on = true; kick = 1 - (ph - 0.24) / 0.14; }
                    if (on && !lastFlashOn) flashOnEdge = true;
                    lastFlashOn = on;
                    alphaBlink = on ? 1 : 0;
                    if (on) {
                        if (prefs.escala) scaleFactor = 1 + amp * 0.72 * kick;
                        if (prefs.destello) whiteMix = kick * 0.72;
                        if (prefs.temblor) {
                            shakeX = Math.sin(t * 0.17) * 1.9 * kick;
                            shakeY = Math.cos(t * 0.21) * 1.9 * kick;
                        }
                    }
                } else {
                    lastFlashOn = false;
                    let wave;
                    if (prefs.estilo === 'latido') {
                        wave = calcularLatido(t, vel);
                    } else if (prefs.estilo === 'respira') {
                        const s = (Math.sin(t * 0.0055 * vel) + 1) * 0.5;
                        wave = s * s * (3 - 2 * s);
                    } else if (prefs.estilo === 'onda') {
                        const period = 860 / vel;
                        const ph = (t % period) / period;
                        wave = Math.pow(1 - ph, 1.75);
                    } else {
                        wave = (Math.sin(t * 0.011 * vel) + 1) * 0.5;
                    }
                    alphaBlink = prefs.opacidadMin + (1 - prefs.opacidadMin) * wave;
                    if (prefs.escala) scaleFactor = (1 - amp * 0.26) + amp * wave;
                    if (prefs.destello && wave > 0.62) {
                        whiteMix = ((wave - 0.62) / 0.38) * 0.7;
                    }
                    if (prefs.temblor && wave > 0.7) {
                        const sh = (wave - 0.7) / 0.3;
                        shakeX = Math.sin(t * 0.15) * 1.85 * sh;
                        shakeY = Math.cos(t * 0.19) * 1.85 * sh;
                    }
                }
            } else {
                lastFlashOn = false;
            }

            let useRgb = false;
            let rgbBytes = null;
            let cssHex = '#ffffff';
            let esArcoiris = false;

            if (enBorde) {
                useRgb = true;
                rgbBytes = colorAlertaBytes;
                cssHex = prefs.colorAlerta;
            } else if (prefs.tinte === 'foco') {
                useRgb = true;
                rgbBytes = tieneEnfoque ? colorFocusOnBytes : colorFocusOffBytes;
                cssHex = tieneEnfoque ? prefs.colorFocusOn : prefs.colorFocusOff;
            } else if (blinkActivo && prefs.tinte === 'arcoiris') {
                esArcoiris = true;
                useRgb = true;
                hsvToRgbBytes((t * 0.00028 * prefs.velocidadRgb) % 1, 0.9, 1.0, tmpRgb);
                rgbBytes = tmpRgb;
                cssHex = (t - lastRainbowCssMs >= 75 || !lastCssColor)
                    ? bytesToHex(tmpRgb[0], tmpRgb[1], tmpRgb[2])
                    : lastCssColor;
            } else if (blinkActivo && prefs.tinte === 'fijo') {
                useRgb = true;
                rgbBytes = colorFijoBytes;
                cssHex = prefs.colorFijo;
            } else {
                cssHex = colorHexDeVertice(vSnap.data, dotPrincipal.v0, stride, colOff);
            }

            actualizarOverlays(
                canvas, bg, dotPrincipal, dotsPool, skipIdxBuf,
                nx, ny, a, b, c, d, tx, ty,
                cssHex, blinkActivo, flashOnEdge, esArcoiris, t
            );

            if (blinkActivo && esModoFlash(prefs.estilo) && alphaBlink === 0) {
                dibujarSaltandoQuads(this, origDrawElements, mode, count, type, byteOff, totalQuads, skipIdxBuf);
                return;
            }

            const useAlpha = alphaBlink < 0.99;
            const useScale = Math.abs(scaleFactor - 1) >= 0.004;
            const useShake = Math.abs(shakeX) >= 0.05 || Math.abs(shakeY) >= 0.05;

            if (!useAlpha && !useScale && !useShake && !useRgb && whiteMix <= 0.01) {
                return origDrawElements.call(this, mode, count, type, offset);
            }

            for (let i = 0; i < targetDots.length; i++) {
                if (quadVerticesCompartidos(eDv, byteOff, totalQuads, type, skipIdxBuf, targetDots[i])) {
                    if (alphaBlink < 0.45) {
                        dibujarSaltandoQuads(this, origDrawElements, mode, count, type, byteOff, totalQuads, skipIdxBuf);
                        return;
                    }
                    return origDrawElements.call(this, mode, count, type, offset);
                }
            }

            const prevArrayBuf = st.arrayBuf;
            const needBind = prevArrayBuf !== attrs.vBuf;
            const quadBytes = 4 * stride;

            try {
                if (needBind) origBindBuffer.call(this, GL.ARRAY_BUFFER, attrs.vBuf);

                if (targetDots.length === 1) {
                    const dq = dotPrincipal;
                    const minV = Math.min(dq.v0, dq.v1, dq.v2, dq.v3);
                    const maxV = Math.max(dq.v0, dq.v1, dq.v2, dq.v3);
                    const byteStart = minV * stride;

                    if (maxV - minV === 3 && byteStart + quadBytes <= vSnap.size) {
                        if (scratchOrig.byteLength !== quadBytes) {
                            scratchOrig = new Uint8Array(quadBytes);
                            scratchMod = new Uint8Array(quadBytes);
                            scratchOrigDv = new DataView(scratchOrig.buffer);
                            scratchModDv = new DataView(scratchMod.buffer);
                        }
                        aplicarTransformQuad(
                            vSnap.data, scratchOrig, scratchOrigDv, scratchMod, scratchModDv,
                            byteStart, stride, posOff, colOff, dq.cx, dq.cy,
                            scaleFactor, useScale, shakeX, shakeY, useShake,
                            alphaBlink, useAlpha, rgbBytes, useRgb, whiteMix
                        );
                        origBufferSubData.call(this, GL.ARRAY_BUFFER, byteStart, scratchMod);
                        try {
                            origDrawElements.call(this, mode, count, type, offset);
                        } finally {
                            origBufferSubData.call(this, GL.ARRAY_BUFFER, byteStart, scratchOrig);
                        }
                        return;
                    }
                }

                let usedSlots = 0;
                for (let i = 0; i < targetDots.length; i++) {
                    const dq = targetDots[i];
                    const minV = Math.min(dq.v0, dq.v1, dq.v2, dq.v3);
                    const maxV = Math.max(dq.v0, dq.v1, dq.v2, dq.v3);
                    const byteStart = minV * stride;
                    if (maxV - minV === 3 && byteStart + quadBytes <= vSnap.size) {
                        const slot = getMultiSlot(usedSlots++, quadBytes);
                        slot.byteStart = byteStart;
                        aplicarTransformQuad(
                            vSnap.data, slot.orig, slot.origDv, slot.mod, slot.modDv,
                            byteStart, stride, posOff, colOff, dq.cx, dq.cy,
                            scaleFactor, useScale, shakeX, shakeY, useShake,
                            alphaBlink, useAlpha, rgbBytes, useRgb, whiteMix
                        );
                        origBufferSubData.call(this, GL.ARRAY_BUFFER, byteStart, slot.mod);
                    }
                }
                try {
                    origDrawElements.call(this, mode, count, type, offset);
                } finally {
                    for (let i = usedSlots - 1; i >= 0; i--) {
                        const slot = multiSlotPool[i];
                        origBufferSubData.call(this, GL.ARRAY_BUFFER, slot.byteStart, slot.orig);
                    }
                }
            } finally {
                if (needBind) origBindBuffer.call(this, GL.ARRAY_BUFFER, prevArrayBuf);
            }
        };
    }

    // === MENÚ NEGRO Y BLANCO ESTILO GOTA.IO (CERO backdrop-filter) ===
    function mostrarAviso(msg, esApagado = false) {
        if (!avisoEl || !avisoTxt) return;
        avisoTxt.textContent = msg;
        avisoEl.classList.toggle('wf-apagado', esApagado);
        avisoEl.classList.add('wf-visible');
        clearTimeout(timerAviso);
        timerAviso = setTimeout(() => avisoEl.classList.remove('wf-visible'), 1750);
    }

    function aplicarCambiosVisuales() {
        sincronizarColoresCache();
        sincronizarVarsCSS();
        sincronizarClasesBeacon();
        sincronizarClasesFrame();
        sincronizarClasesLayer();
        lastCssColor = '';
        lastBSize = 0;
        if (!prefs.activo) ocultarTodo();
        if (!prefs.estela) ocultarEstela();
        if (!prefs.companeros) ocultarAliados();
        if (!debeParpadear() || !necesitaBeacon()) ocultarBeacon();
        if (!necesitaFrame()) ocultarFrame();
    }

    function posicionarPanel() {
        if (!panelEl) return;
        const w = panelEl.offsetWidth || 376;
        const h = panelEl.offsetHeight || 420;
        const maxX = Math.max(8, window.innerWidth - w - 8);
        const maxY = Math.max(8, window.innerHeight - Math.min(h, window.innerHeight - 16) - 8);
        const x = prefs.panelX === null ? 16 : clampNum(prefs.panelX, 8, maxX, 16);
        const y = prefs.panelY === null ? 58 : clampNum(prefs.panelY, 8, maxY, 58);
        panelEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }

    function renderTab(id) {
        tabActiva = id;
        if (!uiRefs) return;
        for (let i = 0; i < uiRefs.tabBtns.length; i++) {
            uiRefs.tabBtns[i].classList.toggle('wf-on', uiRefs.tabBtns[i].dataset.tab === id);
        }
        for (let i = 0; i < uiRefs.tabPanes.length; i++) {
            uiRefs.tabPanes[i].classList.toggle('wf-on', uiRefs.tabPanes[i].dataset.pane === id);
        }
    }

    function actualizarPresetBtns() {
        if (!uiRefs) return;
        for (let i = 0; i < uiRefs.presetBtns.length; i++) {
            const b = uiRefs.presetBtns[i];
            b.classList.toggle('wf-on', prefs.presetActivo === b.dataset.preset);
        }
    }

    function setSliderUI(el, lbl, val, text) {
        if (el && document.activeElement !== el) el.value = String(val);
        if (lbl) lbl.textContent = text;
    }

    function setColorUI(el, val) {
        if (el && document.activeElement !== el) el.value = val;
    }

    function setTextIfChanged(el, txt) {
        if (el && el.textContent !== txt) el.textContent = txt;
    }

    function actualizarUI() {
        if (!uiRefs) return;
        const vivo = performance.now() - estadoUI.ultimoHitMs < 850;

        uiRefs.pillDot.classList.toggle('wf-live', vivo && prefs.activo && !estadoUI.enBorde);
        uiRefs.pillDot.classList.toggle('wf-warn', vivo && prefs.activo && estadoUI.enBorde);
        setTextIfChanged(
            uiRefs.pillTxt,
            !prefs.activo ? 'PAUSA' : (vivo ? (estadoUI.enBorde ? 'BORDE' : 'ACTIVO') : 'ESPERA')
        );

        setTextIfChanged(uiRefs.sFoco, tieneEnfoque ? 'Enfocada' : 'Sin foco');
        setTextIfChanged(uiRefs.sSec, vivo ? (prefs.sector ? estadoUI.sector : (prefs.coordenadas ? estadoUI.coords : 'Activo')) : '—');
        setTextIfChanged(uiRefs.sPts, vivo ? `${estadoUI.puntosEnFrame} (#${estadoUI.objetivoIdx + 1})` : '0');

        for (let i = 0; i < uiRefs.toggles.length; i++) {
            const inp = uiRefs.toggles[i];
            inp.checked = Boolean(prefs[inp.dataset.toggle]);
        }

        for (let i = 0; i < uiRefs.segs.length; i++) {
            const b = uiRefs.segs[i];
            b.classList.toggle('wf-on', String(prefs[b.dataset.seg]) === b.dataset.val);
        }

        actualizarPresetBtns();

        setTextIfChanged(uiRefs.hintFoco, HINT_FOCO[prefs.modoFoco] || '');
        setTextIfChanged(uiRefs.hintPunto, HINT_PUNTO[prefs.modoPunto] || '');
        setTextIfChanged(uiRefs.hintEstilo, HINT_ESTILO[prefs.estilo] || '');
        setTextIfChanged(uiRefs.hintTinte, HINT_TINTE[prefs.tinte] || '');

        uiRefs.objManualWrap.style.display = prefs.modoPunto === 'indice' ? 'flex' : 'none';
        setTextIfChanged(uiRefs.objVal, `Punto ${prefs.indicePunto + 1}`);

        uiRefs.rowFijo.style.display = prefs.tinte === 'fijo' ? 'flex' : 'none';
        uiRefs.rowFoco.style.display = prefs.tinte === 'foco' ? 'flex' : 'none';
        uiRefs.rowRgb.style.display = prefs.tinte === 'arcoiris' ? 'flex' : 'none';
        uiRefs.rowAlerta.style.display = prefs.alertaBorde ? 'flex' : 'none';
        uiRefs.estelaSub.style.display = prefs.estela ? 'flex' : 'none';

        setColorUI(uiRefs.cFijo, prefs.colorFijo);
        setColorUI(uiRefs.cOn, prefs.colorFocusOn);
        setColorUI(uiRefs.cOff, prefs.colorFocusOff);
        setColorUI(uiRefs.cAlerta, prefs.colorAlerta);

        setSliderUI(uiRefs.rVel, uiRefs.vVel, prefs.velocidad, `${prefs.velocidad.toFixed(2)}×`);
        setSliderUI(uiRefs.rVelRgb, uiRefs.vVelRgb, prefs.velocidadRgb, `${prefs.velocidadRgb.toFixed(1)}×`);
        setSliderUI(uiRefs.rOpMin, uiRefs.vOpMin, Math.round(prefs.opacidadMin * 100), `${Math.round(prefs.opacidadMin * 100)}%`);
        setSliderUI(uiRefs.rTam, uiRefs.vTam, Math.round(prefs.tamanoAnillo * 100), `${prefs.tamanoAnillo.toFixed(2)}×`);
        setSliderUI(uiRefs.rOpFrame, uiRefs.vOpFrame, Math.round(prefs.opacidadFrame * 100), `${Math.round(prefs.opacidadFrame * 100)}%`);
        setSliderUI(uiRefs.rGrosor, uiRefs.vGrosor, prefs.grosorLinea, `${prefs.grosorLinea.toFixed(1)} px`);
    }

    function abrirPanel() {
        if (!panelEl) return;
        diagAbierto = true;
        renderTab(tabActiva);
        actualizarUI();
        panelEl.classList.add('wf-visible');
        posicionarPanel();
        if (!timerDiag) timerDiag = setInterval(actualizarUI, 450);
    }

    function cerrarPanel() {
        if (!panelEl) return;
        diagAbierto = false;
        panelEl.classList.remove('wf-visible');
        if (timerDiag) {
            clearInterval(timerDiag);
            timerDiag = null;
        }
    }

    function buildToggleChip(key, label, tip, note) {
        const noteHtml = note ? `<small class="wf-cnote">${note}</small>` : '';
        return `<label class="wf-chip" title="${tip}"><input type="checkbox" data-toggle="${key}"><span class="wf-chip-in"><span class="wf-chip-top"><b>${label}</b><i class="wf-dot-sw"></i></span>${noteHtml}</span></label>`;
    }

    function iniciarUI() {
        if (!document.head || !document.body) {
            setTimeout(iniciarUI, 50);
            return;
        }
        if (document.getElementById('wf-mb-layer')) return;

        const estilo = document.createElement('style');
        estilo.id = 'wf-mb-estilos';
        estilo.textContent = `
            @keyframes wfMbRingLoop { 0% { transform: scale(0.58); opacity: 0.92; } 100% { transform: scale(2.25); opacity: 0; } }
            @keyframes wfMbRingA { 0% { transform: scale(0.55); opacity: 0.95; } 100% { transform: scale(2.2); opacity: 0; } }
            @keyframes wfMbRingB { 0% { transform: scale(0.55); opacity: 0.95; } 100% { transform: scale(2.2); opacity: 0; } }
            @keyframes wfMbSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @keyframes wfMbDiamond { 0%, 100% { transform: rotate(45deg) scale(0.94); opacity: 0.72; } 50% { transform: rotate(45deg) scale(1.16); opacity: 1; } }
            @keyframes wfMbHalo { 0% { transform: scale(0.75); opacity: 0.42; } 100% { transform: scale(1.85); opacity: 0; } }
            @keyframes wfMbFramePulse { 0%, 100% { opacity: var(--wf-frame-op); } 50% { opacity: calc(var(--wf-frame-op) * 0.45); } }
            @keyframes wfMbAllyPulse { 0%, 100% { opacity: 0.28; } 50% { opacity: 0.78; } }

            /* === CAPA OVERLAY GPU === */
            #wf-mb-layer {
                position: fixed;
                inset: 0;
                overflow: hidden;
                pointer-events: none;
                contain: strict;
                color: #ffffff;
                --wf-c: #ffffff;
                --wf-lw: 1.5px;
                --wf-frame-op: 0.9;
                --wf-spin-dur: 5.5s;
                --wf-ring-dur: 0.95s;
                z-index: 999994;
            }
            #wf-mb-frame {
                position: fixed; left: 0; top: 0; width: 212px; height: 212px;
                overflow: hidden; pointer-events: none; color: var(--wf-c);
                box-sizing: border-box; opacity: 0; display: none; will-change: transform, opacity;
            }
            #wf-mb-frame.wf-on { display: block; opacity: var(--wf-frame-op); }
            #wf-mb-frame.wf-on.wf-frame-pulse:not(.wf-dim) { animation: wfMbFramePulse 2.2s ease-in-out infinite; }
            #wf-mb-frame.wf-on.wf-dim { opacity: calc(var(--wf-frame-op) * 0.56); }
            #wf-mb-frame > i {
                position: absolute; width: 11px; height: 11px;
                border-color: currentColor; border-style: solid; border-width: 0; display: none;
            }
            #wf-mb-frame.wf-corners > i { display: block; }
            #wf-mb-frame > i.wf-tl { top: 0; left: 0; border-top-width: var(--wf-lw); border-left-width: var(--wf-lw); }
            #wf-mb-frame > i.wf-tr { top: 0; right: 0; border-top-width: var(--wf-lw); border-right-width: var(--wf-lw); }
            #wf-mb-frame > i.wf-bl { bottom: 0; left: 0; border-bottom-width: var(--wf-lw); border-left-width: var(--wf-lw); }
            #wf-mb-frame > i.wf-br { bottom: 0; right: 0; border-bottom-width: var(--wf-lw); border-right-width: var(--wf-lw); }
            #wf-mb-border { position: absolute; inset: 0; border: var(--wf-lw) solid currentColor; opacity: 0.4; display: none; box-sizing: border-box; }
            #wf-mb-frame.wf-border #wf-mb-border { display: block; }
            #wf-mb-gx, #wf-mb-gy { position: absolute; background: currentColor; opacity: 0; display: none; will-change: transform; }
            #wf-mb-frame.wf-ejes #wf-mb-gx { display: block; opacity: 0.34; left: 0; right: 0; top: 0; height: 1px; }
            #wf-mb-frame.wf-ejes #wf-mb-gy { display: block; opacity: 0.34; top: 0; bottom: 0; left: 0; width: 1px; }
            .wf-mb-chip-map {
                position: absolute; padding: 0 4.5px; border-radius: 3px;
                background: rgba(8, 8, 10, 0.85); border: 1px solid rgba(255, 255, 255, 0.22);
                color: currentColor; font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
                font-size: 9.5px; font-weight: 700; line-height: 1.4; letter-spacing: 0.35px;
                display: none; white-space: nowrap;
            }
            #wf-mb-sec { top: 4px; left: 5px; }
            #wf-mb-coords { bottom: 4px; left: 5px; font-size: 8.5px; }
            #wf-mb-cnt { top: 4px; right: 5px; font-size: 9px; }
            #wf-mb-frame.wf-sec #wf-mb-sec { display: block; }
            #wf-mb-frame.wf-coords #wf-mb-coords { display: block; }
            #wf-mb-frame.wf-cnt #wf-mb-cnt { display: block; }
            .wf-mb-trail {
                position: fixed; left: 0; top: 0; width: 6px; height: 6px; margin: -3px 0 0 -3px;
                border-radius: 50%; background: var(--wf-c); opacity: 0; box-sizing: border-box;
                will-change: transform, opacity;
            }
            #wf-mb-layer.wf-trail-aros .wf-mb-trail { background: transparent; border: 1.3px solid var(--wf-c); }
            #wf-mb-layer.wf-trail-rombos .wf-mb-trail { border-radius: 1px; }
            .wf-mb-ally {
                position: fixed; left: 0; top: 0; width: 12px; height: 12px; margin: -6px 0 0 -6px;
                border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.72); opacity: 0;
                box-sizing: border-box; will-change: transform, opacity;
            }
            #wf-mb-layer.wf-party-pulse .wf-mb-ally { animation: wfMbAllyPulse 1.5s ease-in-out infinite; }
            #wf-mb-beacon {
                position: fixed; left: 0; top: 0; width: 14px; height: 14px; margin: -7px 0 0 -7px;
                border-radius: 50%; color: var(--wf-c); display: none; will-change: transform;
            }
            #wf-mb-beacon.wf-on { display: block; }
            #wf-mb-beacon::before {
                content: ""; position: absolute; inset: 0; border-radius: 50%;
                border: var(--wf-lw) solid currentColor; display: none; box-sizing: border-box;
                will-change: transform, opacity;
            }
            #wf-mb-beacon.wf-on.wf-ring::before { display: block; animation: wfMbRingLoop var(--wf-ring-dur) cubic-bezier(0.22, 0.61, 0.36, 1) infinite; }
            #wf-mb-beacon.wf-on.wf-ring.wf-flash-sync::before { animation: wfMbRingA 0.32s ease-out forwards; }
            #wf-mb-beacon.wf-on.wf-ring.wf-flash-sync.wf-alt::before { animation: wfMbRingB 0.32s ease-out forwards; }
            #wf-mb-halo { position: absolute; inset: -3px; border-radius: 50%; background: currentColor; display: none; will-change: transform, opacity; }
            #wf-mb-beacon.wf-on.wf-halo #wf-mb-halo { display: block; animation: wfMbHalo 1.05s ease-out infinite; }
            #wf-mb-rombo { position: absolute; inset: -3px; border: var(--wf-lw) solid currentColor; border-radius: 1.5px; display: none; box-sizing: border-box; will-change: transform, opacity; }
            #wf-mb-beacon.wf-on.wf-rombo #wf-mb-rombo { display: block; animation: wfMbDiamond 1.25s ease-in-out infinite; }
            #wf-mb-cruz { position: absolute; inset: -7px; display: none; }
            #wf-mb-beacon.wf-on.wf-cruz #wf-mb-cruz { display: block; }
            #wf-mb-cruz::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: var(--wf-lw); transform: translateY(-50%); background: linear-gradient(to right, currentColor 0 5px, transparent 5px calc(100% - 5px), currentColor calc(100% - 5px) 100%); }
            #wf-mb-cruz::after { content: ""; position: absolute; top: 0; bottom: 0; left: 50%; width: var(--wf-lw); transform: translateX(-50%); background: linear-gradient(to bottom, currentColor 0 5px, transparent 5px calc(100% - 5px), currentColor calc(100% - 5px) 100%); }
            #wf-mb-mira { position: absolute; inset: -5px; display: none; will-change: transform; }
            #wf-mb-beacon.wf-on.wf-mira #wf-mb-mira { display: block; }
            #wf-mb-beacon.wf-on.wf-mira.wf-mira-spin #wf-mb-mira { animation: wfMbSpin var(--wf-spin-dur) linear infinite; }
            #wf-mb-mira > i { position: absolute; width: 5px; height: 5px; border-color: currentColor; border-style: solid; border-width: 0; }
            #wf-mb-mira > i.wf-tl { top: 0; left: 0; border-top-width: var(--wf-lw); border-left-width: var(--wf-lw); }
            #wf-mb-mira > i.wf-tr { top: 0; right: 0; border-top-width: var(--wf-lw); border-right-width: var(--wf-lw); }
            #wf-mb-mira > i.wf-bl { bottom: 0; left: 0; border-bottom-width: var(--wf-lw); border-left-width: var(--wf-lw); }
            #wf-mb-mira > i.wf-br { bottom: 0; right: 0; border-bottom-width: var(--wf-lw); border-right-width: var(--wf-lw); }

            /* === ESTILO NEGRO Y BLANCO — PREDOMINIO NEGRO (0 BLUR) === */
            #wf-mb-panel, #wf-mb-aviso {
                --wf-font: 'Ubuntu', 'Segoe UI', system-ui, -apple-system, sans-serif;
                --wf-bg: #0b0b0c;
                --wf-head: #050506;
                --wf-card: #131315;
                --wf-ctrl: #080809;
                --wf-line: rgba(255, 255, 255, 0.11);
                --wf-line-2: rgba(255, 255, 255, 0.24);
                --wf-tx: #f5f5f5;
                --wf-tx-dim: #9a9a9e;
                --wf-acc: #ffffff;
                --wf-acc-tx: #09090b;
                --wf-acc-soft: rgba(255, 255, 255, 0.12);
                --wf-acc-line: rgba(255, 255, 255, 0.58);
                --wf-off-track: #26262a;
                --wf-off-knob: #8a8a90;
                font-family: var(--wf-font);
            }

            /* === AVISO FLOTANTE === */
            #wf-mb-aviso {
                position: fixed;
                bottom: 24px;
                left: 50%;
                transform: translate3d(-50%, 0, 0);
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 7px 14px;
                background: var(--wf-bg);
                border: 1px solid var(--wf-line-2);
                border-radius: 6px;
                color: var(--wf-tx);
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
            #wf-mb-aviso.wf-visible { opacity: 1; visibility: visible; }
            #wf-mb-aviso .wf-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--wf-acc); }
            #wf-mb-aviso.wf-apagado .wf-dot { background: transparent; border: 1.5px solid var(--wf-tx-dim); }

            /* === PANEL PRINCIPAL F9 === */
            #wf-mb-panel, #wf-mb-panel * { box-sizing: border-box; }
            #wf-mb-panel {
                position: fixed;
                left: 0;
                top: 0;
                width: 376px;
                max-width: calc(100vw - 16px);
                max-height: calc(100vh - 16px);
                display: none;
                flex-direction: column;
                border-radius: 8px;
                background: var(--wf-bg);
                border: 1px solid var(--wf-line-2);
                border-top: 2px solid var(--wf-acc);
                box-shadow: 0 18px 44px rgba(0, 0, 0, 0.85);
                color: var(--wf-tx);
                font-size: 12px;
                line-height: 1.35;
                user-select: none;
                overflow: hidden;
                z-index: 999999;
            }
            #wf-mb-panel.wf-visible { display: flex; }

            /* Cabecera */
            .wf-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 9px 12px;
                background: var(--wf-head);
                border-bottom: 1px solid var(--wf-line);
                cursor: grab;
                flex-shrink: 0;
            }
            .wf-head:active { cursor: grabbing; }
            .wf-title-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
            .wf-title-wrap strong {
                font-size: 12.5px;
                font-weight: 700;
                letter-spacing: 0.45px;
                color: var(--wf-acc);
                white-space: nowrap;
            }
            .wf-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 2px 7px;
                border-radius: 99px;
                background: var(--wf-card);
                border: 1px solid var(--wf-line);
                font-size: 9.5px;
                font-weight: 700;
                letter-spacing: 0.35px;
                color: var(--wf-tx-dim);
            }
            .wf-pdot { width: 6px; height: 6px; border-radius: 50%; background: #52525b; }
            .wf-pdot.wf-live { background: #ffffff; }
            .wf-pdot.wf-warn { background: transparent; border: 1.5px solid #ffffff; }
            .wf-close {
                appearance: none;
                width: 24px;
                height: 24px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border: 1px solid transparent;
                border-radius: 5px;
                background: transparent;
                color: var(--wf-tx-dim);
                font-size: 13px;
                cursor: pointer;
            }
            .wf-close:hover { background: var(--wf-card); color: var(--wf-acc); border-color: var(--wf-line-2); }

            /* Pestañas */
            .wf-tabs {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 4px;
                padding: 7px 12px 0;
                background: var(--wf-head);
                border-bottom: 1px solid var(--wf-line);
                flex-shrink: 0;
            }
            .wf-tab {
                appearance: none;
                padding: 7px 6px;
                border: none;
                border-bottom: 2px solid transparent;
                border-radius: 5px 5px 0 0;
                background: transparent;
                color: var(--wf-tx-dim);
                font-family: inherit;
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
            }
            .wf-tab:hover { color: var(--wf-tx); background: rgba(255, 255, 255, 0.05); }
            .wf-tab.wf-on {
                color: var(--wf-acc);
                background: var(--wf-bg);
                border-bottom-color: var(--wf-acc);
            }

            /* Cuerpo */
            .wf-body {
                padding: 11px 12px;
                overflow-y: auto;
                max-height: min(500px, calc(100vh - 130px));
                scrollbar-width: thin;
                scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
            }
            .wf-body::-webkit-scrollbar { width: 5px; }
            .wf-body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 3px; }

            .wf-pane { display: none; flex-direction: column; gap: 9px; }
            .wf-pane.wf-on { display: flex; }

            /* Ayudas contextuales discretas */
            .wf-hint {
                margin: 0;
                font-size: 10px;
                line-height: 1.3;
                color: var(--wf-tx-dim);
            }
            .wf-sdesc {
                font-size: 9.5px;
                line-height: 1.25;
                color: var(--wf-tx-dim);
            }

            /* Barra de estado */
            .wf-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
            .wf-sbox {
                padding: 6px 8px;
                border-radius: 6px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line);
                text-align: center;
            }
            .wf-sbox span { display: block; font-size: 9.5px; color: var(--wf-tx-dim); }
            .wf-sbox b { display: block; margin-top: 1px; font-size: 11.5px; font-weight: 700; color: var(--wf-acc); }

            /* Secciones */
            .wf-sec {
                display: flex;
                flex-direction: column;
                gap: 7px;
                padding: 9px;
                border-radius: 6px;
                background: var(--wf-card);
                border: 1px solid var(--wf-line);
            }
            .wf-stitle {
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 11px;
                font-weight: 600;
                color: var(--wf-tx-dim);
            }
            .wf-kbd {
                padding: 1px 5px;
                border-radius: 4px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line-2);
                color: var(--wf-tx);
                font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
                font-size: 9.5px;
                font-weight: 600;
            }

            /* Interruptor principal */
            .wf-master {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 9px 10px;
                border-radius: 6px;
                background: var(--wf-card);
                border: 1px solid var(--wf-line);
                cursor: pointer;
            }
            .wf-master:hover { border-color: var(--wf-line-2); }
            .wf-master-lbl { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--wf-acc); }
            .wf-sw-lg { position: relative; width: 36px; height: 20px; flex-shrink: 0; }
            .wf-sw-lg input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; z-index: 2; }
            .wf-sw-lg i {
                display: block; width: 100%; height: 100%; border-radius: 99px;
                background: var(--wf-off-track); border: 1px solid var(--wf-line); transition: background-color 0.14s ease;
            }
            .wf-sw-lg i::after {
                content: ""; position: absolute; top: 3px; left: 3px;
                width: 14px; height: 14px; border-radius: 50%; background: var(--wf-off-knob);
                transition: transform 0.14s ease, background-color 0.14s ease;
            }
            .wf-sw-lg input:checked + i { background: var(--wf-acc); border-color: var(--wf-acc); }
            .wf-sw-lg input:checked + i::after { transform: translateX(16px); background: var(--wf-acc-tx); }

            /* Chips de interruptor compactos (2 columnas, con nota opcional) */
            .wf-tgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
            .wf-chip { position: relative; display: block; cursor: pointer; height: 100%; }
            .wf-chip input { position: absolute; opacity: 0; pointer-events: none; width: 0; height: 0; }
            .wf-chip-in {
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 2px;
                height: 100%;
                padding: 6px 8px;
                border-radius: 5px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line);
                color: var(--wf-tx-dim);
                font-size: 11px;
                font-weight: 500;
                transition: background-color 0.1s ease, border-color 0.1s ease, color 0.1s ease;
            }
            .wf-chip-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                width: 100%;
            }
            .wf-chip-top b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .wf-cnote {
                display: block;
                font-size: 9.2px;
                line-height: 1.22;
                color: #7d7d84;
                font-weight: 400;
            }
            .wf-chip:hover .wf-chip-in { border-color: var(--wf-line-2); color: var(--wf-tx); }
            .wf-chip input:checked + .wf-chip-in {
                background: var(--wf-acc-soft);
                border-color: var(--wf-acc-line);
                color: var(--wf-acc);
            }
            .wf-chip input:checked + .wf-chip-in .wf-cnote { color: #b4b4bb; }
            .wf-dot-sw {
                position: relative;
                width: 24px;
                height: 14px;
                border-radius: 99px;
                background: var(--wf-off-track);
                flex-shrink: 0;
                transition: background-color 0.12s ease;
            }
            .wf-dot-sw::after {
                content: "";
                position: absolute;
                top: 2px;
                left: 2px;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: var(--wf-off-knob);
                transition: transform 0.12s ease, background-color 0.12s ease;
            }
            .wf-chip input:checked + .wf-chip-in .wf-dot-sw { background: var(--wf-acc); }
            .wf-chip input:checked + .wf-chip-in .wf-dot-sw::after { transform: translateX(10px); background: var(--wf-acc-tx); }

            /* Segmentos y botones */
            .wf-seg {
                display: grid;
                grid-auto-flow: column;
                grid-auto-columns: 1fr;
                gap: 3px;
                padding: 3px;
                border-radius: 6px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line);
            }
            .wf-seg button, .wf-btn {
                appearance: none;
                border: 1px solid transparent;
                border-radius: 4px;
                background: transparent;
                color: var(--wf-tx-dim);
                font-family: inherit;
                font-size: 11px;
                font-weight: 600;
                padding: 5px 4px;
                cursor: pointer;
                text-align: center;
                white-space: nowrap;
            }
            .wf-seg button:hover { color: var(--wf-acc); background: rgba(255, 255, 255, 0.08); }
            .wf-seg button.wf-on {
                background: var(--wf-acc);
                border-color: var(--wf-acc);
                color: var(--wf-acc-tx);
            }

            .wf-presets { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
            .wf-grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
            .wf-grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
            .wf-btn {
                background: var(--wf-ctrl);
                border-color: var(--wf-line-2);
                color: var(--wf-tx);
                padding: 6px 5px;
                font-size: 11px;
            }
            .wf-btn:hover { background: rgba(255, 255, 255, 0.12); color: var(--wf-acc); border-color: rgba(255, 255, 255, 0.4); }
            .wf-btn.wf-on { background: var(--wf-acc); border-color: var(--wf-acc); color: var(--wf-acc-tx); }
            .wf-btn.wf-danger:hover {
                background: rgba(255, 255, 255, 0.16);
                border-color: var(--wf-acc);
                color: var(--wf-acc);
            }

            /* Selector manual, colores y sub-opciones */
            .wf-step, .wf-colrow {
                display: none;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 5px 8px;
                border-radius: 5px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line);
                font-size: 11px;
            }
            .wf-step .wf-btn { padding: 2px 11px; font-size: 13px; line-height: 1.1; }
            .wf-colrow label { display: flex; align-items: center; gap: 6px; cursor: pointer; color: var(--wf-tx); }
            .wf-colrow input[type="color"] {
                width: 24px; height: 18px; padding: 0;
                border: 1px solid var(--wf-line-2); border-radius: 4px;
                background: transparent; cursor: pointer;
            }
            .wf-colrow.wf-rgb-row { flex-direction: column; align-items: stretch; gap: 4px; padding: 7px 8px; }

            .wf-sub {
                display: none;
                flex-direction: column;
                gap: 5px;
                padding: 6px 8px;
                border-radius: 5px;
                background: var(--wf-ctrl);
                border: 1px solid var(--wf-line);
            }
            .wf-sub-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 11px;
                color: var(--wf-tx-dim);
            }
            .wf-sub-row .wf-seg { width: 184px; padding: 2px; }
            .wf-sub-row .wf-seg button { font-size: 10.5px; padding: 3px 4px; }

            /* Deslizadores */
            .wf-srow { display: flex; flex-direction: column; gap: 3px; }
            .wf-shead { display: flex; justify-content: space-between; font-size: 11px; color: var(--wf-tx); }
            .wf-shead b { color: var(--wf-acc); font-weight: 700; font-variant-numeric: tabular-nums; }
            .wf-srow input[type="range"] {
                width: 100%; height: 5px; margin: 2px 0; appearance: none;
                border-radius: 99px; background: var(--wf-off-track); outline: none; cursor: pointer;
            }
            .wf-srow input[type="range"]::-webkit-slider-thumb {
                appearance: none; width: 14px; height: 14px; border-radius: 50%;
                background: var(--wf-acc); border: 2px solid var(--wf-bg); cursor: pointer;
            }
            .wf-srow input[type="range"]::-moz-range-thumb {
                width: 14px; height: 14px; border-radius: 50%;
                background: var(--wf-acc); border: 2px solid var(--wf-bg); cursor: pointer;
            }

            /* Atajos compactos */
            .wf-kline {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: center;
                gap: 6px 10px;
                font-size: 10px;
                color: var(--wf-tx-dim);
            }
            .wf-kline span { display: inline-flex; align-items: center; gap: 4px; }

            /* Pie */
            .wf-foot {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 7px 12px;
                background: var(--wf-head);
                border-top: 1px solid var(--wf-line);
                font-size: 10px;
                color: var(--wf-tx-dim);
                flex-shrink: 0;
            }
            .wf-foot a { color: var(--wf-acc); text-decoration: none; font-weight: 700; }
            .wf-foot a:hover { text-decoration: underline; }
        `;
        document.head.appendChild(estilo);

        // Capa overlay GPU
        layerEl = document.createElement('div');
        layerEl.id = 'wf-mb-layer';

        frameEl = document.createElement('div');
        frameEl.id = 'wf-mb-frame';
        frameEl.innerHTML = `
            <div id="wf-mb-border"></div>
            <div id="wf-mb-gx"></div><div id="wf-mb-gy"></div>
            <i class="wf-tl"></i><i class="wf-tr"></i><i class="wf-bl"></i><i class="wf-br"></i>
            <span id="wf-mb-sec" class="wf-mb-chip-map">—</span>
            <span id="wf-mb-coords" class="wf-mb-chip-map">—</span>
            <span id="wf-mb-cnt" class="wf-mb-chip-map">—</span>
        `;
        gxEl = frameEl.querySelector('#wf-mb-gx');
        gyEl = frameEl.querySelector('#wf-mb-gy');
        secEl = frameEl.querySelector('#wf-mb-sec');
        coordsEl = frameEl.querySelector('#wf-mb-coords');
        cntEl = frameEl.querySelector('#wf-mb-cnt');
        layerEl.appendChild(frameEl);

        for (let i = 0; i < TRAIL_MAX; i++) {
            const el = document.createElement('div');
            el.className = 'wf-mb-trail';
            trailEls.push(el);
            layerEl.appendChild(el);
        }

        for (let i = 0; i < ALLY_MAX; i++) {
            const el = document.createElement('div');
            el.className = 'wf-mb-ally';
            allyEls.push(el);
            layerEl.appendChild(el);
            allyPosX[i] = -9999;
            allyPosY[i] = -9999;
        }

        beaconEl = document.createElement('div');
        beaconEl.id = 'wf-mb-beacon';
        beaconEl.innerHTML = `
            <div id="wf-mb-halo"></div>
            <div id="wf-mb-rombo"></div>
            <div id="wf-mb-cruz"></div>
            <div id="wf-mb-mira"><i class="wf-tl"></i><i class="wf-tr"></i><i class="wf-bl"></i><i class="wf-br"></i></div>
        `;
        layerEl.appendChild(beaconEl);

        document.body.appendChild(layerEl);
        sincronizarVarsCSS();
        sincronizarClasesBeacon();
        sincronizarClasesFrame();
        sincronizarClasesLayer();

        // Aviso flotante
        avisoEl = document.createElement('div');
        avisoEl.id = 'wf-mb-aviso';
        avisoEl.innerHTML = '<span class="wf-dot"></span><span id="wf-mb-aviso-txt"></span>';
        document.body.appendChild(avisoEl);
        avisoTxt = avisoEl.querySelector('#wf-mb-aviso-txt');

        // Menú negro y blanco (F9)
        panelEl = document.createElement('div');
        panelEl.id = 'wf-mb-panel';
        panelEl.innerHTML = `
            <div class="wf-head" id="wf-mb-drag">
                <div class="wf-title-wrap">
                    <strong>MINIMAPA TÁCTICO</strong>
                    <span class="wf-pill"><span class="wf-pdot" id="wf-pdot"></span><span id="wf-ptxt">ESPERA</span></span>
                </div>
                <button type="button" class="wf-close" id="wf-mb-cerrar" title="Cerrar (Esc)">✕</button>
            </div>

            <div class="wf-tabs">
                <button type="button" class="wf-tab" data-tab="general">General</button>
                <button type="button" class="wf-tab" data-tab="punto">Punto</button>
                <button type="button" class="wf-tab" data-tab="capas">Capas</button>
            </div>

            <div class="wf-body">
                <!-- GENERAL -->
                <div class="wf-pane" data-pane="general">
                    <div class="wf-stats">
                        <div class="wf-sbox" title="Si esta pestaña o ventana del navegador está activa"><span>Ventana</span><b id="wf-s-foco">—</b></div>
                        <div class="wf-sbox" title="Cuadrante actual dentro del minimapa (A1–D4)"><span>Sector</span><b id="wf-s-sec">—</b></div>
                        <div class="wf-sbox" title="Total de puntos en el mapa y número que estás siguiendo"><span>Puntos</span><b id="wf-s-pts">0</b></div>
                    </div>

                    <label class="wf-master">
                        <span class="wf-master-lbl">Activar efecto <kbd class="wf-kbd">Home</kbd></span>
                        <span class="wf-sw-lg"><input type="checkbox" data-toggle="activo"><i></i></span>
                    </label>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Perfil rápido</span><span style="font-weight:400;font-size:9.5px">Ajustes listos</span></div>
                        <div class="wf-presets">
                            <button type="button" class="wf-btn" data-preset="tactico" title="Latido por enfoque, mira giratoria, cruz y ejes">Táctico</button>
                            <button type="button" class="wf-btn" data-preset="rgb" title="Color RGB continuo con halo, mira, borde y estela de aros">RGB</button>
                            <button type="button" class="wf-btn" data-preset="neon" title="Onda rápida cian fija con rombo, borde pulsante y estela larga">Neón</button>
                            <button type="button" class="wf-btn" data-preset="sigilo" title="Discreto: respiración suave y rombo en color original">Sigilo</button>
                            <button type="button" class="wf-btn" data-preset="minimo" title="Solo flash y anillo simple, sin marco ni extras">Mínimo</button>
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Parpadear en (ventana)</span><kbd class="wf-kbd">F2</kbd></div>
                        <div class="wf-seg">
                            <button type="button" data-seg="modoFoco" data-val="enfocada" title="Solo cuando esta pestaña está activa">Enfocada</button>
                            <button type="button" data-seg="modoFoco" data-val="desenfocada" title="Solo cuando estás en otra pestaña o ventana">Sin foco</button>
                            <button type="button" data-seg="modoFoco" data-val="siempre" title="Siempre activo, tenga o no foco la ventana">Siempre</button>
                        </div>
                        <p class="wf-hint" id="wf-hint-foco"></p>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Seguir punto</span><kbd class="wf-kbd">End</kbd></div>
                        <div class="wf-seg">
                            <button type="button" data-seg="modoPunto" data-val="auto" title="Enfoca automáticamente el punto que coincide con tu cámara">Auto</button>
                            <button type="button" data-seg="modoPunto" data-val="todos" title="Aplica los efectos a todos los puntos visibles en el mapa">Todos</button>
                            <button type="button" data-seg="modoPunto" data-val="indice" title="Fija un solo punto por número (#1, #2…)">Manual</button>
                        </div>
                        <p class="wf-hint" id="wf-hint-punto"></p>
                        <div class="wf-step" id="wf-obj-manual">
                            <button type="button" class="wf-btn" id="wf-obj-prev" title="Punto anterior">−</button>
                            <b id="wf-obj-val">Punto 1</b>
                            <button type="button" class="wf-btn" id="wf-obj-next" title="Siguiente punto">+</button>
                        </div>
                    </div>

                    <div class="wf-grid2">
                        <button type="button" class="wf-btn" id="wf-btn-center">Centrar</button>
                        <button type="button" class="wf-btn wf-danger" id="wf-btn-reset">Restablecer</button>
                    </div>

                    <div class="wf-kline">
                        <span><kbd class="wf-kbd">Home</kbd> Pausar</span>
                        <span><kbd class="wf-kbd">F2</kbd> Ventana</span>
                        <span><kbd class="wf-kbd">End</kbd> Punto</span>
                        <span><kbd class="wf-kbd">F9</kbd> Menú</span>
                    </div>
                </div>

                <!-- PUNTO -->
                <div class="wf-pane" data-pane="punto">
                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Ritmo</span></div>
                        <div class="wf-grid3">
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="pulso">Pulso</button>
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="latido">Latido</button>
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="flash">Flash</button>
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="respira">Respiración</button>
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="dobleFlash">Doble flash</button>
                            <button type="button" class="wf-btn" data-seg="estilo" data-val="onda">Onda</button>
                        </div>
                        <p class="wf-hint" id="wf-hint-estilo"></p>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Color</span></div>
                        <div class="wf-seg">
                            <button type="button" data-seg="tinte" data-val="original">Original</button>
                            <button type="button" data-seg="tinte" data-val="foco">Enfoque</button>
                            <button type="button" data-seg="tinte" data-val="fijo">Fijo</button>
                            <button type="button" data-seg="tinte" data-val="arcoiris">RGB</button>
                        </div>
                        <p class="wf-hint" id="wf-hint-tinte"></p>
                        <div class="wf-colrow" id="wf-row-fijo">
                            <label>Color fijo <input type="color" id="wf-c-fijo" value="${prefs.colorFijo}"></label>
                        </div>
                        <div class="wf-colrow" id="wf-row-foco">
                            <label>Enfocada <input type="color" id="wf-c-on" value="${prefs.colorFocusOn}"></label>
                            <label>Sin foco <input type="color" id="wf-c-off" value="${prefs.colorFocusOff}"></label>
                        </div>
                        <div class="wf-colrow wf-rgb-row" id="wf-row-rgb">
                            <div class="wf-srow">
                                <div class="wf-shead"><span>Velocidad RGB</span><b id="wf-v-rgb">1.2×</b></div>
                                <input type="range" id="wf-r-rgb" min="0.4" max="3.0" step="0.1">
                            </div>
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Efectos</span></div>
                        <div class="wf-tgrid">
                            ${buildToggleChip('escala', 'Cambiar tamaño', 'Agranda y encoge el punto al ritmo del parpadeo', '')}
                            ${buildToggleChip('destello', 'Destello', 'Agrega un brillo blanco rápido en el pico del parpadeo', 'Brillo blanco en el pico')}
                            ${buildToggleChip('temblor', 'Temblor', 'Vibración sutil del punto durante el pico', '')}
                            ${buildToggleChip('alertaBorde', 'Alerta borde', 'Cambia de color cuando te acercas al límite del mapa', 'Cambia color en la orilla')}
                        </div>
                        <div class="wf-colrow" id="wf-row-alerta">
                            <label>Color de alerta <input type="color" id="wf-c-alerta" value="${prefs.colorAlerta}"></label>
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-srow">
                            <div class="wf-shead"><span>Velocidad</span><b id="wf-v-vel">1.00×</b></div>
                            <input type="range" id="wf-r-vel" min="0.5" max="2.5" step="0.05">
                        </div>
                        <div class="wf-srow">
                            <div class="wf-shead"><span>Opacidad mínima</span><b id="wf-v-opmin">24%</b></div>
                            <input type="range" id="wf-r-opmin" min="0" max="85" step="1">
                            <span class="wf-sdesc">Qué tan visible queda tu punto al bajar el parpadeo (0% = desaparece).</span>
                        </div>
                    </div>
                </div>

                <!-- CAPAS -->
                <div class="wf-pane" data-pane="capas">
                    <div class="wf-sec">
                        <div class="wf-stitle"><span>En tu punto</span></div>
                        <div class="wf-tgrid">
                            ${buildToggleChip('anillo', 'Anillo', 'Onda circular expansiva alrededor de tu punto', '')}
                            ${buildToggleChip('halo', 'Halo', 'Brillo difuso pulsante detrás de tu punto', 'Resplandor suave de fondo')}
                            ${buildToggleChip('mira', 'Mira', 'Cuatro esquinas tácticas rodeando tu punto', '')}
                            ${buildToggleChip('miraGiro', 'Giro de mira', 'Rota lentamente la mira; activa Mira automáticamente', 'Rota la mira (la activa)')}
                            ${buildToggleChip('rombo', 'Rombo', 'Cuadro girado pulsante sobre tu punto', '')}
                            ${buildToggleChip('cruz', 'Cruz', 'Marcas cardinales (+) alrededor de tu punto', '')}
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>En el mapa</span></div>
                        <div class="wf-tgrid">
                            ${buildToggleChip('marco', 'Marco', 'Muestra solo las 4 esquinas del minimapa', '')}
                            ${buildToggleChip('bordeCompleto', 'Borde', 'Dibuja la línea completa alrededor del minimapa', 'Contorno completo del mapa')}
                            ${buildToggleChip('ejes', 'Ejes X / Y', 'Líneas cruzadas dentro del mapa que siguen tu posición', 'Líneas cruzadas a tu punto')}
                            ${buildToggleChip('pulsoMarco', 'Pulso marco', 'Efecto de respiración en el marco o borde del minimapa', 'Hace latir marco o borde')}
                            ${buildToggleChip('sector', 'Sector', 'Etiqueta con tu cuadrante actual (de A1 a D4)', 'Cuadrante actual (A1–D4)')}
                            ${buildToggleChip('coordenadas', 'Coordenadas', 'Muestra tu posición X · Y en porcentaje del mapa', 'Posición X · Y en %')}
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-stitle"><span>Estela y aliados</span></div>
                        <div class="wf-tgrid">
                            ${buildToggleChip('estela', 'Estela', 'Deja un rastro temporal detrás de tu punto al moverte', 'Rastro detrás de tu punto')}
                            ${buildToggleChip('companeros', 'Aliados', 'Solo afecta a compañeros: dibuja aros en los demás puntos del minimapa', 'Solo afecta a compañeros')}
                            ${buildToggleChip('pulsoParty', 'Pulso aliados', 'Solo afecta a compañeros: anima sus aros con pulso suave y activa Aliados', 'Solo compañeros; activa Aliados')}
                            ${buildToggleChip('contadorParty', 'Contador', 'Muestra cuántos puntos hay en total en el minimapa (tú y compañeros)', 'Total de puntos visibles')}
                        </div>
                        <div class="wf-sub" id="wf-estela-sub">
                            <div class="wf-sub-row">
                                <span>Forma</span>
                                <div class="wf-seg">
                                    <button type="button" data-seg="estelaEstilo" data-val="puntos">Puntos</button>
                                    <button type="button" data-seg="estelaEstilo" data-val="aros">Aros</button>
                                    <button type="button" data-seg="estelaEstilo" data-val="rombos">Rombos</button>
                                </div>
                            </div>
                            <div class="wf-sub-row">
                                <span>Largo</span>
                                <div class="wf-seg">
                                    <button type="button" data-seg="estelaLargo" data-val="3">3</button>
                                    <button type="button" data-seg="estelaLargo" data-val="5">5</button>
                                    <button type="button" data-seg="estelaLargo" data-val="8">8</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="wf-sec">
                        <div class="wf-srow">
                            <div class="wf-shead"><span>Tamaño indicador</span><b id="wf-v-tam">1.00×</b></div>
                            <input type="range" id="wf-r-tam" min="80" max="170" step="5">
                            <span class="wf-sdesc">Escala solo el indicador de tu punto (anillo, mira, halo, etc.).</span>
                        </div>
                        <div class="wf-srow">
                            <div class="wf-shead"><span>Opacidad del mapa</span><b id="wf-v-opframe">90%</b></div>
                            <input type="range" id="wf-r-opframe" min="25" max="100" step="5">
                            <span class="wf-sdesc">Solo afecta marco, borde, ejes y etiquetas; no oculta el minimapa real.</span>
                        </div>
                        <div class="wf-srow">
                            <div class="wf-shead"><span>Grosor de línea</span><b id="wf-v-grosor">1.5 px</b></div>
                            <input type="range" id="wf-r-grosor" min="1.0" max="3.0" step="0.1">
                            <span class="wf-sdesc">Aplica a anillo, mira, rombo, cruz, marco y borde.</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="wf-foot">
                <span>Hecho por <a href="${URL_CANAL}" target="_blank" rel="noopener noreferrer">${AUTOR_OFICIAL}</a></span>
                <span>© 2026</span>
            </div>
        `;
        document.body.appendChild(panelEl);

        uiRefs = {
            pillDot: panelEl.querySelector('#wf-pdot'),
            pillTxt: panelEl.querySelector('#wf-ptxt'),
            sFoco: panelEl.querySelector('#wf-s-foco'),
            sSec: panelEl.querySelector('#wf-s-sec'),
            sPts: panelEl.querySelector('#wf-s-pts'),
            hintFoco: panelEl.querySelector('#wf-hint-foco'),
            hintPunto: panelEl.querySelector('#wf-hint-punto'),
            hintEstilo: panelEl.querySelector('#wf-hint-estilo'),
            hintTinte: panelEl.querySelector('#wf-hint-tinte'),
            tabBtns: Array.from(panelEl.querySelectorAll('.wf-tab')),
            tabPanes: Array.from(panelEl.querySelectorAll('.wf-pane')),
            toggles: Array.from(panelEl.querySelectorAll('input[data-toggle]')),
            segs: Array.from(panelEl.querySelectorAll('button[data-seg]')),
            presetBtns: Array.from(panelEl.querySelectorAll('button[data-preset]')),
            objManualWrap: panelEl.querySelector('#wf-obj-manual'),
            objVal: panelEl.querySelector('#wf-obj-val'),
            rowFijo: panelEl.querySelector('#wf-row-fijo'),
            rowFoco: panelEl.querySelector('#wf-row-foco'),
            rowRgb: panelEl.querySelector('#wf-row-rgb'),
            rowAlerta: panelEl.querySelector('#wf-row-alerta'),
            estelaSub: panelEl.querySelector('#wf-estela-sub'),
            cFijo: panelEl.querySelector('#wf-c-fijo'),
            cOn: panelEl.querySelector('#wf-c-on'),
            cOff: panelEl.querySelector('#wf-c-off'),
            cAlerta: panelEl.querySelector('#wf-c-alerta'),
            rVel: panelEl.querySelector('#wf-r-vel'), vVel: panelEl.querySelector('#wf-v-vel'),
            rVelRgb: panelEl.querySelector('#wf-r-rgb'), vVelRgb: panelEl.querySelector('#wf-v-rgb'),
            rOpMin: panelEl.querySelector('#wf-r-opmin'), vOpMin: panelEl.querySelector('#wf-v-opmin'),
            rTam: panelEl.querySelector('#wf-r-tam'), vTam: panelEl.querySelector('#wf-v-tam'),
            rOpFrame: panelEl.querySelector('#wf-r-opframe'), vOpFrame: panelEl.querySelector('#wf-v-opframe'),
            rGrosor: panelEl.querySelector('#wf-r-grosor'), vGrosor: panelEl.querySelector('#wf-v-grosor')
        };

        ['mousedown', 'mouseup', 'pointerdown', 'wheel'].forEach((ev) => {
            panelEl.addEventListener(ev, (e) => e.stopPropagation());
        });

        // Arrastre por la cabecera
        const dragHead = panelEl.querySelector('#wf-mb-drag');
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
            prefs.panelY = Math.round(clampNum(e.clientY - dragOffY, 8, maxY, 58));
            panelEl.style.transform = `translate3d(${prefs.panelX}px, ${prefs.panelY}px, 0)`;
        });

        const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            guardarPrefs();
        };
        dragHead.addEventListener('pointerup', endDrag);
        dragHead.addEventListener('pointercancel', endDrag);

        // Interruptores y guardado al soltar sliders/colores
        panelEl.addEventListener('change', (e) => {
            const t = e.target;
            if (!t) return;
            if (t.dataset && t.dataset.toggle) {
                const k = t.dataset.toggle;
                prefs[k] = Boolean(t.checked);
                if (k === 'miraGiro' && prefs.miraGiro) prefs.mira = true;
                if (k === 'pulsoMarco' && prefs.pulsoMarco && !prefs.marco && !prefs.bordeCompleto) prefs.marco = true;
                if (k === 'pulsoParty' && prefs.pulsoParty) prefs.companeros = true;
                if (MINIMAP_KEYS.has(k)) prefs.presetActivo = 'custom';
                guardarPrefs();
                aplicarCambiosVisuales();
                if (k === 'activo') {
                    mostrarAviso(prefs.activo ? 'Minimapa: Activado' : 'Minimapa: Pausado', !prefs.activo);
                }
                actualizarUI();
                return;
            }
            if (t.id === 'wf-r-vel') {
                sincronizarVarsCSS();
            }
            if (t.type === 'range' || t.type === 'color') {
                guardarPrefs();
            }
        });

        // Colores y sliders en vivo
        panelEl.addEventListener('input', (e) => {
            e.stopPropagation();
            const t = e.target;
            switch (t.id) {
                case 'wf-c-fijo': prefs.colorFijo = t.value; sincronizarColoresCache(); lastCssColor = ''; break;
                case 'wf-c-on': prefs.colorFocusOn = t.value; sincronizarColoresCache(); lastCssColor = ''; break;
                case 'wf-c-off': prefs.colorFocusOff = t.value; sincronizarColoresCache(); lastCssColor = ''; break;
                case 'wf-c-alerta': prefs.colorAlerta = t.value; sincronizarColoresCache(); lastCssColor = ''; break;
                case 'wf-r-vel':
                    prefs.velocidad = parseFloat(t.value);
                    prefs.presetActivo = 'custom';
                    uiRefs.vVel.textContent = `${prefs.velocidad.toFixed(2)}×`;
                    actualizarPresetBtns();
                    break;
                case 'wf-r-rgb':
                    prefs.velocidadRgb = parseFloat(t.value);
                    uiRefs.vVelRgb.textContent = `${prefs.velocidadRgb.toFixed(1)}×`;
                    break;
                case 'wf-r-opmin':
                    prefs.opacidadMin = parseFloat(t.value) / 100;
                    prefs.presetActivo = 'custom';
                    uiRefs.vOpMin.textContent = `${Math.round(prefs.opacidadMin * 100)}%`;
                    actualizarPresetBtns();
                    break;
                case 'wf-r-tam':
                    prefs.tamanoAnillo = parseFloat(t.value) / 100;
                    lastBSize = 0;
                    uiRefs.vTam.textContent = `${prefs.tamanoAnillo.toFixed(2)}×`;
                    break;
                case 'wf-r-opframe':
                    prefs.opacidadFrame = parseFloat(t.value) / 100;
                    sincronizarVarsCSS();
                    uiRefs.vOpFrame.textContent = `${Math.round(prefs.opacidadFrame * 100)}%`;
                    break;
                case 'wf-r-grosor':
                    prefs.grosorLinea = parseFloat(t.value);
                    sincronizarVarsCSS();
                    uiRefs.vGrosor.textContent = `${prefs.grosorLinea.toFixed(1)} px`;
                    break;
                default:
                    return;
            }
        });

        // Clics (pestañas, perfiles, segmentos, acciones)
        panelEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.target.closest('#wf-mb-cerrar')) {
                cerrarPanel();
                return;
            }
            const tabBtn = e.target.closest('.wf-tab');
            if (tabBtn) {
                renderTab(tabBtn.dataset.tab);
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
                    aplicarCambiosVisuales();
                    mostrarAviso(`Perfil: ${PRESET_LABELS[pid]}`, false);
                    actualizarUI();
                }
                return;
            }
            const segBtn = e.target.closest('button[data-seg]');
            if (segBtn) {
                const k = segBtn.dataset.seg;
                const v = segBtn.dataset.val;
                if (k === 'estelaLargo') {
                    prefs.estelaLargo = parseInt(v, 10) || 5;
                    if (trailCount > prefs.estelaLargo) trailCount = prefs.estelaLargo;
                } else {
                    prefs[k] = v;
                }
                if (MINIMAP_KEYS.has(k)) prefs.presetActivo = 'custom';
                if (k === 'modoPunto') ocultarEstela();
                guardarPrefs();
                aplicarCambiosVisuales();
                actualizarUI();
                return;
            }
            if (e.target.closest('#wf-obj-prev')) {
                const maxIdx = Math.max(0, estadoUI.puntosEnFrame - 1);
                prefs.indicePunto = prefs.indicePunto > 0 ? prefs.indicePunto - 1 : maxIdx;
                guardarPrefs();
                ocultarEstela();
                actualizarUI();
            } else if (e.target.closest('#wf-obj-next')) {
                const maxIdx = Math.max(0, estadoUI.puntosEnFrame - 1);
                prefs.indicePunto = prefs.indicePunto < maxIdx ? prefs.indicePunto + 1 : 0;
                guardarPrefs();
                ocultarEstela();
                actualizarUI();
            } else if (e.target.closest('#wf-btn-center')) {
                const w = panelEl.offsetWidth || 376;
                const h = panelEl.offsetHeight || 420;
                prefs.panelX = Math.max(8, Math.round((window.innerWidth - w) * 0.5));
                prefs.panelY = Math.max(20, Math.round((window.innerHeight - h) * 0.5));
                guardarPrefs();
                posicionarPanel();
                mostrarAviso('Menú centrado', false);
            } else if (e.target.closest('#wf-btn-reset')) {
                Object.assign(prefs, crearDefaults());
                guardarPrefs();
                aplicarCambiosVisuales();
                posicionarPanel();
                actualizarUI();
                mostrarAviso('Ajustes restablecidos', false);
            }
        });

        function ciclarObjetivo() {
            const total = Math.max(1, estadoUI.puntosEnFrame);
            const opciones = [
                { modo: 'auto', idx: 0, label: 'Auto (Cámara)' },
                { modo: 'todos', idx: 0, label: 'Todos' }
            ];
            for (let i = 0; i < total; i++) {
                opciones.push({ modo: 'indice', idx: i, label: `Punto ${i + 1}` });
            }
            const cur = opciones.findIndex((o) =>
                o.modo === prefs.modoPunto && (o.modo !== 'indice' || o.idx === prefs.indicePunto)
            );
            const sig = opciones[(cur + 1) % opciones.length];
            prefs.modoPunto = sig.modo;
            prefs.indicePunto = sig.idx;
            guardarPrefs();
            ocultarEstela();
            mostrarAviso(`Objetivo: ${sig.label}`, false);
        }

        const actualizarEnfoque = () => {
            tieneEnfoque = document.hasFocus() && !document.hidden;
            sincronizarClasesFrame();
            if (!debeParpadear()) ocultarBeacon();
            if (diagAbierto) actualizarUI();
        };

        window.addEventListener('focus', () => {
            if (targetCanvas) actualizarCanvasRect(targetCanvas, true);
            actualizarEnfoque();
        });
        window.addEventListener('blur', actualizarEnfoque);
        document.addEventListener('visibilitychange', actualizarEnfoque);
        window.addEventListener('resize', () => {
            if (targetCanvas) actualizarCanvasRect(targetCanvas, true);
            if (diagAbierto) posicionarPanel();
        }, { passive: true });

        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            if (e.key === 'Escape' && diagAbierto) {
                e.preventDefault();
                e.stopPropagation();
                cerrarPanel();
                return;
            }
            if (estaEscribiendo(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;

            if (e.key === 'Home' || e.code === 'Home') {
                e.preventDefault();
                prefs.activo = !prefs.activo;
                guardarPrefs();
                aplicarCambiosVisuales();
                mostrarAviso(prefs.activo ? 'Minimapa: Activado' : 'Minimapa: Pausado', !prefs.activo);
                if (diagAbierto) actualizarUI();
                return;
            }

            if (e.key === 'F2' || e.code === 'F2') {
                e.preventDefault();
                const idx = MODOS_FOCO.findIndex((m) => m.id === prefs.modoFoco);
                const sig = MODOS_FOCO[(idx + 1) % MODOS_FOCO.length];
                prefs.modoFoco = sig.id;
                guardarPrefs();
                aplicarCambiosVisuales();
                mostrarAviso(`Parpadear en: ${sig.label}`, false);
                if (diagAbierto) actualizarUI();
                return;
            }

            if (e.key === 'End' || e.code === 'End') {
                e.preventDefault();
                ciclarObjetivo();
                if (diagAbierto) actualizarUI();
                return;
            }

            if (e.key === 'F9' || e.code === 'F9') {
                e.preventDefault();
                if (diagAbierto) cerrarPanel();
                else abrirPanel();
            }
        }, true);

        mostrarAviso('Minimapa Táctico · Hecho por Warfre! (F9)', false);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarUI, { once: true });
    } else {
        iniciarUI();
    }
})();
