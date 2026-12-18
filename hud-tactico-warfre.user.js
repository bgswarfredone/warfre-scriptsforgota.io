// ==UserScript==
// @name         HUD Táctico — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @supportURL   https://www.youtube.com/@warfrecraft
// @version      5.0
// @description  HUD táctico horizontal y vertical para Gota.io con alertas progresivas de ping, FPS y capacidad de células, efectos visuales de virus/split/fusión, estadísticas de sesión y menú F6 acelerado por GPU sin impacto en FPS.
// @author       Warfre!
// @copyright    2026, Warfre! (México) - Todos los derechos reservados
// @match        *://*.gota.io/*
// @icon         https://gota.io/favicon.ico
// @license      All Rights Reserved
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/hud-tactico-warfre.user.js
// @updateURL    https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/hud-tactico-warfre.user.js
// ==/UserScript==

/**
 * ============================================================================
 *  ALERTAS HUD — WARFRE! (Edición Oficial)
 *  Derechos de Autor (c) 2026 Warfre! — Todos los derechos reservados.
 *  Autor: Warfre! | País: México
 *  Canal Oficial de YouTube: https://www.youtube.com/@warfrecraft
 * ----------------------------------------------------------------------------
 *  AVISO LEGAL Y SEGURIDAD:
 *  - Script 100% local y seguro (@grant none): no recopila datos, no realiza
 *    conexiones externas ni modifica paquetes de red del juego.
 *  - Queda estrictamente prohibida su redistribución, venta o publicación
 *    eliminando o alterando los créditos del autor original (Warfre!).
 * ============================================================================
 */

(function () {
    'use strict';

    // Evita ejecuciones duplicadas en la misma pestaña
    if (window.__WF_ALERTAS_HUD_ACTIVO__) return;
    window.__WF_ALERTAS_HUD_ACTIVO__ = true;

    const AUTOR_OFICIAL = 'Warfre!';
    const URL_CANAL = 'https://www.youtube.com/@warfrecraft';
    const CLAVE_GUARDADO = 'warfre_alertas_hud_v32';
    const REGEX_HEX = /^#[0-9a-fA-F]{6}$/;

    const POR_DEFECTO = Object.freeze({
        // Pestaña 1: Efectos (personalizables en F6)
        efectoVirus: 'golpe',         // 'golpe', 'onda', 'glitch', 'destello'
        efectoDivision: 'pulso',      // 'pulso', 'barrido', 'rebote', 'ninguno'
        efectoMaximo: 'latido',       // 'latido', 'respiracion', 'parpadeo'
        efectoFusion: 'destello',     // 'destello', 'onda', 'barrido'
        intensidad: 1.0,
        // Pestaña 2: Alertas
        alertaCeldas: true,
        barraProgreso: true,
        porcentajeAmarillo: 25,
        porcentajeRojo: 50,
        colorAmarillo: '#facc15',
        colorRojo: '#ff2442',
        alertaVirus: true,
        colorVirus: '#39ff14',
        alertaFusion: true,
        colorFusion: '#00f59b',
        alertaPing: true,
        umbralPing: 150,
        colorPing: '#fb923c',
        alertaFps: true,
        umbralFps: 45,
        colorFps: '#38bdf8',
        // Pestaña 3: Estilo y Datos
        temaBarra: 'original',        // 'original', 'cristal', 'minimalista', 'neon'
        colorTema: '#00f5d4',
        mostrarMasaPieza: true,
        mostrarMaxMasa: true,
        mostrarTiempo: true
    });

    function sanitizarColor(valor, respaldo) {
        return (typeof valor === 'string' && REGEX_HEX.test(valor)) ? valor : respaldo;
    }

    function cargarConfig() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
            const raw = (datos && typeof datos === 'object') ? datos : {};
            const cfg = { ...POR_DEFECTO };

            cfg.efectoVirus = ['golpe', 'onda', 'glitch', 'destello'].includes(raw.efectoVirus) ? raw.efectoVirus : POR_DEFECTO.efectoVirus;
            cfg.efectoDivision = ['pulso', 'barrido', 'rebote', 'ninguno'].includes(raw.efectoDivision) ? raw.efectoDivision : POR_DEFECTO.efectoDivision;
            cfg.efectoMaximo = ['latido', 'respiracion', 'parpadeo'].includes(raw.efectoMaximo) ? raw.efectoMaximo : POR_DEFECTO.efectoMaximo;
            cfg.efectoFusion = ['destello', 'onda', 'barrido'].includes(raw.efectoFusion) ? raw.efectoFusion : POR_DEFECTO.efectoFusion;
            cfg.intensidad = Math.max(0.5, Math.min(1.8, Number(raw.intensidad) || POR_DEFECTO.intensidad));

            cfg.alertaCeldas = typeof raw.alertaCeldas === 'boolean' ? raw.alertaCeldas : POR_DEFECTO.alertaCeldas;
            cfg.barraProgreso = typeof raw.barraProgreso === 'boolean' ? raw.barraProgreso : POR_DEFECTO.barraProgreso;
            cfg.porcentajeAmarillo = Math.max(5, Math.min(95, Number(raw.porcentajeAmarillo) || POR_DEFECTO.porcentajeAmarillo));
            cfg.porcentajeRojo = Math.max(cfg.porcentajeAmarillo + 1, Math.min(100, Number(raw.porcentajeRojo) || POR_DEFECTO.porcentajeRojo));
            cfg.colorAmarillo = sanitizarColor(raw.colorAmarillo, POR_DEFECTO.colorAmarillo);
            cfg.colorRojo = sanitizarColor(raw.colorRojo, POR_DEFECTO.colorRojo);

            cfg.alertaVirus = typeof raw.alertaVirus === 'boolean' ? raw.alertaVirus : POR_DEFECTO.alertaVirus;
            cfg.colorVirus = sanitizarColor(raw.colorVirus, POR_DEFECTO.colorVirus);
            cfg.alertaFusion = typeof raw.alertaFusion === 'boolean' ? raw.alertaFusion : POR_DEFECTO.alertaFusion;
            cfg.colorFusion = sanitizarColor(raw.colorFusion, POR_DEFECTO.colorFusion);

            cfg.alertaPing = typeof raw.alertaPing === 'boolean' ? raw.alertaPing : POR_DEFECTO.alertaPing;
            cfg.umbralPing = Math.max(40, Math.min(999, Number(raw.umbralPing) || POR_DEFECTO.umbralPing));
            cfg.colorPing = sanitizarColor(raw.colorPing, POR_DEFECTO.colorPing);

            cfg.alertaFps = typeof raw.alertaFps === 'boolean' ? raw.alertaFps : POR_DEFECTO.alertaFps;
            cfg.umbralFps = Math.max(10, Math.min(240, Number(raw.umbralFps) || POR_DEFECTO.umbralFps));
            cfg.colorFps = sanitizarColor(raw.colorFps, POR_DEFECTO.colorFps);

            cfg.temaBarra = ['original', 'cristal', 'minimalista', 'neon'].includes(raw.temaBarra) ? raw.temaBarra : POR_DEFECTO.temaBarra;
            cfg.colorTema = sanitizarColor(raw.colorTema, POR_DEFECTO.colorTema);
            cfg.mostrarMasaPieza = typeof raw.mostrarMasaPieza === 'boolean' ? raw.mostrarMasaPieza : POR_DEFECTO.mostrarMasaPieza;
            cfg.mostrarMaxMasa = typeof raw.mostrarMaxMasa === 'boolean' ? raw.mostrarMaxMasa : POR_DEFECTO.mostrarMaxMasa;
            cfg.mostrarTiempo = typeof raw.mostrarTiempo === 'boolean' ? raw.mostrarTiempo : POR_DEFECTO.mostrarTiempo;

            return cfg;
        } catch {
            return { ...POR_DEFECTO };
        }
    }

    function guardarConfig(cfg) {
        try {
            localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(cfg));
        } catch {}
    }

    let config = cargarConfig();
    let activo = true;
    let modoPrueba = '';
    let previewEnCuadro = false;

    function aplicarVariables(cfg) {
        const raiz = document.documentElement;
        raiz.dataset.wfHudActivo = activo ? '1' : '0';
        raiz.dataset.wfHudProgresoActivo = cfg.barraProgreso ? '1' : '0';
        raiz.dataset.wfHudTema = cfg.temaBarra;
        raiz.dataset.wfHudEfVirus = cfg.efectoVirus;
        raiz.dataset.wfHudEfDivision = cfg.efectoDivision;
        raiz.dataset.wfHudEfMaximo = cfg.efectoMaximo;
        raiz.dataset.wfHudEfFusion = cfg.efectoFusion;

        raiz.style.setProperty('--wf-hud-amarillo', cfg.colorAmarillo);
        raiz.style.setProperty('--wf-hud-rojo', cfg.colorRojo);
        raiz.style.setProperty('--wf-hud-virus', cfg.colorVirus);
        raiz.style.setProperty('--wf-hud-fusion', cfg.colorFusion);
        raiz.style.setProperty('--wf-hud-ping', cfg.colorPing);
        raiz.style.setProperty('--wf-hud-fps', cfg.colorFps);
        raiz.style.setProperty('--wf-hud-tema-color', cfg.colorTema);

        raiz.style.setProperty('--wf-hud-escala-1', (1 + 0.05 * cfg.intensidad).toFixed(3));
        raiz.style.setProperty('--wf-hud-escala-2', (1 + 0.03 * cfg.intensidad).toFixed(3));
        raiz.style.setProperty('--wf-hud-temblor', `${(2 * cfg.intensidad).toFixed(1)}px`);
        raiz.style.setProperty('--wf-hud-golpe', `${(6 * cfg.intensidad).toFixed(1)}px`);
        raiz.style.setProperty('--wf-hud-duracion-latido', `${(0.95 - (cfg.intensidad - 1) * 0.25).toFixed(2)}s`);
    }

    aplicarVariables(config);

    const ESTILOS_CSS = `
        /* === 1. EFECTOS AL COMER VIRUS (GPU) === */
        @keyframes wfVirusGolpe {
            0%   { transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
            14%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * -1), -2px, 0) scale3d(1.06, 0.92, 1); }
            28%  { transform: translate3d(var(--wf-hud-golpe, 6px), 2px, 0) scale3d(0.97, 1.05, 1); }
            45%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * -0.6), -1.5px, 0) scale3d(1.03, 0.98, 1); }
            65%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * 0.35), 1px, 0) scale3d(0.99, 1.01, 1); }
            100% { transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
        }

        @keyframes wfVirusOnda {
            0%   { transform: scale3d(1, 1, 1); }
            24%  { transform: scale3d(calc(1 + 0.08 * var(--wf-hud-escala-1, 1.05) - 0.08), calc(1 + 0.14 * var(--wf-hud-escala-1, 1.05) - 0.14), 1); }
            58%  { transform: scale3d(0.98, 0.97, 1); }
            100% { transform: scale3d(1, 1, 1); }
        }

        @keyframes wfVirusGlitch {
            0%   { transform: translate3d(0, 0, 0) skewX(0deg); }
            18%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * -1.2), 1px, 0) skewX(12deg); }
            36%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * 1.1), -1px, 0) skewX(-10deg); }
            56%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * -0.65), 0, 0) skewX(6deg); }
            78%  { transform: translate3d(calc(var(--wf-hud-golpe, 6px) * 0.35), 0, 0) skewX(-3deg); }
            100% { transform: translate3d(0, 0, 0) skewX(0deg); }
        }

        /* === 2. EFECTOS AL DIVIDIR PIEZAS / SPLIT (GPU) === */
        @keyframes wfDivPulso {
            0%   { transform: scale3d(1, 1, 1); }
            35%  { transform: scale3d(var(--wf-hud-escala-2, 1.03), calc(var(--wf-hud-escala-2, 1.03) * 1.03), 1); }
            100% { transform: scale3d(1, 1, 1); }
        }

        @keyframes wfDivRebote {
            0%   { transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
            30%  { transform: translate3d(0, -3px, 0) scale3d(1.03, 0.96, 1); }
            65%  { transform: translate3d(0, 1px, 0) scale3d(0.99, 1.02, 1); }
            100% { transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
        }

        /* === 3. CAPAS GPU PARA DESTELLO Y BARRIDO (::after) === */
        @keyframes wfDestelloCapa {
            0%   { opacity: 0; transform: scale3d(0.97, 0.94, 1); }
            20%  { opacity: 1; transform: scale3d(1, 1, 1); }
            100% { opacity: 0; transform: scale3d(1, 1, 1); }
        }

        @keyframes wfBarridoLuz {
            0%   { transform: translate3d(-120%, 0, 0) skewX(-22deg); opacity: 0; }
            20%  { opacity: 1; }
            80%  { opacity: 1; }
            100% { transform: translate3d(420%, 0, 0) skewX(-22deg); opacity: 0; }
        }

        /* === 4. EFECTOS AL 100% DE PIEZAS (GPU) === */
        @keyframes wfHudLatidoMaximo {
            0%   { transform: scale3d(1, 1, 1); }
            14%  { transform: scale3d(var(--wf-hud-escala-1, 1.05), calc(var(--wf-hud-escala-1, 1.05) * 1.04), 1); }
            28%  { transform: scale3d(1, 1, 1); }
            42%  { transform: scale3d(var(--wf-hud-escala-2, 1.03), calc(var(--wf-hud-escala-2, 1.03) * 1.02), 1); }
            70%  { transform: scale3d(1, 1, 1); }
            100% { transform: scale3d(1, 1, 1); }
        }

        @keyframes wfHudRespiracionMax {
            0%, 100% { opacity: 0.35; }
            50%      { opacity: 1; }
        }

        @keyframes wfHudParpadeoMax {
            0%, 49%  { border-color: #ffffff; }
            50%, 100%{ border-color: var(--wf-hud-rojo); }
        }

        /* === 5. EFECTO DE FUSIÓN COMPLETA (1/MAX) === */
        @keyframes wfHudOndaFusion {
            0%   { transform: scale3d(1, 1, 1); }
            30%  { transform: scale3d(0.95, 0.92, 1); }
            65%  { transform: scale3d(1.02, 1.02, 1); }
            100% { transform: scale3d(1, 1, 1); }
        }

        /* === 6. TEMBLOR FPS BAJOS === */
        @keyframes wfHudTemblor {
            0%, 100% { transform: translate3d(0, 0, 0); }
            20%      { transform: translate3d(calc(var(--wf-hud-temblor, 2px) * -1), 0.6px, 0); }
            40%      { transform: translate3d(var(--wf-hud-temblor, 2px), -0.6px, 0); }
            60%      { transform: translate3d(calc(var(--wf-hud-temblor, 2px) * -0.75), -0.5px, 0); }
            80%      { transform: translate3d(calc(var(--wf-hud-temblor, 2px) * 0.75), 0.5px, 0); }
        }

        /* === ESTILO BASE Y TEMAS DE LA BARRA (HORIZONTAL Y EN CUADRO) === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo,
        #wf-hud-panel .wf-hud-preview {
            position: relative !important;
            overflow: hidden !important;
            isolation: isolate !important;
            transform-origin: center center !important;
            transition: border-color 0.16s ease, background-color 0.16s ease !important;
        }

        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-virus,
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-division,
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-fusion,
        #wf-hud-panel .wf-hud-preview.wf-ef-virus,
        #wf-hud-panel .wf-hud-preview.wf-ef-division,
        #wf-hud-panel .wf-hud-preview.wf-ef-fusion {
            transition: none !important;
        }

        html[data-wf-hud-activo="1"][data-wf-hud-tema="cristal"] .wf-hud-objetivo,
        html[data-wf-hud-tema="cristal"] #wf-hud-panel .wf-hud-preview {
            background: rgba(16, 18, 26, 0.48) !important;
            backdrop-filter: blur(8px) saturate(135%) !important;
            -webkit-backdrop-filter: blur(8px) saturate(135%) !important;
            border: 1px solid rgba(255, 255, 255, 0.24) !important;
        }

        html[data-wf-hud-activo="1"][data-wf-hud-tema="minimalista"] .wf-hud-objetivo,
        html[data-wf-hud-tema="minimalista"] #wf-hud-panel .wf-hud-preview {
            background: transparent !important;
            border-color: transparent !important;
            box-shadow: none !important;
            text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.85) !important;
        }

        html[data-wf-hud-activo="1"][data-wf-hud-tema="neon"] .wf-hud-objetivo,
        html[data-wf-hud-tema="neon"] #wf-hud-panel .wf-hud-preview {
            background: rgba(10, 12, 18, 0.85) !important;
            border: 1px solid var(--wf-hud-tema-color) !important;
            box-shadow: 0 0 11px color-mix(in srgb, var(--wf-hud-tema-color) 55%, transparent),
                        inset 0 0 8px color-mix(in srgb, var(--wf-hud-tema-color) 25%, transparent) !important;
        }

        /* Barra de llenado progresivo de fondo (::before detrás del texto) */
        html[data-wf-hud-activo="1"][data-wf-hud-progreso-activo="1"] .wf-hud-objetivo.wf-con-progreso::before,
        html[data-wf-hud-progreso-activo="1"] #wf-hud-panel .wf-hud-preview.wf-con-progreso::before {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            bottom: 0 !important;
            width: var(--wf-hud-progreso, 0%) !important;
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-hud-color-actual, transparent) 38%, transparent) 0%, color-mix(in srgb, var(--wf-hud-color-actual, transparent) 20%, transparent) 100%) !important;
            transition: width 0.14s linear, height 0.14s linear, background 0.18s ease !important;
            pointer-events: none !important;
            z-index: -1 !important;
        }

        /* Llenado vertical de abajo hacia arriba cuando el HUD está en cuadro */
        html[data-wf-hud-activo="1"][data-wf-hud-progreso-activo="1"] .wf-hud-objetivo.wf-hud-vertical.wf-con-progreso::before,
        html[data-wf-hud-progreso-activo="1"] #wf-hud-panel .wf-hud-preview.wf-hud-vertical.wf-con-progreso::before {
            top: auto !important;
            right: 0 !important;
            width: 100% !important;
            height: var(--wf-hud-progreso, 0%) !important;
            background: linear-gradient(0deg, color-mix(in srgb, var(--wf-hud-color-actual, transparent) 38%, transparent) 0%, color-mix(in srgb, var(--wf-hud-color-actual, transparent) 20%, transparent) 100%) !important;
        }

        /* Destello luminoso GPU (::after detrás del texto) */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-destello-activo::after,
        #wf-hud-panel .wf-hud-preview.wf-destello-activo::after {
            content: "" !important;
            position: absolute !important;
            inset: 0 !important;
            border-radius: inherit !important;
            background: radial-gradient(circle at center, color-mix(in srgb, var(--wf-hud-destello-color, #00f5d4) 55%, transparent) 0%, color-mix(in srgb, var(--wf-hud-destello-color, #00f5d4) 24%, transparent) 100%) !important;
            box-shadow: inset 0 0 18px var(--wf-hud-destello-color, #00f5d4) !important;
            pointer-events: none !important;
            z-index: -1 !important;
            will-change: opacity, transform;
            animation: wfDestelloCapa 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }

        /* Haz de barrido de luz GPU (::after detrás del texto) */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-barrido-activo::after,
        #wf-hud-panel .wf-hud-preview.wf-barrido-activo::after {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            bottom: 0 !important;
            left: 0 !important;
            width: 30% !important;
            background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--wf-hud-barrido-color, #00f5d4) 65%, transparent), transparent) !important;
            pointer-events: none !important;
            z-index: -1 !important;
            will-change: transform, opacity;
            animation: wfBarridoLuz 0.56s ease-out forwards !important;
        }

        /* === APLICACIÓN DE EFECTOS DE VIRUS === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-virus,
        #wf-hud-panel .wf-hud-preview.wf-ef-virus {
            border-color: var(--wf-hud-virus) !important;
            box-shadow: 0 0 18px color-mix(in srgb, var(--wf-hud-virus) 75%, transparent) !important;
            will-change: transform;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-virus="golpe"] .wf-hud-objetivo.wf-ef-virus,
        html[data-wf-hud-ef-virus="golpe"] #wf-hud-panel .wf-hud-preview.wf-ef-virus {
            animation: wfVirusGolpe 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-virus="onda"] .wf-hud-objetivo.wf-ef-virus,
        html[data-wf-hud-ef-virus="onda"] #wf-hud-panel .wf-hud-preview.wf-ef-virus {
            animation: wfVirusOnda 0.60s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-virus="glitch"] .wf-hud-objetivo.wf-ef-virus,
        html[data-wf-hud-ef-virus="glitch"] #wf-hud-panel .wf-hud-preview.wf-ef-virus {
            animation: wfVirusGlitch 0.55s ease-out forwards !important;
        }

        /* === APLICACIÓN DE EFECTOS DE DIVISIÓN (SPLIT) === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo),
        #wf-hud-panel .wf-hud-preview.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo) {
            box-shadow: 0 0 14px color-mix(in srgb, var(--wf-hud-tema-color) 65%, transparent) !important;
            will-change: transform;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-division="pulso"] .wf-hud-objetivo.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo),
        html[data-wf-hud-ef-division="pulso"] #wf-hud-panel .wf-hud-preview.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo) {
            animation: wfDivPulso 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-division="rebote"] .wf-hud-objetivo.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo),
        html[data-wf-hud-ef-division="rebote"] #wf-hud-panel .wf-hud-preview.wf-ef-division:not(.wf-ef-virus):not(.wf-celdas-maximo) {
            animation: wfDivRebote 0.40s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }

        /* === APLICACIÓN DE EFECTOS DE FUSIÓN === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-ef-fusion:not(.wf-ef-virus),
        #wf-hud-panel .wf-hud-preview.wf-ef-fusion:not(.wf-ef-virus) {
            border-color: var(--wf-hud-fusion) !important;
            box-shadow: 0 0 16px color-mix(in srgb, var(--wf-hud-fusion) 70%, transparent) !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-fusion="onda"] .wf-hud-objetivo.wf-ef-fusion:not(.wf-ef-virus),
        html[data-wf-hud-ef-fusion="onda"] #wf-hud-panel .wf-hud-preview.wf-ef-fusion:not(.wf-ef-virus) {
            will-change: transform;
            animation: wfHudOndaFusion 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
        }

        /* === ESTADOS FIJOS POR NIVEL DE PIEZAS === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-celdas-amarillo,
        #wf-hud-panel .wf-hud-preview.wf-celdas-amarillo {
            border: 1px solid var(--wf-hud-amarillo) !important;
            box-shadow: 0 0 10px color-mix(in srgb, var(--wf-hud-amarillo) 50%, transparent) !important;
        }

        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-celdas-rojo,
        #wf-hud-panel .wf-hud-preview.wf-celdas-rojo {
            border: 1px solid var(--wf-hud-rojo) !important;
            box-shadow: 0 0 13px color-mix(in srgb, var(--wf-hud-rojo) 65%, transparent) !important;
        }

        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-celdas-maximo:not(.wf-ef-virus),
        #wf-hud-panel .wf-hud-preview.wf-celdas-maximo:not(.wf-ef-virus) {
            border: 1.5px solid color-mix(in srgb, var(--wf-hud-rojo) 85%, #ffffff) !important;
            background-color: color-mix(in srgb, var(--wf-hud-rojo) 28%, rgba(16, 8, 12, 0.88)) !important;
            box-shadow: 0 0 18px var(--wf-hud-rojo),
                        inset 0 0 14px color-mix(in srgb, var(--wf-hud-rojo) 50%, transparent) !important;
            will-change: transform;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-maximo="latido"] .wf-hud-objetivo.wf-celdas-maximo:not(.wf-ef-virus),
        html[data-wf-hud-ef-maximo="latido"] #wf-hud-panel .wf-hud-preview.wf-celdas-maximo:not(.wf-ef-virus) {
            animation: wfHudLatidoMaximo var(--wf-hud-duracion-latido, 0.95s) ease-in-out infinite !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-maximo="respiracion"] .wf-hud-objetivo.wf-celdas-maximo:not(.wf-ef-virus)::after,
        html[data-wf-hud-ef-maximo="respiracion"] #wf-hud-panel .wf-hud-preview.wf-celdas-maximo:not(.wf-ef-virus)::after {
            content: "" !important;
            position: absolute !important;
            inset: 0 !important;
            border-radius: inherit !important;
            box-shadow: inset 0 0 20px var(--wf-hud-rojo) !important;
            pointer-events: none !important;
            z-index: -1 !important;
            will-change: opacity;
            animation: wfHudRespiracionMax 1.1s ease-in-out infinite !important;
        }
        html[data-wf-hud-activo="1"][data-wf-hud-ef-maximo="parpadeo"] .wf-hud-objetivo.wf-celdas-maximo:not(.wf-ef-virus),
        html[data-wf-hud-ef-maximo="parpadeo"] #wf-hud-panel .wf-hud-preview.wf-celdas-maximo:not(.wf-ef-virus) {
            animation: wfHudParpadeoMax 0.65s linear infinite !important;
        }

        /* === ALERTAS DE FPS Y PING === */
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-alerta-fps:not(.wf-ef-virus):not(.wf-celdas-maximo),
        #wf-hud-panel .wf-hud-preview.wf-alerta-fps:not(.wf-ef-virus):not(.wf-celdas-maximo) {
            will-change: transform;
            animation: wfHudTemblor 0.42s linear infinite !important;
        }
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-alerta-fps:not(.wf-celdas-amarillo):not(.wf-celdas-rojo):not(.wf-celdas-maximo):not(.wf-ef-virus),
        #wf-hud-panel .wf-hud-preview.wf-alerta-fps:not(.wf-celdas-amarillo):not(.wf-celdas-rojo):not(.wf-celdas-maximo):not(.wf-ef-virus) {
            border: 1px solid var(--wf-hud-fps) !important;
            box-shadow: 0 0 12px color-mix(in srgb, var(--wf-hud-fps) 58%, transparent) !important;
        }

        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-alerta-ping:not(.wf-celdas-amarillo):not(.wf-celdas-rojo):not(.wf-celdas-maximo):not(.wf-ef-virus),
        #wf-hud-panel .wf-hud-preview.wf-alerta-ping:not(.wf-celdas-amarillo):not(.wf-celdas-rojo):not(.wf-celdas-maximo):not(.wf-ef-virus) {
            border: 1px solid var(--wf-hud-ping) !important;
            box-shadow: 0 0 12px color-mix(in srgb, var(--wf-hud-ping) 58%, transparent) !important;
        }

        /* Resaltado independiente por estadística individual */
        html[data-wf-hud-activo="1"] .wf-stat-ping-alerta,
        #wf-hud-panel .wf-stat-ping-alerta {
            color: var(--wf-hud-ping) !important;
            text-shadow: 0 0 8px var(--wf-hud-ping) !important;
            font-weight: 800 !important;
        }
        html[data-wf-hud-activo="1"] .wf-stat-fps-alerta,
        #wf-hud-panel .wf-stat-fps-alerta {
            color: var(--wf-hud-fps) !important;
            text-shadow: 0 0 8px var(--wf-hud-fps) !important;
            font-weight: 800 !important;
        }
        html[data-wf-hud-activo="1"] .wf-stat-celdas-amarillo,
        #wf-hud-panel .wf-stat-celdas-amarillo {
            color: var(--wf-hud-amarillo) !important;
            text-shadow: 0 0 8px var(--wf-hud-amarillo) !important;
            font-weight: 800 !important;
        }
        html[data-wf-hud-activo="1"] .wf-stat-celdas-rojo,
        #wf-hud-panel .wf-stat-celdas-rojo {
            color: color-mix(in srgb, var(--wf-hud-rojo) 30%, #ffffff) !important;
            text-shadow: 0 0 8px var(--wf-hud-rojo), 0 0 14px var(--wf-hud-rojo) !important;
            font-weight: 800 !important;
        }

        /* Bloque compacto de datos extra (adaptable a barra horizontal y en cuadro) */
        html[data-wf-hud-activo="0"] #wf-hud-extras {
            display: none !important;
        }
        #wf-hud-extras {
            display: inline-flex;
            align-items: center;
            gap: 9px;
            margin-left: 9px;
            padding-left: 9px;
            border-left: 1px solid rgba(255, 255, 255, 0.22);
            font-weight: 700;
            position: relative;
            z-index: 1;
        }
        html[data-wf-hud-activo="1"] .wf-hud-objetivo.wf-hud-vertical #wf-hud-extras {
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            width: 100% !important;
            gap: 2px !important;
            margin-left: 0 !important;
            margin-top: 5px !important;
            padding-left: 0 !important;
            padding-top: 5px !important;
            border-left: none !important;
            border-top: 1px solid rgba(255, 255, 255, 0.22) !important;
        }
        #wf-hud-extras:empty {
            display: none !important;
        }
        .wf-extra-item {
            color: #e2e8f0;
            white-space: nowrap;
        }
        .wf-extra-item span {
            color: var(--wf-hud-tema-color, #00f5d4);
        }

        /* Notificación discreta de estado (F7) */
        #wf-hud-estado {
            position: fixed;
            bottom: 48px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            gap: 7px;
            padding: 5px 13px;
            background: rgba(16, 16, 22, 0.88);
            border: 1px solid rgba(255, 255, 255, 0.20);
            border-radius: 20px;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
            color: #f8fafc;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 12px;
            font-weight: 600;
            pointer-events: none;
            user-select: none;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.18s ease, visibility 0.18s ease;
            z-index: 999997;
        }
        #wf-hud-estado.wf-visible {
            opacity: 1;
            visibility: visible;
        }
        #wf-hud-estado .wf-punto {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #00f59b;
            box-shadow: 0 0 6px #00f59b;
        }
        #wf-hud-estado.wf-apagado .wf-punto {
            background: #ff5c77;
            box-shadow: 0 0 6px #ff5c77;
        }

        /* Botón de acceso en el menú principal */
        html[data-wf-hud-activo="0"] #wf-hud-btn-abrir {
            display: none !important;
        }
        #wf-hud-btn-abrir {
            display: block;
            width: calc(100% - 16px);
            margin: 6px auto 2px auto;
            padding: 6px 10px;
            background: rgba(255, 255, 255, 0.08);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.24);
            border-radius: 8px;
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        #wf-hud-btn-abrir:hover {
            background: rgba(255, 255, 255, 0.16);
            border-color: rgba(255, 255, 255, 0.5);
        }

        /* === MENÚ F6: CONSOLA PANORÁMICA DE 2 COLUMNAS === */
        #wf-hud-panel {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 590px;
            max-width: 95vw;
            background: rgba(13, 15, 22, 0.94);
            backdrop-filter: blur(14px) saturate(140%);
            -webkit-backdrop-filter: blur(14px) saturate(140%);
            border: 1px solid rgba(255, 255, 255, 0.18);
            border-radius: 16px;
            box-shadow: 0 22px 55px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.12);
            color: #f8fafc;
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            font-size: 12.5px;
            z-index: 999999;
            display: none;
            overflow: hidden;
            user-select: none;
        }

        /* Cabecera superior */
        #wf-hud-panel .wf-cabecera {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 16px;
            background: linear-gradient(90deg, rgba(0, 245, 212, 0.10) 0%, rgba(255, 255, 255, 0.02) 100%);
            border-bottom: 1px solid rgba(255, 255, 255, 0.10);
        }
        #wf-hud-panel .wf-marca {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        #wf-hud-panel .wf-titulo {
            font-weight: 800;
            font-size: 14px;
            letter-spacing: 0.3px;
            color: #ffffff;
        }
        #wf-hud-panel .wf-insignia {
            padding: 2px 7px;
            border-radius: 99px;
            background: rgba(0, 245, 212, 0.16);
            border: 1px solid rgba(0, 245, 212, 0.42);
            color: #00f5d4;
            font-size: 10.5px;
            font-weight: 700;
        }
        #wf-hud-panel .wf-atajos-top {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        #wf-hud-panel .wf-kbd {
            padding: 2px 6px;
            border-radius: 5px;
            background: rgba(255, 255, 255, 0.07);
            border: 1px solid rgba(255, 255, 255, 0.16);
            color: #cbd5e1;
            font-size: 10.5px;
            font-weight: 600;
        }
        #wf-hud-panel .wf-cerrar {
            width: 26px;
            height: 26px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 7px;
            color: #cbd5e1;
            font-size: 13px;
            cursor: pointer;
            transition: background 0.15s ease, color 0.15s ease;
        }
        #wf-hud-panel .wf-cerrar:hover {
            background: rgba(255, 68, 92, 0.25);
            border-color: rgba(255, 68, 92, 0.5);
            color: #ffffff;
        }

        /* Franja superior fija: Vista previa (horizontal y cuadro) + disparadores */
        #wf-hud-panel .wf-monitor-zona {
            padding: 10px 16px 11px 16px;
            background: rgba(8, 10, 15, 0.65);
            border-bottom: 1px solid rgba(255, 255, 255, 0.09);
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        #wf-hud-panel .wf-hud-preview {
            margin: 0 auto 8px auto;
            padding: 7px 14px;
            border-radius: 99px;
            border: 1px solid rgba(255, 255, 255, 0.20);
            background: rgba(14, 15, 21, 0.90);
            text-align: center;
            font-size: 11px;
            font-weight: 700;
            color: #f8fafc;
            white-space: nowrap;
            max-width: 100%;
        }
        #wf-hud-panel .wf-hud-preview.wf-hud-vertical {
            border-radius: 12px;
            padding: 8px 14px;
            text-align: left;
            line-height: 1.38;
            min-width: 135px;
        }
        #wf-hud-panel .wf-preview-sep {
            opacity: 0.35;
            margin: 0 6px;
        }
        #wf-hud-panel .wf-preview-extras-box {
            margin-top: 4px;
            padding-top: 4px;
            border-top: 1px solid rgba(255, 255, 255, 0.20);
        }
        #wf-hud-panel .wf-pruebas {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 4px;
        }
        #wf-hud-panel .wf-btn-mini {
            padding: 3.5px 8px;
            border-radius: 99px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.05);
            color: #cbd5e1;
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }
        #wf-hud-panel .wf-btn-mini:hover,
        #wf-hud-panel .wf-btn-mini.wf-activo {
            background: rgba(0, 245, 212, 0.20);
            border-color: rgba(0, 245, 212, 0.52);
            color: #ffffff;
        }
        #wf-hud-panel .wf-btn-forma {
            border-color: rgba(56, 189, 248, 0.35);
            color: #7dd3fc;
        }

        /* Cuerpo dividido: Barra lateral izquierda + Contenido derecho */
        #wf-hud-panel .wf-cuerpo {
            display: flex;
            min-height: 235px;
        }
        #wf-hud-panel .wf-sidebar {
            width: 158px;
            flex-shrink: 0;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 12px 10px;
            background: rgba(255, 255, 255, 0.025);
            border-right: 1px solid rgba(255, 255, 255, 0.09);
        }
        #wf-hud-panel .wf-tabs {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        #wf-hud-panel .wf-tab {
            display: flex;
            align-items: center;
            gap: 8px;
            width: 100%;
            padding: 8px 10px;
            border: 1px solid transparent;
            border-radius: 9px;
            background: transparent;
            color: #94a3b8;
            font-size: 12px;
            font-weight: 700;
            text-align: left;
            cursor: pointer;
            transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        }
        #wf-hud-panel .wf-tab:hover {
            background: rgba(255, 255, 255, 0.06);
            color: #f8fafc;
        }
        #wf-hud-panel .wf-tab.wf-tab-activa {
            background: rgba(0, 245, 212, 0.16);
            border-color: rgba(0, 245, 212, 0.42);
            color: #ffffff;
        }
        #wf-hud-panel .wf-tab-icono {
            font-size: 13px;
            color: #00f5d4;
            width: 16px;
            text-align: center;
        }

        /* Bloque lateral de acciones y autoría */
        #wf-hud-panel .wf-sidebar-pie {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding-top: 10px;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        #wf-hud-panel .wf-botones {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }
        #wf-hud-panel .wf-btn {
            width: 100%;
            padding: 6.5px 8px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.18);
            background: rgba(255, 255, 255, 0.06);
            color: #e2e8f0;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        #wf-hud-panel .wf-btn:hover {
            background: rgba(255, 255, 255, 0.15);
            color: #ffffff;
        }
        #wf-hud-panel .wf-btn-principal {
            background: rgba(0, 245, 212, 0.22);
            border-color: rgba(0, 245, 212, 0.55);
            color: #ffffff;
        }
        #wf-hud-panel .wf-btn-principal:hover {
            background: rgba(0, 245, 212, 0.34);
        }
        #wf-hud-panel .wf-autor-caja {
            text-align: center;
            font-size: 10.5px;
            line-height: 1.35;
            color: rgba(255, 255, 255, 0.52);
            padding-top: 3px;
        }
        #wf-hud-panel .wf-autor-caja a {
            color: #00f5d4;
            text-decoration: none;
            font-weight: 700;
        }
        #wf-hud-panel .wf-autor-caja a:hover {
            text-decoration: underline;
        }

        /* Panel derecho de opciones */
        #wf-hud-panel .wf-contenido-der {
            flex: 1;
            padding: 12px 14px;
            display: flex;
            flex-direction: column;
            justify-content: center;
        }
        #wf-hud-panel .wf-seccion {
            display: none;
        }
        #wf-hud-panel .wf-seccion.wf-seccion-activa {
            display: block;
        }
        #wf-hud-panel .wf-tarjeta {
            padding: 9px 11px;
            margin-bottom: 8px;
            background: rgba(255, 255, 255, 0.035);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 10px;
        }
        #wf-hud-panel .wf-tarjeta:last-child {
            margin-bottom: 0;
        }
        #wf-hud-panel .wf-fila {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
        }
        #wf-hud-panel .wf-fila + .wf-fila {
            margin-top: 7px;
            padding-top: 7px;
            border-top: 1px solid rgba(255, 255, 255, 0.06);
        }
        #wf-hud-panel .wf-grupo-check {
            display: flex;
            align-items: center;
            gap: 7px;
            cursor: pointer;
        }
        #wf-hud-panel .wf-etiqueta-doble {
            display: flex;
            flex-direction: column;
            line-height: 1.25;
        }
        #wf-hud-panel .wf-subtexto {
            font-size: 10.5px;
            color: rgba(255, 255, 255, 0.50);
        }
        #wf-hud-panel .wf-controles-der {
            display: flex;
            align-items: center;
            gap: 5px;
        }
        #wf-hud-panel input[type="checkbox"] {
            accent-color: #00f5d4;
            width: 14.5px;
            height: 14.5px;
            cursor: pointer;
        }
        #wf-hud-panel input[type="number"] {
            width: 50px;
            padding: 3px 4px;
            background: rgba(255, 255, 255, 0.09);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.24);
            border-radius: 6px;
            font-size: 11.5px;
            text-align: center;
            outline: none;
        }
        #wf-hud-panel input[type="color"] {
            width: 26px;
            height: 22px;
            padding: 0;
            border: 1px solid rgba(255, 255, 255, 0.30);
            border-radius: 6px;
            background: transparent;
            cursor: pointer;
        }
        #wf-hud-panel input[type="range"] {
            width: 135px;
            accent-color: #00f5d4;
            cursor: pointer;
        }
        #wf-hud-panel select {
            background: rgba(255, 255, 255, 0.09);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.24);
            border-radius: 6px;
            padding: 4px 8px;
            font-size: 11.5px;
            cursor: pointer;
            outline: none;
        }
        #wf-hud-panel select option {
            background: #13151e;
            color: #f8fafc;
        }
    `;

    const hojaEstilo = document.createElement('style');
    hojaEstilo.id = 'wf-hud-estilos';
    hojaEstilo.textContent = ESTILOS_CSS;
    document.head.appendChild(hojaEstilo);

    const avisoEstado = document.createElement('div');
    avisoEstado.id = 'wf-hud-estado';
    avisoEstado.innerHTML = '<span class="wf-punto"></span><span id="wf-hud-estado-texto"></span>';
    document.body.appendChild(avisoEstado);

    const textoEstado = avisoEstado.querySelector('#wf-hud-estado-texto');
    let temporizadorEstado = null;

    function mostrarAvisoEstado(estaActivo) {
        textoEstado.textContent = estaActivo ? 'Alertas HUD: Activado' : 'Alertas HUD: Desactivado';
        avisoEstado.classList.toggle('wf-apagado', !estaActivo);
        avisoEstado.classList.add('wf-visible');

        clearTimeout(temporizadorEstado);
        temporizadorEstado = setTimeout(() => {
            avisoEstado.classList.remove('wf-visible');
        }, 1600);
    }

    const panel = document.createElement('div');
    panel.id = 'wf-hud-panel';
    panel.innerHTML = `
        <div class="wf-cabecera">
            <div class="wf-marca">
                <span class="wf-titulo">⚡ Alertas HUD</span>
                <span class="wf-insignia">v5.2 • Oficial</span>
            </div>
            <div class="wf-atajos-top">
                <span class="wf-kbd">F7 Activar</span>
                <span class="wf-kbd">F6 Menú</span>
                <button type="button" class="wf-cerrar" id="wf-hud-cerrar" title="Cerrar (F6)">✕</button>
            </div>
        </div>

        <div class="wf-monitor-zona">
            <div class="wf-hud-preview" id="wf-hud-preview"></div>
            <div class="wf-pruebas">
                <button type="button" class="wf-btn-mini" data-prueba="virus">Virus</button>
                <button type="button" class="wf-btn-mini" data-prueba="division">Split</button>
                <button type="button" class="wf-btn-mini" data-prueba="fusion">Fusión</button>
                <button type="button" class="wf-btn-mini" data-prueba="amarillo">Amarillo</button>
                <button type="button" class="wf-btn-mini" data-prueba="rojo">Rojo</button>
                <button type="button" class="wf-btn-mini" data-prueba="maximo">100% Máx</button>
                <button type="button" class="wf-btn-mini" data-prueba="ping">Ping</button>
                <button type="button" class="wf-btn-mini" data-prueba="fps">FPS</button>
                <button type="button" class="wf-btn-mini wf-activo" data-prueba="">Normal</button>
                <button type="button" class="wf-btn-mini wf-btn-forma" id="wf-btn-forma-preview" title="Alternar vista Horizontal / Cuadro">Vista: Horizontal</button>
            </div>
        </div>

        <div class="wf-cuerpo">
            <aside class="wf-sidebar">
                <nav class="wf-tabs">
                    <button type="button" class="wf-tab wf-tab-activa" data-tab="efectos">
                        <span class="wf-tab-icono">✦</span>
                        <span>Efectos</span>
                    </button>
                    <button type="button" class="wf-tab" data-tab="alertas">
                        <span class="wf-tab-icono">◈</span>
                        <span>Alertas</span>
                    </button>
                    <button type="button" class="wf-tab" data-tab="estilo">
                        <span class="wf-tab-icono">❖</span>
                        <span>Estilo y Datos</span>
                    </button>
                </nav>

                <div class="wf-sidebar-pie">
                    <div class="wf-botones">
                        <button type="button" class="wf-btn wf-btn-principal" id="wf-hud-listo">Listo [F6]</button>
                        <button type="button" class="wf-btn" id="wf-hud-restaurar">Restaurar</button>
                    </div>
                    <div class="wf-autor-caja">
                        © 2026 <a id="wf-hud-credito-link" href="${URL_CANAL}" target="_blank" rel="noopener noreferrer">${AUTOR_OFICIAL}</a><br>
                        México • Todos los derechos
                    </div>
                </div>
            </aside>

            <div class="wf-contenido-der">
                <!-- PESTAÑA 1: EFECTOS -->
                <div class="wf-seccion wf-seccion-activa" data-seccion="efectos">
                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <span>Al comer virus</span>
                            <select id="wf-sel-ef-virus">
                                <option value="golpe">Golpe sísmico</option>
                                <option value="onda">Onda expansiva</option>
                                <option value="glitch">Cortocircuito Glitch</option>
                                <option value="destello">Solo destello limpio</option>
                            </select>
                        </div>
                        <div class="wf-fila">
                            <span>Al dividir (Split)</span>
                            <select id="wf-sel-ef-division">
                                <option value="pulso">Pulso rápido</option>
                                <option value="barrido">Barrido de luz</option>
                                <option value="rebote">Rebote elástico</option>
                                <option value="ninguno">Ninguno</option>
                            </select>
                        </div>
                        <div class="wf-fila">
                            <span>Al 100% de piezas</span>
                            <select id="wf-sel-ef-maximo">
                                <option value="latido">Latido cardíaco</option>
                                <option value="respiracion">Brillo respiratorio</option>
                                <option value="parpadeo">Parpadeo rápido</option>
                            </select>
                        </div>
                        <div class="wf-fila">
                            <span>Al fusionar (1/max)</span>
                            <select id="wf-sel-ef-fusion">
                                <option value="destello">Destello suave</option>
                                <option value="onda">Onda de cierre</option>
                                <option value="barrido">Barrido limpio</option>
                            </select>
                        </div>
                    </div>

                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <span>Fuerza de animación: <b id="wf-texto-intensidad">${Math.round(config.intensidad * 100)}%</b></span>
                            <input type="range" id="wf-rango-intensidad" min="0.5" max="1.8" step="0.1" value="${config.intensidad}">
                        </div>
                    </div>
                </div>

                <!-- PESTAÑA 2: ALERTAS -->
                <div class="wf-seccion" data-seccion="alertas">
                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-celdas" ${config.alertaCeldas ? 'checked' : ''}>
                                <span class="wf-etiqueta-doble">
                                    <span>División de piezas</span>
                                    <span class="wf-subtexto">Amarillo % / Rojo % / 100%</span>
                                </span>
                            </label>
                            <div class="wf-controles-der">
                                <input type="number" id="wf-pct-amarillo" min="5" max="95" value="${config.porcentajeAmarillo}">
                                <input type="color" id="wf-col-amarillo" value="${config.colorAmarillo}">
                                <input type="number" id="wf-pct-rojo" min="10" max="100" value="${config.porcentajeRojo}">
                                <input type="color" id="wf-col-rojo" value="${config.colorRojo}">
                            </div>
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-virus" ${config.alertaVirus ? 'checked' : ''}>
                                <span>Color alerta de virus</span>
                            </label>
                            <input type="color" id="wf-col-virus" value="${config.colorVirus}">
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-fusion" ${config.alertaFusion ? 'checked' : ''}>
                                <span>Color alerta de fusión</span>
                            </label>
                            <input type="color" id="wf-col-fusion" value="${config.colorFusion}">
                        </div>
                    </div>

                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-ping" ${config.alertaPing ? 'checked' : ''}>
                                <span>Ping alto desde (ms)</span>
                            </label>
                            <div class="wf-controles-der">
                                <input type="number" id="wf-num-ping" min="40" max="999" value="${config.umbralPing}">
                                <input type="color" id="wf-col-ping" value="${config.colorPing}">
                            </div>
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-fps" ${config.alertaFps ? 'checked' : ''}>
                                <span>FPS bajos debajo de</span>
                            </label>
                            <div class="wf-controles-der">
                                <input type="number" id="wf-num-fps" min="10" max="240" value="${config.umbralFps}">
                                <input type="color" id="wf-col-fps" value="${config.colorFps}">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- PESTAÑA 3: ESTILO Y DATOS -->
                <div class="wf-seccion" data-seccion="estilo">
                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <span>Diseño de la barra</span>
                            <select id="wf-sel-tema">
                                <option value="original">Original del juego</option>
                                <option value="cristal">Cristal translúcido</option>
                                <option value="minimalista">Minimalista (sin fondo)</option>
                                <option value="neon">Borde neón fijo</option>
                            </select>
                        </div>
                        <div class="wf-fila">
                            <span>Color acento / datos extra</span>
                            <input type="color" id="wf-col-tema" value="${config.colorTema}">
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-progreso" ${config.barraProgreso ? 'checked' : ''}>
                                <span>Barra de llenado progresivo en fondo</span>
                            </label>
                        </div>
                    </div>

                    <div class="wf-tarjeta">
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-masa-pieza" ${config.mostrarMasaPieza ? 'checked' : ''}>
                                <span>Masa promedio por pieza (Media)</span>
                            </label>
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-max-masa" ${config.mostrarMaxMasa ? 'checked' : ''}>
                                <span>Récord de masa en partida (Max)</span>
                            </label>
                        </div>
                        <div class="wf-fila">
                            <label class="wf-grupo-check">
                                <input type="checkbox" id="wf-chk-tiempo" ${config.mostrarTiempo ? 'checked' : ''}>
                                <span>Cronómetro de supervivencia (00:00)</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(panel);

    // Pestañas laterales
    const tabs = panel.querySelectorAll('.wf-tab');
    const secciones = panel.querySelectorAll('.wf-seccion');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const destino = tab.dataset.tab;
            tabs.forEach((t) => t.classList.remove('wf-tab-activa'));
            secciones.forEach((s) => s.classList.remove('wf-seccion-activa'));
            tab.classList.add('wf-tab-activa');
            panel.querySelector(`.wf-seccion[data-seccion="${destino}"]`).classList.add('wf-seccion-activa');
        });
    });

    // Controles
    const selEfVirus = panel.querySelector('#wf-sel-ef-virus');
    const selEfDivision = panel.querySelector('#wf-sel-ef-division');
    const selEfMaximo = panel.querySelector('#wf-sel-ef-maximo');
    const selEfFusion = panel.querySelector('#wf-sel-ef-fusion');
    const rngIntensidad = panel.querySelector('#wf-rango-intensidad');
    const txtIntensidad = panel.querySelector('#wf-texto-intensidad');

    const chkCeldas = panel.querySelector('#wf-chk-celdas');
    const pctAmarillo = panel.querySelector('#wf-pct-amarillo');
    const colAmarillo = panel.querySelector('#wf-col-amarillo');
    const pctRojo = panel.querySelector('#wf-pct-rojo');
    const colRojo = panel.querySelector('#wf-col-rojo');
    const chkVirus = panel.querySelector('#wf-chk-virus');
    const colVirus = panel.querySelector('#wf-col-virus');
    const chkFusion = panel.querySelector('#wf-chk-fusion');
    const colFusion = panel.querySelector('#wf-col-fusion');
    const chkPing = panel.querySelector('#wf-chk-ping');
    const numPing = panel.querySelector('#wf-num-ping');
    const colPing = panel.querySelector('#wf-col-ping');
    const chkFps = panel.querySelector('#wf-chk-fps');
    const numFps = panel.querySelector('#wf-num-fps');
    const colFps = panel.querySelector('#wf-col-fps');

    const selTema = panel.querySelector('#wf-sel-tema');
    const colTema = panel.querySelector('#wf-col-tema');
    const chkProgreso = panel.querySelector('#wf-chk-progreso');
    const chkMasaPieza = panel.querySelector('#wf-chk-masa-pieza');
    const chkMaxMasa = panel.querySelector('#wf-chk-max-masa');
    const chkTiempo = panel.querySelector('#wf-chk-tiempo');

    const cajaPreview = panel.querySelector('#wf-hud-preview');
    const botonesPrueba = panel.querySelectorAll('.wf-btn-mini[data-prueba]');
    const btnFormaPreview = panel.querySelector('#wf-btn-forma-preview');
    const enlaceCredito = panel.querySelector('#wf-hud-credito-link');

    selEfVirus.value = config.efectoVirus;
    selEfDivision.value = config.efectoDivision;
    selEfMaximo.value = config.efectoMaximo;
    selEfFusion.value = config.efectoFusion;
    selTema.value = config.temaBarra;

    const CLASES_TRANSITORIAS = [
        'wf-ef-virus',
        'wf-ef-division',
        'wf-ef-fusion',
        'wf-barrido-activo',
        'wf-destello-activo'
    ];

    const CLASES_BARRA = [
        'wf-con-progreso',
        'wf-celdas-amarillo',
        'wf-celdas-rojo',
        'wf-celdas-maximo',
        ...CLASES_TRANSITORIAS,
        'wf-alerta-ping',
        'wf-alerta-fps'
    ];

    const CLASES_DATO = [
        'wf-stat-ping-alerta',
        'wf-stat-fps-alerta',
        'wf-stat-celdas-amarillo',
        'wf-stat-celdas-rojo'
    ];

    let panelHudActual = null;
    let contenedorExtras = null;
    let estadoPrevio = '';
    let textoExtrasPrevio = '';

    // Estado escalar ultraligero de seguimiento (sin arrays ni impacto en FPS)
    let celdasPrevias = 1;
    let masaPrevia = 0;
    let decayPromedioTick = 0;
    let picoMasaVirus = 0;
    let tiempoPicoMasaVirus = 0;
    let saltoPiezasPendiente = 0;
    let saltoPiezasPendienteEsAsimetrico = false;
    let tiempoSaltoPiezasPendiente = 0;
    let rafagaSplitHastaMs = 0;
    let ultimaTeclaSplitMs = 0;
    let ultimaTeclaMultiSplitMs = 0;
    let ultimaTeclaEjectMs = 0;
    let ejectWActivo = false;
    let ejectEActivo = false;
    let masaAntesEject = 0;
    let ultimaCaidaBruscaMs = 0;
    let masaAntesCaidaBrusca = 0;

    // Resincronización al cambiar con Tab (multibox) o pestaña del navegador
    let necesitaResincronizar = true;
    let ignorarEventosHastaMs = 0;

    let masaMaxPartida = 0;
    let inicioPartidaMs = Date.now();
    let timerTransitorioHud = null;
    let timerTransitorioPreview = null;

    function marcarResincronizacion(duracionMs = 350) {
        necesitaResincronizar = true;
        ignorarEventosHastaMs = Math.max(ignorarEventosHastaMs, Date.now() + duracionMs);
        decayPromedioTick = 0;
        rafagaSplitHastaMs = 0;
        picoMasaVirus = 0;
        tiempoPicoMasaVirus = 0;
        saltoPiezasPendiente = 0;
        saltoPiezasPendienteEsAsimetrico = false;
        ejectWActivo = false;
        ejectEActivo = false;
        ultimaCaidaBruscaMs = 0;
        masaAntesCaidaBrusca = 0;
        masaAntesEject = 0;
    }

    document.addEventListener('visibilitychange', () => marcarResincronizacion(400));
    window.addEventListener('focus', () => marcarResincronizacion(350));
    window.addEventListener('blur', () => marcarResincronizacion(350));

    function verificarIntegridadAutoria() {
        if (!enlaceCredito) return;
        if (enlaceCredito.textContent !== AUTOR_OFICIAL) enlaceCredito.textContent = AUTOR_OFICIAL;
        if (enlaceCredito.getAttribute('href') !== URL_CANAL) enlaceCredito.setAttribute('href', URL_CANAL);
    }

    function formatearTiempo(segundosTotales) {
        const min = Math.floor(segundosTotales / 60);
        const seg = segundosTotales % 60;
        return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
    }

    function construirHtmlExtras(masa, celdas) {
        const partes = [];
        if (config.mostrarMasaPieza && masa > 0 && celdas > 0) {
            const media = Math.round(masa / celdas);
            partes.push(`<span class="wf-extra-item">Media: <span>${media}</span></span>`);
        }
        if (config.mostrarMaxMasa && masaMaxPartida > 0) {
            partes.push(`<span class="wf-extra-item">Max: <span>${masaMaxPartida}</span></span>`);
        }
        if (config.mostrarTiempo) {
            const segs = Math.max(0, Math.floor((Date.now() - inicioPartidaMs) / 1000));
            partes.push(`<span class="wf-extra-item">⏱ <span>${formatearTiempo(segs)}</span></span>`);
        }
        return partes.join('');
    }

    function detectarSiEsVertical(hud) {
        if (!hud) return false;
        if (hud.querySelector('br')) return true;
        const hijosNativos = Array.from(hud.children).filter((el) => el.id !== 'wf-hud-extras');
        if (hijosNativos.length >= 2) {
            const difVertical = Math.abs(hijosNativos[1].offsetTop - hijosNativos[0].offsetTop);
            if (difVertical >= 10) return true;
        }
        return hud.offsetHeight > 44;
    }

    function actualizarOrientacionHud(hud) {
        if (!hud) return;
        const esVertical = detectarSiEsVertical(hud);
        hud.classList.toggle('wf-hud-vertical', esVertical);
    }

    function limpiarClasesTransitorias(elemento) {
        if (!elemento) return;
        elemento.classList.remove(...CLASES_TRANSITORIAS);
    }

    function dispararClaseTransitoria(elemento, { clase, colorBarrido, colorDestello, duracionMs, esPreview }) {
        if (!elemento) return;
        limpiarClasesTransitorias(elemento);
        void elemento.offsetWidth;

        if (colorBarrido) {
            elemento.style.setProperty('--wf-hud-barrido-color', colorBarrido);
            elemento.classList.add('wf-barrido-activo');
        }
        if (colorDestello) {
            elemento.style.setProperty('--wf-hud-destello-color', colorDestello);
            elemento.classList.add('wf-destello-activo');
        }
        if (clase) {
            elemento.classList.add(clase);
        }

        if (esPreview) {
            clearTimeout(timerTransitorioPreview);
            timerTransitorioPreview = setTimeout(() => {
                limpiarClasesTransitorias(elemento);
            }, duracionMs);
        } else {
            clearTimeout(timerTransitorioHud);
            timerTransitorioHud = setTimeout(() => {
                limpiarClasesTransitorias(elemento);
            }, duracionMs);
        }
    }

    function dispararEfectoVirus(elemento = panelHudActual, esPreview = false) {
        if (!esPreview && (!activo || !config.alertaVirus)) return;
        const usaDestello = config.efectoVirus === 'destello';
        dispararClaseTransitoria(elemento, {
            clase: 'wf-ef-virus',
            colorDestello: usaDestello ? config.colorVirus : null,
            duracionMs: 700,
            esPreview
        });
    }

    function dispararEfectoDivision(elemento = panelHudActual, esPreview = false) {
        if (config.efectoDivision === 'ninguno') return;
        if (!esPreview && !activo) return;
        const usaBarrido = config.efectoDivision === 'barrido';
        dispararClaseTransitoria(elemento, {
            clase: usaBarrido ? '' : 'wf-ef-division',
            colorBarrido: usaBarrido ? config.colorTema : null,
            duracionMs: 580,
            esPreview
        });
    }

    function dispararEfectoFusion(elemento = panelHudActual, esPreview = false) {
        if (!esPreview && (!activo || !config.alertaFusion)) return;
        const usaBarrido = config.efectoFusion === 'barrido';
        const usaDestello = config.efectoFusion === 'destello';
        dispararClaseTransitoria(elemento, {
            clase: 'wf-ef-fusion',
            colorBarrido: usaBarrido ? config.colorFusion : null,
            colorDestello: usaDestello ? config.colorFusion : null,
            duracionMs: 720,
            esPreview
        });
    }

    function renderizarHtmlPreview(fpsHtml, pingHtml, massHtml, cellsHtml) {
        const extras = [];
        if (config.mostrarMasaPieza) extras.push('Media: <span style="color:var(--wf-hud-tema-color)">27</span>');
        if (config.mostrarMaxMasa) extras.push('Max: <span style="color:var(--wf-hud-tema-color)">3523</span>');
        if (config.mostrarTiempo) extras.push('⏱ <span style="color:var(--wf-hud-tema-color)">01:24</span>');

        if (previewEnCuadro) {
            const bloqueExtras = extras.length ? `<div class="wf-preview-extras-box">${extras.join('<br>')}</div>` : '';
            return `${fpsHtml}<br>${pingHtml}<br>${massHtml}<br>${cellsHtml}${bloqueExtras}`;
        }

        const bloqueExtras = extras.length ? `<span class="wf-preview-sep">|</span>${extras.join('   ')}` : '';
        return `${fpsHtml}   ${pingHtml}   ${massHtml}   ${cellsHtml}${bloqueExtras}`;
    }

    function actualizarVistaPrevia(tipo) {
        clearTimeout(timerTransitorioPreview);
        cajaPreview.classList.remove(...CLASES_BARRA);
        cajaPreview.classList.toggle('wf-hud-vertical', previewEnCuadro);
        cajaPreview.style.setProperty('--wf-hud-progreso', '0%');
        cajaPreview.style.setProperty('--wf-hud-color-actual', 'transparent');

        if (tipo === 'amarillo') {
            cajaPreview.classList.add('wf-con-progreso', 'wf-celdas-amarillo');
            cajaPreview.style.setProperty('--wf-hud-progreso', '45%');
            cajaPreview.style.setProperty('--wf-hud-color-actual', config.colorAmarillo);
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                '<span class="wf-stat-celdas-amarillo">Cells: 58/128</span>'
            );
        } else if (tipo === 'rojo') {
            cajaPreview.classList.add('wf-con-progreso', 'wf-celdas-rojo');
            cajaPreview.style.setProperty('--wf-hud-progreso', '75%');
            cajaPreview.style.setProperty('--wf-hud-color-actual', config.colorRojo);
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                '<span class="wf-stat-celdas-rojo">Cells: 96/128</span>'
            );
        } else if (tipo === 'virus') {
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3655',
                '<span style="color:var(--wf-hud-virus)">Cells: 16/128</span>'
            );
            dispararEfectoVirus(cajaPreview, true);
        } else if (tipo === 'division') {
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                '<span style="color:var(--wf-hud-tema-color)">Cells: 4/128</span>'
            );
            dispararEfectoDivision(cajaPreview, true);
        } else if (tipo === 'fusion') {
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                '<span style="color:var(--wf-hud-fusion)">Cells: 1/128</span>'
            );
            dispararEfectoFusion(cajaPreview, true);
        } else if (tipo === 'ping') {
            cajaPreview.classList.add('wf-alerta-ping');
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                `<span class="wf-stat-ping-alerta">Ping: ${config.umbralPing}ms</span>`,
                'Mass: 3523',
                'Cells: 14/128'
            );
        } else if (tipo === 'fps') {
            cajaPreview.classList.add('wf-alerta-fps');
            cajaPreview.innerHTML = renderizarHtmlPreview(
                `<span class="wf-stat-fps-alerta">FPS: ${config.umbralFps}</span>`,
                'Ping: 42ms',
                'Mass: 3523',
                'Cells: 14/128'
            );
        } else if (tipo === 'maximo') {
            cajaPreview.classList.add('wf-con-progreso', 'wf-celdas-maximo');
            cajaPreview.style.setProperty('--wf-hud-progreso', '100%');
            cajaPreview.style.setProperty('--wf-hud-color-actual', config.colorRojo);
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                '<span class="wf-stat-celdas-rojo">Cells: 128/128</span>'
            );
        } else {
            cajaPreview.innerHTML = renderizarHtmlPreview(
                'FPS: 165',
                'Ping: 42ms',
                'Mass: 3523',
                'Cells: 1/128'
            );
        }
    }

    actualizarVistaPrevia('');

    btnFormaPreview.addEventListener('click', () => {
        previewEnCuadro = !previewEnCuadro;
        btnFormaPreview.textContent = previewEnCuadro ? 'Vista: Cuadro' : 'Vista: Horizontal';
        const btnActivo = panel.querySelector('.wf-btn-mini[data-prueba].wf-activo');
        actualizarVistaPrevia(btnActivo ? btnActivo.dataset.prueba : '');
    });

    botonesPrueba.forEach((btn) => {
        btn.addEventListener('click', () => {
            const tipo = btn.dataset.prueba;
            botonesPrueba.forEach((b) => b.classList.remove('wf-activo'));
            btn.classList.add('wf-activo');
            actualizarVistaPrevia(tipo);

            if (tipo === 'virus') {
                modoPrueba = '';
                evaluarHud();
                dispararEfectoVirus();
                return;
            }
            if (tipo === 'division') {
                modoPrueba = '';
                evaluarHud();
                dispararEfectoDivision();
                return;
            }
            if (tipo === 'fusion') {
                modoPrueba = '';
                evaluarHud();
                dispararEfectoFusion();
                return;
            }

            modoPrueba = tipo;
            evaluarHud();
        });
    });

    function alternarPanel(mostrar) {
        if (!activo) {
            panel.style.display = 'none';
            modoPrueba = '';
            evaluarHud();
            return;
        }
        const visible = typeof mostrar === 'boolean' ? mostrar : panel.style.display !== 'block';
        if (visible) {
            verificarIntegridadAutoria();
            if (panelHudActual) {
                previewEnCuadro = detectarSiEsVertical(panelHudActual);
                btnFormaPreview.textContent = previewEnCuadro ? 'Vista: Cuadro' : 'Vista: Horizontal';
                const btnActivo = panel.querySelector('.wf-btn-mini[data-prueba].wf-activo');
                actualizarVistaPrevia(btnActivo ? btnActivo.dataset.prueba : '');
            }
        }
        panel.style.display = visible ? 'block' : 'none';
        if (!visible && modoPrueba) {
            modoPrueba = '';
            botonesPrueba.forEach((b) => b.classList.toggle('wf-activo', b.dataset.prueba === ''));
            actualizarVistaPrevia('');
            evaluarHud();
        }
    }

    function sincronizarCambios(dispararDemoTipo, normalizarInputs) {
        config.efectoVirus = selEfVirus.value;
        config.efectoDivision = selEfDivision.value;
        config.efectoMaximo = selEfMaximo.value;
        config.efectoFusion = selEfFusion.value;
        config.intensidad = parseFloat(rngIntensidad.value);
        txtIntensidad.textContent = `${Math.round(config.intensidad * 100)}%`;

        config.alertaCeldas = chkCeldas.checked;
        config.porcentajeAmarillo = Math.max(5, Math.min(95, Number(pctAmarillo.value) || POR_DEFECTO.porcentajeAmarillo));
        config.colorAmarillo = sanitizarColor(colAmarillo.value, POR_DEFECTO.colorAmarillo);
        config.porcentajeRojo = Math.max(config.porcentajeAmarillo + 1, Math.min(100, Number(pctRojo.value) || POR_DEFECTO.porcentajeRojo));
        config.colorRojo = sanitizarColor(colRojo.value, POR_DEFECTO.colorRojo);
        config.alertaVirus = chkVirus.checked;
        config.colorVirus = sanitizarColor(colVirus.value, POR_DEFECTO.colorVirus);
        config.alertaFusion = chkFusion.checked;
        config.colorFusion = sanitizarColor(colFusion.value, POR_DEFECTO.colorFusion);
        config.alertaPing = chkPing.checked;
        config.umbralPing = Math.max(40, Math.min(999, Number(numPing.value) || POR_DEFECTO.umbralPing));
        config.colorPing = sanitizarColor(colPing.value, POR_DEFECTO.colorPing);
        config.alertaFps = chkFps.checked;
        config.umbralFps = Math.max(10, Math.min(240, Number(numFps.value) || POR_DEFECTO.umbralFps));
        config.colorFps = sanitizarColor(colFps.value, POR_DEFECTO.colorFps);

        if (normalizarInputs) {
            pctAmarillo.value = config.porcentajeAmarillo;
            pctRojo.value = config.porcentajeRojo;
            numPing.value = config.umbralPing;
            numFps.value = config.umbralFps;
        }

        config.temaBarra = selTema.value;
        config.colorTema = sanitizarColor(colTema.value, POR_DEFECTO.colorTema);
        config.barraProgreso = chkProgreso.checked;
        config.mostrarMasaPieza = chkMasaPieza.checked;
        config.mostrarMaxMasa = chkMaxMasa.checked;
        config.mostrarTiempo = chkTiempo.checked;

        aplicarVariables(config);
        guardarConfig(config);

        if (typeof dispararDemoTipo === 'string') {
            botonesPrueba.forEach((b) => b.classList.toggle('wf-activo', b.dataset.prueba === dispararDemoTipo));
            actualizarVistaPrevia(dispararDemoTipo);
            if (dispararDemoTipo === 'virus') dispararEfectoVirus();
            if (dispararDemoTipo === 'division') dispararEfectoDivision();
            if (dispararDemoTipo === 'fusion') dispararEfectoFusion();
            if (dispararDemoTipo === 'maximo') {
                modoPrueba = 'maximo';
                evaluarHud();
            }
            return;
        }

        const btnActivo = panel.querySelector('.wf-btn-mini[data-prueba].wf-activo');
        if (btnActivo) actualizarVistaPrevia(btnActivo.dataset.prueba);
        evaluarHud();
    }

    selEfVirus.addEventListener('change', () => sincronizarCambios('virus'));
    selEfDivision.addEventListener('change', () => sincronizarCambios('division'));
    selEfMaximo.addEventListener('change', () => sincronizarCambios('maximo'));
    selEfFusion.addEventListener('change', () => sincronizarCambios('fusion'));

    [
        rngIntensidad,
        chkCeldas, pctAmarillo, colAmarillo, pctRojo, colRojo,
        chkVirus, colVirus, chkFusion, colFusion,
        chkPing, numPing, colPing,
        chkFps, numFps, colFps,
        selTema, colTema, chkProgreso,
        chkMasaPieza, chkMaxMasa, chkTiempo
    ].forEach((el) => {
        el.addEventListener('input', () => sincronizarCambios(null, false));
        el.addEventListener('change', () => sincronizarCambios(null, true));
    });

    panel.querySelector('#wf-hud-restaurar').addEventListener('click', () => {
        config = { ...POR_DEFECTO };
        selEfVirus.value = config.efectoVirus;
        selEfDivision.value = config.efectoDivision;
        selEfMaximo.value = config.efectoMaximo;
        selEfFusion.value = config.efectoFusion;
        rngIntensidad.value = config.intensidad;

        chkCeldas.checked = config.alertaCeldas;
        pctAmarillo.value = config.porcentajeAmarillo;
        colAmarillo.value = config.colorAmarillo;
        pctRojo.value = config.porcentajeRojo;
        colRojo.value = config.colorRojo;
        chkVirus.checked = config.alertaVirus;
        colVirus.value = config.colorVirus;
        chkFusion.checked = config.alertaFusion;
        colFusion.value = config.colorFusion;
        chkPing.checked = config.alertaPing;
        numPing.value = config.umbralPing;
        colPing.value = config.colorPing;
        chkFps.checked = config.alertaFps;
        numFps.value = config.umbralFps;
        colFps.value = config.colorFps;

        selTema.value = config.temaBarra;
        colTema.value = config.colorTema;
        chkProgreso.checked = config.barraProgreso;
        chkMasaPieza.checked = config.mostrarMasaPieza;
        chkMaxMasa.checked = config.mostrarMaxMasa;
        chkTiempo.checked = config.mostrarTiempo;
        sincronizarCambios(null, true);
    });

    panel.querySelector('#wf-hud-cerrar').addEventListener('click', () => alternarPanel(false));
    panel.querySelector('#wf-hud-listo').addEventListener('click', () => alternarPanel(false));

    function agregarBotonMenu() {
        if (document.getElementById('wf-hud-btn-abrir')) return;
        const menuCentro = document.querySelector('#main-center');
        if (!menuCentro) return;

        const boton = document.createElement('button');
        boton.id = 'wf-hud-btn-abrir';
        boton.type = 'button';
        boton.textContent = '⚡ Alertas HUD [F6]';
        boton.addEventListener('click', (e) => {
            e.stopPropagation();
            alternarPanel();
        });
        menuCentro.appendChild(boton);
    }

    function asegurarContenedorExtras(hud) {
        if (!hud) return null;
        if (!contenedorExtras || !hud.contains(contenedorExtras)) {
            contenedorExtras = document.createElement('span');
            contenedorExtras.id = 'wf-hud-extras';
            hud.appendChild(contenedorExtras);
        }
        return contenedorExtras;
    }

    function marcarEstadisticaIndividual(hud, patron, claseAplicar) {
        if (!hud) return;
        const elementos = hud.querySelectorAll('span, div, b, strong');
        for (const el of elementos) {
            if (el.id === 'wf-hud-extras' || el.closest('#wf-hud-extras') || el.children.length > 0) continue;
            const txt = (el.textContent || '').trim();
            if (patron.test(txt)) {
                el.classList.remove(...CLASES_DATO);
                if (claseAplicar) el.classList.add(claseAplicar);
                break;
            }
        }
    }

    function aplicarEstadoVisual({ nivelCeldas, porcentaje, hayPing, hayFps }) {
        const clave = `${nivelCeldas}|${porcentaje}|${hayPing ? '1' : '0'}|${hayFps ? '1' : '0'}`;
        if (clave === estadoPrevio) return;
        estadoPrevio = clave;

        if (!panelHudActual) return;

        panelHudActual.classList.remove(
            'wf-con-progreso',
            'wf-celdas-amarillo',
            'wf-celdas-rojo',
            'wf-celdas-maximo',
            'wf-alerta-ping',
            'wf-alerta-fps'
        );
        marcarEstadisticaIndividual(panelHudActual, /^Cells:/i, '');
        marcarEstadisticaIndividual(panelHudActual, /^Ping:/i, '');
        marcarEstadisticaIndividual(panelHudActual, /^FPS:/i, '');

        if (!activo) return;

        if (nivelCeldas) {
            panelHudActual.classList.add('wf-con-progreso');
            panelHudActual.style.setProperty('--wf-hud-progreso', `${porcentaje}%`);

            if (nivelCeldas === 'maximo') {
                panelHudActual.classList.add('wf-celdas-maximo');
                panelHudActual.style.setProperty('--wf-hud-color-actual', config.colorRojo);
                marcarEstadisticaIndividual(panelHudActual, /^Cells:/i, 'wf-stat-celdas-rojo');
            } else if (nivelCeldas === 'rojo') {
                panelHudActual.classList.add('wf-celdas-rojo');
                panelHudActual.style.setProperty('--wf-hud-color-actual', config.colorRojo);
                marcarEstadisticaIndividual(panelHudActual, /^Cells:/i, 'wf-stat-celdas-rojo');
            } else if (nivelCeldas === 'amarillo') {
                panelHudActual.classList.add('wf-celdas-amarillo');
                panelHudActual.style.setProperty('--wf-hud-color-actual', config.colorAmarillo);
                marcarEstadisticaIndividual(panelHudActual, /^Cells:/i, 'wf-stat-celdas-amarillo');
            } else {
                panelHudActual.style.setProperty('--wf-hud-color-actual', 'rgba(255, 255, 255, 0.25)');
            }
        }

        if (hayPing) {
            panelHudActual.classList.add('wf-alerta-ping');
            marcarEstadisticaIndividual(panelHudActual, /^Ping:/i, 'wf-stat-ping-alerta');
        }

        if (hayFps) {
            panelHudActual.classList.add('wf-alerta-fps');
            marcarEstadisticaIndividual(panelHudActual, /^FPS:/i, 'wf-stat-fps-alerta');
        }
    }

    /**
     * Lógica v5.2 compatible con todos los modos y masas altas:
     * - Seguimiento exacto de W/E (keydown + keyup) para no disparar virus al expulsar
     *   masa o dividir de forma desigual mientras estás muy dividido.
     * - Decay conservador y con mayor enfriamiento post-eject para evitar falsas ganancias.
     * - Respaldo por salto asimétrico acotado (2..16 piezas, sin W/E, sin ráfaga y sin caída
     *   de masa por eject).
     * - Consumo de Space tras un 2x exacto solo con <= 8 piezas.
     */
    function procesarCambioCeldasYMasa(actualCeldas, maximoCeldas, masaActual, ahora) {
        if (actualCeldas === 1 && masaActual > 0 && masaActual <= 260 && masaPrevia >= 450) {
            masaMaxPartida = masaActual;
            decayPromedioTick = 0;
            picoMasaVirus = 0;
            tiempoPicoMasaVirus = 0;
            saltoPiezasPendiente = 0;
            saltoPiezasPendienteEsAsimetrico = false;
            rafagaSplitHastaMs = 0;
            ultimaCaidaBruscaMs = 0;
            masaAntesCaidaBrusca = 0;
            masaAntesEject = masaActual;
            inicioPartidaMs = ahora;
        }
        if (masaActual > masaMaxPartida) {
            masaMaxPartida = masaActual;
        }

        const deltaMasaTick = (masaPrevia > 0 && masaActual > 0) ? (masaActual - masaPrevia) : 0;
        const masaRef = Math.max(masaPrevia, masaActual);

        const limiteDecayTick = Math.max(45, Math.round(masaRef * 0.005));
        const limitePrimerDecay = Math.max(45, Math.round(masaRef * 0.003));
        const ejectMantenido = ejectWActivo || ejectEActivo;
        const teclaEjectReciente = ejectMantenido || (ahora - ultimaTeclaEjectMs) <= 650;

        // Si pierdes una parte grande de masa, reescala la estimación de decay
        if (actualCeldas < celdasPrevias && masaPrevia > 0 && masaActual > 0 && masaActual < masaPrevia * 0.7) {
            decayPromedioTick = decayPromedioTick * (masaActual / masaPrevia);
        }

        // Suaviza el decay pasivo real sin contaminarlo con expulsiones W/E ni sus ecos
        if (
            deltaMasaTick < 0 &&
            actualCeldas === celdasPrevias &&
            !ejectMantenido &&
            (ahora - ultimaTeclaEjectMs) > 1000
        ) {
            const umbralCaidaBrusca = decayPromedioTick === 0
                ? -limitePrimerDecay
                : Math.min(-45, decayPromedioTick * 2.4 - 40);

            if (deltaMasaTick >= Math.max(-limiteDecayTick, umbralCaidaBrusca)) {
                decayPromedioTick = decayPromedioTick === 0
                    ? deltaMasaTick
                    : (decayPromedioTick * 0.85 + deltaMasaTick * 0.15);
            } else {
                // Caída muy superior al decay normal sin perder piezas (eject por ratón/macro)
                ultimaCaidaBruscaMs = ahora;
                masaAntesCaidaBrusca = masaPrevia;
            }
        }

        const decayCompensacion = Math.max(-limiteDecayTick, Math.min(0, decayPromedioTick));
        const gananciaNeta = deltaMasaTick - decayCompensacion;

        // Rebote de Solotrick / autoalimentación W proporcional a la masa
        const minCaidaEject = Math.max(25, Math.round(Math.abs(decayCompensacion) * 1.4));
        const toleranciaRebote = Math.max(45, Math.round(masaRef * 0.002));
        const rebotePorTeclaEject =
            (ahora - ultimaTeclaEjectMs) <= 1000 &&
            masaAntesEject > 0 &&
            (masaAntesEject - masaPrevia) >= minCaidaEject &&
            masaActual <= (masaAntesEject + toleranciaRebote);
        const rebotePorCaida =
            (ahora - ultimaCaidaBruscaMs) <= 750 &&
            masaAntesCaidaBrusca > 0 &&
            masaActual <= (masaAntesCaidaBrusca + toleranciaRebote);
        const esReboteEject = rebotePorTeclaEject || rebotePorCaida;

        const floorNegativoPermitido = -Math.max(45, Math.round(Math.abs(decayCompensacion) * 1.15));
        const haySubidaReal =
            deltaMasaTick >= 35 ||
            (decayCompensacion <= -15 && gananciaNeta >= 65 && deltaMasaTick >= floorNegativoPermitido);
        const esMasaVirusEstandar = !teclaEjectReciente && haySubidaReal && gananciaNeta >= 65 && gananciaNeta <= 280;
        const esMasaVirusAmplia = !teclaEjectReciente && haySubidaReal && gananciaNeta >= 65 && gananciaNeta <= 420;

        if (teclaEjectReciente) {
            picoMasaVirus = 0;
            tiempoPicoMasaVirus = 0;
        } else if (esMasaVirusEstandar || esMasaVirusAmplia) {
            picoMasaVirus = gananciaNeta;
            tiempoPicoMasaVirus = ahora;
        }

        const saltoPiezas = actualCeldas - celdasPrevias;
        const teclaSpaceReciente = (ahora - ultimaTeclaSplitMs) <= 320;
        const teclaMultiReciente = (ahora - ultimaTeclaMultiSplitMs) <= 400;
        const enRafagaSplit = ahora <= rafagaSplitHastaMs;

        if (saltoPiezas > 0 && actualCeldas > 1 && celdasPrevias >= 1) {
            const ratio = actualCeldas / celdasPrevias;
            const esPotenciaDeDos = ratio === 2 || ratio === 4 || ratio === 8 || ratio === 16;
            const ratioCasiDoble = ratio >= 1.8 && ratio <= 2.1;
            const imposibleSplitSimple = saltoPiezas > celdasPrevias;

            const huboMasaVirusEstandar =
                esMasaVirusEstandar ||
                (!teclaEjectReciente && (ahora - tiempoPicoMasaVirus) <= 260 && picoMasaVirus >= 65 && picoMasaVirus <= 280);
            const huboMasaVirusAmplia =
                esMasaVirusAmplia ||
                (!teclaEjectReciente && (ahora - tiempoPicoMasaVirus) <= 260 && picoMasaVirus >= 65 && picoMasaVirus <= 420);

            // Patrón de Solotrick, eject W/E o split manual
            const esPatronSolotrickOSplit =
                teclaEjectReciente ||
                (teclaMultiReciente && esPotenciaDeDos) ||
                (enRafagaSplit && esPotenciaDeDos) ||
                (esReboteEject && (esPotenciaDeDos || teclaSpaceReciente || teclaMultiReciente || enRafagaSplit)) ||
                (teclaSpaceReciente && ratio === 2);

            // 1) Virus estándar (sin W/E ni patrón de split y con ganancia neta de virus)
            const explosionEstandar =
                !esPatronSolotrickOSplit &&
                !esReboteEject &&
                (saltoPiezas >= 2 || actualCeldas === maximoCeldas) &&
                huboMasaVirusEstandar;

            // 2) Virus asimétrico con ganancia de masa amplia (tolera decay alto y pellets)
            const explosionAsimetrica =
                !teclaEjectReciente &&
                !esPotenciaDeDos &&
                !teclaMultiReciente &&
                !(esReboteEject && (teclaSpaceReciente || enRafagaSplit)) &&
                (saltoPiezas >= 2 || actualCeldas === maximoCeldas) &&
                huboMasaVirusAmplia &&
                !(teclaSpaceReciente && !imposibleSplitSimple && !esMasaVirusEstandar);

            // 3) Virus por salto asimétrico (inmune a decay alto/pellets; bloqueado en W/E, ráfagas, pérdidas y saltos >16)
            const maxCaidaAsimetrica = Math.max(45, Math.round(Math.abs(decayCompensacion) * 1.5 + 30));
            const sinPerdidaEject = deltaMasaTick >= -maxCaidaAsimetrica;
            const explosionPorSaltoAsimetrico =
                !teclaEjectReciente &&
                !esPotenciaDeDos &&
                !ratioCasiDoble &&
                !teclaSpaceReciente &&
                !teclaMultiReciente &&
                !enRafagaSplit &&
                !esReboteEject &&
                saltoPiezas >= 2 &&
                saltoPiezas <= 16 &&
                sinPerdidaEject;

            if (config.alertaVirus && (explosionEstandar || explosionAsimetrica || explosionPorSaltoAsimetrico)) {
                picoMasaVirus = 0;
                tiempoPicoMasaVirus = 0;
                saltoPiezasPendiente = 0;
                saltoPiezasPendienteEsAsimetrico = false;
                rafagaSplitHastaMs = 0;
                dispararEfectoVirus();
            } else {
                // Consume Space tras un 2x limpio solo con pocas piezas para no desproteger multi-splits grandes
                if (teclaSpaceReciente && ratio === 2 && celdasPrevias <= 8) {
                    ultimaTeclaSplitMs = 0;
                }
                if (esPatronSolotrickOSplit || teclaSpaceReciente || teclaMultiReciente || esPotenciaDeDos) {
                    rafagaSplitHastaMs = ahora + 450;
                    saltoPiezasPendiente = 0;
                    saltoPiezasPendienteEsAsimetrico = false;
                } else if (saltoPiezas >= 2 || actualCeldas === maximoCeldas) {
                    saltoPiezasPendiente = saltoPiezas;
                    saltoPiezasPendienteEsAsimetrico = !esPotenciaDeDos;
                    tiempoSaltoPiezasPendiente = ahora;
                } else {
                    saltoPiezasPendiente = 0;
                    saltoPiezasPendienteEsAsimetrico = false;
                }
                dispararEfectoDivision();
            }
        } else if (
            config.alertaVirus &&
            !teclaEjectReciente &&
            !esReboteEject &&
            !teclaMultiReciente &&
            saltoPiezasPendiente > 0 &&
            (ahora - tiempoSaltoPiezasPendiente) <= 260 &&
            (esMasaVirusEstandar || (esMasaVirusAmplia && saltoPiezasPendienteEsAsimetrico))
        ) {
            picoMasaVirus = 0;
            tiempoPicoMasaVirus = 0;
            saltoPiezasPendiente = 0;
            saltoPiezasPendienteEsAsimetrico = false;
            rafagaSplitHastaMs = 0;
            dispararEfectoVirus();
        }

        if (config.alertaFusion && celdasPrevias > 1 && actualCeldas === 1 && masaActual >= 350) {
            rafagaSplitHastaMs = 0;
            dispararEfectoFusion();
        }

        celdasPrevias = actualCeldas;
        if (masaActual > 0) masaPrevia = masaActual;
    }

    function evaluarHud() {
        if (!activo) {
            aplicarEstadoVisual({ nivelCeldas: '', porcentaje: 0, hayPing: false, hayFps: false });
            return;
        }

        if (modoPrueba) {
            if (modoPrueba === 'amarillo') {
                aplicarEstadoVisual({ nivelCeldas: 'amarillo', porcentaje: 45, hayPing: false, hayFps: false });
            } else if (modoPrueba === 'rojo') {
                aplicarEstadoVisual({ nivelCeldas: 'rojo', porcentaje: 75, hayPing: false, hayFps: false });
            } else if (modoPrueba === 'maximo') {
                aplicarEstadoVisual({ nivelCeldas: 'maximo', porcentaje: 100, hayPing: false, hayFps: false });
            } else if (modoPrueba === 'ping') {
                aplicarEstadoVisual({ nivelCeldas: '', porcentaje: 0, hayPing: true, hayFps: false });
            } else if (modoPrueba === 'fps') {
                aplicarEstadoVisual({ nivelCeldas: '', porcentaje: 0, hayPing: false, hayFps: true });
            }
            return;
        }

        if (!panelHudActual || panelHudActual.offsetParent === null) {
            necesitaResincronizar = true;
            aplicarEstadoVisual({ nivelCeldas: '', porcentaje: 0, hayPing: false, hayFps: false });
            return;
        }

        actualizarOrientacionHud(panelHudActual);

        let textoNativo = '';
        for (const nodo of panelHudActual.childNodes) {
            if (nodo.id === 'wf-hud-extras') continue;
            textoNativo += (nodo.textContent || '') + ' ';
        }

        const matchCeldas = textoNativo.match(/Cells:\s*(\d+)\s*\/\s*(\d+)/i);
        const matchPing = textoNativo.match(/Ping:\s*(\d+)/i);
        const matchFps = textoNativo.match(/FPS:\s*(\d+)/i);
        const matchMasa = textoNativo.match(/Mass:\s*([\d.,]+)/i);

        let actualCeldas = 1;
        let maximoCeldas = 0;
        if (matchCeldas) {
            actualCeldas = parseInt(matchCeldas[1], 10);
            maximoCeldas = parseInt(matchCeldas[2], 10);
        }

        let masaActual = 0;
        if (matchMasa) {
            masaActual = parseInt(matchMasa[1].replace(/[.,]/g, ''), 10) || 0;
        }

        const ahora = Date.now();

        if (document.hidden || necesitaResincronizar || ahora < ignorarEventosHastaMs) {
            if (!document.hidden && ahora >= ignorarEventosHastaMs) {
                necesitaResincronizar = false;
            }
            celdasPrevias = actualCeldas;
            if (masaActual > 0) {
                masaPrevia = masaActual;
                if (masaActual > masaMaxPartida) masaMaxPartida = masaActual;
            }
            saltoPiezasPendiente = 0;
            saltoPiezasPendienteEsAsimetrico = false;
            picoMasaVirus = 0;
            tiempoPicoMasaVirus = 0;
        } else {
            procesarCambioCeldasYMasa(actualCeldas, maximoCeldas, masaActual, ahora);
        }

        const cajaExtras = asegurarContenedorExtras(panelHudActual);
        if (cajaExtras) {
            const nuevoHtml = construirHtmlExtras(masaActual, actualCeldas);
            if (nuevoHtml !== textoExtrasPrevio) {
                textoExtrasPrevio = nuevoHtml;
                cajaExtras.innerHTML = nuevoHtml;
            }
        }

        let nivelCeldas = '';
        let porcentaje = 0;
        if (config.alertaCeldas && maximoCeldas > 0) {
            porcentaje = Math.min(100, Math.round((actualCeldas / maximoCeldas) * 100));
            if (actualCeldas >= maximoCeldas) {
                nivelCeldas = 'maximo';
            } else if (porcentaje > config.porcentajeRojo) {
                nivelCeldas = 'rojo';
            } else if (porcentaje > config.porcentajeAmarillo) {
                nivelCeldas = 'amarillo';
            } else if (actualCeldas > 1) {
                nivelCeldas = 'base';
            }
        }

        let hayPing = false;
        if (config.alertaPing && matchPing) {
            const ping = parseInt(matchPing[1], 10);
            if (ping >= config.umbralPing) hayPing = true;
        }

        let hayFps = false;
        if (config.alertaFps && matchFps) {
            const fps = parseInt(matchFps[1], 10);
            if (fps > 0 && fps <= config.umbralFps) hayFps = true;
        }

        aplicarEstadoVisual({ nivelCeldas, porcentaje, hayPing, hayFps });
    }

    function buscarPanelHud() {
        const directo = document.querySelector('#score-panel');
        if (directo) return directo;

        const candidatos = document.querySelectorAll('div');
        for (const el of candidatos) {
            const txt = el.textContent || '';
            if (txt.length > 20 && txt.length < 150 && /FPS:\s*\d+/i.test(txt) && /Cells:\s*\d+\s*\/\s*(\d+)/i.test(txt)) {
                const tieneHijoIgual = Array.from(el.children).some((h) => /FPS:\s*\d+/i.test(h.textContent || ''));
                if (!tieneHijoIgual) return el;
            }
        }
        return null;
    }

    function iniciarObservadorHud(hud) {
        panelHudActual = hud;
        hud.classList.add('wf-hud-objetivo');
        marcarResincronizacion(300);
        evaluarHud();

        const observador = new MutationObserver((mutaciones) => {
            const relevante = mutaciones.some((m) => !m.target.closest || !m.target.closest('#wf-hud-extras'));
            if (relevante) evaluarHud();
        });
        observador.observe(hud, { childList: true, subtree: true, characterData: true });
    }

    agregarBotonMenu();
    const hudInicial = buscarPanelHud();
    if (hudInicial) {
        iniciarObservadorHud(hudInicial);
    } else {
        const espera = new MutationObserver(() => {
            agregarBotonMenu();
            const hud = buscarPanelHud();
            if (hud) {
                espera.disconnect();
                iniciarObservadorHud(hud);
            }
        });
        espera.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            marcarResincronizacion(350);
            return;
        }
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && e.key !== 'Escape' && e.key !== 'F6' && e.key !== 'F7') {
            return;
        }
        if (e.code === 'KeyW' || e.key === 'w' || e.key === 'W' || e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
            const ahoraKey = Date.now();
            if (!e.repeat && (ahoraKey - ultimaTeclaEjectMs > 650 || masaPrevia > masaAntesEject)) {
                masaAntesEject = masaPrevia;
            }
            if (e.code === 'KeyW' || e.key === 'w' || e.key === 'W') ejectWActivo = true;
            if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') ejectEActivo = true;
            ultimaTeclaEjectMs = ahoraKey;
            saltoPiezasPendiente = 0;
            saltoPiezasPendienteEsAsimetrico = false;
            return;
        }
        if (e.code === 'Space') {
            ultimaTeclaSplitMs = Date.now();
            return;
        }
        if (
            e.code === 'ShiftLeft' || e.code === 'ShiftRight' ||
            e.code === 'KeyQ' || e.code === 'KeyX' ||
            e.code === 'KeyZ' || e.code === 'KeyC'
        ) {
            ultimaTeclaMultiSplitMs = Date.now();
            return;
        }
        if (e.key === 'F7') {
            e.preventDefault();
            activo = !activo;
            document.documentElement.dataset.wfHudActivo = activo ? '1' : '0';
            if (!activo) alternarPanel(false);
            marcarResincronizacion(250);
            evaluarHud();
            mostrarAvisoEstado(activo);
        } else if (e.key === 'F6') {
            e.preventDefault();
            if (activo) alternarPanel();
        } else if (e.key === 'Escape' && panel.style.display === 'block') {
            e.stopPropagation();
            alternarPanel(false);
        }
    }, true);

    window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyW' || e.key === 'w' || e.key === 'W') {
            if (ejectWActivo) ultimaTeclaEjectMs = Date.now();
            ejectWActivo = false;
        } else if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
            if (ejectEActivo) ultimaTeclaEjectMs = Date.now();
            ejectEActivo = false;
        }
    }, true);
})();
