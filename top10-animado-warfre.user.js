// ==UserScript==
// @name         Top 10 Animado — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @version      4.5
// @description  Personaliza colores y efectos exclusivos en la tabla del Top 10, Locked Name, Multibox y Party sin afectar el rendimiento. Atajos: F9 y F10.
// @author       Warfre!
// @copyright    2026, Warfre! (México) - Todos los derechos reservados
// @match        *://gota.io/*
// @match        *://*.gota.io/*
// @icon         https://gota.io/favicon.ico
// @license      All Rights Reserved
// @grant        none
// @run-at       document-idle
// ==/UserScript==

/**
 * Derechos de Autor (c) 2026 Warfre!
 * Autor: Warfre!
 * País: México
 * Canal de YouTube: https://www.youtube.com/@warfrecraft
 * Queda prohibida la distribución modificando los créditos del autor original.
 */

(function () {
    'use strict';

    const CLAVE_GUARDADO = 'warfre_top10_config_v2';
    const NOMBRE_SCRIPT = 'Top 10 Animado';
    const VERSION_SCRIPT = 'v4.5';

    const EFECTOS_GENERALES = [
        { id: 'pulso', label: 'Pulso' },
        { id: 'destello', label: 'Destello' },
        { id: 'respiracion', label: 'Aura' },
        { id: 'escaner', label: 'Escáner' },
        { id: 'barrido', label: 'Barrido' },
        { id: 'fijo', label: 'Fijo' }
    ];

    const EFECTOS_TOP1 = [
        { id: 'corona', label: 'Haz doble' },
        { id: 'baliza', label: 'Baliza' },
        { id: 'spotlight', label: 'Foco' },
        { id: 'cometas', label: 'Cometas' },
        { id: 'letras', label: 'Latido' },
        { id: 'ninguno', label: 'Ninguno' }
    ];

    const MAPA_EFECTO_GENERAL = Object.fromEntries(EFECTOS_GENERALES.map((e) => [e.id, e.label]));
    const MAPA_EFECTO_TOP1 = Object.fromEntries(EFECTOS_TOP1.map((e) => [e.id, e.label]));
    const REGEX_HEX = /^#[0-9a-f]{6}$/i;
    const REGEX_INVISIBLES = /[\u00a0\u200b-\u200d\ufeff]/g;
    const REGEX_FILA = /^(10|[1-9])(?:[\.\):-]\s*|\s+)(.+)$/;
    const REGEX_HIJO_RANGO = /^(10|[1-9])(?:[\.\):-]\s*|\s+)\S/;

    const POR_DEFECTO = {
        top1: '#ffd700',
        top25: '#00f5d4',
        top610: '#ffffff',
        party: '#e879f9',
        efecto: 'pulso',
        efectoTop1: 'corona',
        velocidad: 1.25,
        nicksExtra: ''
    };

    function validarHex(valor, respaldo) {
        return typeof valor === 'string' && REGEX_HEX.test(valor.trim()) ? valor.trim() : respaldo;
    }

    function cargarConfig() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
            const cfg = { ...POR_DEFECTO, ...(datos && typeof datos === 'object' ? datos : {}) };

            if (cfg.efectoTop1 === 'lluvia' || cfg.efectoTop1 === 'estrellas') cfg.efectoTop1 = 'corona';
            if (cfg.efectoTop1 === 'llamas' || cfg.efectoTop1 === 'electricidad') cfg.efectoTop1 = 'baliza';
            if (cfg.efectoTop1 === 'destellos') cfg.efectoTop1 = 'cometas';

            cfg.top1 = validarHex(cfg.top1, POR_DEFECTO.top1);
            cfg.top25 = validarHex(cfg.top25, POR_DEFECTO.top25);
            cfg.top610 = validarHex(cfg.top610, POR_DEFECTO.top610);
            cfg.party = validarHex(cfg.party, POR_DEFECTO.party);

            if (!MAPA_EFECTO_GENERAL[cfg.efecto]) cfg.efecto = POR_DEFECTO.efecto;
            if (!MAPA_EFECTO_TOP1[cfg.efectoTop1]) cfg.efectoTop1 = POR_DEFECTO.efectoTop1;

            const vel = Number(cfg.velocidad);
            cfg.velocidad = Number.isFinite(vel) ? Math.min(2.6, Math.max(0.5, vel)) : POR_DEFECTO.velocidad;
            if (typeof cfg.nicksExtra !== 'string') cfg.nicksExtra = '';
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

    function aplicarVariables(cfg) {
        const raiz = document.documentElement;
        raiz.dataset.wfActivo = activo ? '1' : '0';
        raiz.dataset.wfEfecto = cfg.efecto;
        raiz.dataset.wfTop1Efecto = cfg.efectoTop1;
        raiz.style.setProperty('--wf-top1', cfg.top1);
        raiz.style.setProperty('--wf-top25', cfg.top25);
        raiz.style.setProperty('--wf-top610', cfg.top610);
        raiz.style.setProperty('--wf-party', cfg.party);
        raiz.style.setProperty('--wf-duracion', `${cfg.velocidad}s`);
    }

    aplicarVariables(config);

    const SVG_COMETAS = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='60' viewBox='0 0 160 60'><defs><linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%23ffffff' stop-opacity='0'/><stop offset='100%' stop-color='%23ffffff' stop-opacity='0.88'/></linearGradient></defs><polygon points='8,7 48,20 46,23' fill='url(%23g)'/><circle cx='47' cy='21.5' r='1.8' fill='%23ffffff'/><polygon points='82,5 122,19 120,21.5' fill='url(%23g)'/><circle cx='121' cy='20.2' r='1.6' fill='%23ffffff'/><polygon points='30,35 78,51 75.5,53.5' fill='url(%23g)'/><circle cx='77' cy='52.2' r='2' fill='%23ffffff'/></svg>")`;

    const ESTILOS_CSS = `
        @keyframes wfPulso {
            0%, 100% { opacity: 1; }
            50%      { opacity: 0.48; }
        }

        @keyframes wfDestello {
            0%        { transform: translate3d(-140%, 0, 0) skewX(-20deg); }
            60%, 100% { transform: translate3d(260%, 0, 0) skewX(-20deg); }
        }

        @keyframes wfRespiracion {
            0%, 100% { opacity: 0.14; }
            50%      { opacity: 1; }
        }

        @keyframes wfEscaner {
            0%, 100% { opacity: 0.42; transform: scale3d(0.32, 1, 1); }
            50%      { opacity: 0.96; transform: scale3d(1, 1, 1); }
        }

        @keyframes wfBarrido {
            0%        { transform: translate3d(-110%, 0, 0); }
            68%, 100% { transform: translate3d(200%, 0, 0); }
        }

        @keyframes wfCorona {
            0%        { transform: translate3d(-110%, 0, 0); }
            72%, 100% { transform: translate3d(160%, 0, 0); }
        }

        @keyframes wfBaliza {
            0%   { transform: scale3d(0.45, 0.45, 1); opacity: 0.95; }
            80%  { transform: scale3d(1.85, 1.85, 1); opacity: 0; }
            100% { transform: scale3d(1.85, 1.85, 1); opacity: 0; }
        }

        @keyframes wfSpotlight {
            0%   { transform: translate3d(-42%, 0, 0); opacity: 0.30; }
            50%  { transform: translate3d(0%, 0, 0); opacity: 0.88; }
            100% { transform: translate3d(42%, 0, 0); opacity: 0.30; }
        }

        @keyframes wfCometasVeloz {
            0%   { transform: translate3d(-160px, -60px, 0); }
            100% { transform: translate3d(0, 0, 0); }
        }

        @keyframes wfLatidoCorazon {
            0%   { transform: scale3d(1, 1, 1); }
            14%  { transform: scale3d(1.09, 1.09, 1); }
            28%  { transform: scale3d(1, 1, 1); }
            42%  { transform: scale3d(1.06, 1.06, 1); }
            70%  { transform: scale3d(1, 1, 1); }
            100% { transform: scale3d(1, 1, 1); }
        }

        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top,
        #wf-panel-colores .wf-fila-top {
            border-radius: 4px !important;
            padding: 2px 7px !important;
            font-weight: 700 !important;
        }

        html[data-wf-activo="1"]:is([data-wf-efecto="destello"], [data-wf-efecto="respiracion"], [data-wf-efecto="escaner"], [data-wf-efecto="barrido"]) :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top,
        html:is([data-wf-efecto="destello"], [data-wf-efecto="respiracion"], [data-wf-efecto="escaner"], [data-wf-efecto="barrido"]) #wf-panel-colores .wf-fila-top {
            position: relative !important;
            overflow: hidden !important;
            isolation: isolate !important;
        }

        /* Efectos generales (::after) */
        html[data-wf-activo="1"][data-wf-efecto="pulso"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top,
        html[data-wf-efecto="pulso"] #wf-panel-colores .wf-fila-top {
            will-change: opacity;
            animation: wfPulso var(--wf-duracion, 1.25s) ease-in-out infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="destello"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top::after,
        html[data-wf-efecto="destello"] #wf-panel-colores .wf-fila-top::after {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 55% !important;
            height: 100% !important;
            background: linear-gradient(105deg, transparent 10%, rgba(255, 255, 255, 0.50) 50%, transparent 90%) !important;
            z-index: 2;
            will-change: transform;
            pointer-events: none !important;
            animation: wfDestello calc(var(--wf-duracion, 1.25s) * 1.1) ease-in-out infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="respiracion"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top::after,
        html[data-wf-efecto="respiracion"] #wf-panel-colores .wf-fila-top::after {
            content: "" !important;
            position: absolute !important;
            inset: 0 !important;
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-fila-color) 42%, transparent) 0%, color-mix(in srgb, var(--wf-fila-color) 12%, transparent) 72%, transparent 100%) !important;
            z-index: -1;
            will-change: opacity;
            pointer-events: none !important;
            animation: wfRespiracion calc(var(--wf-duracion, 1.25s) * 1.35) cubic-bezier(0.4, 0, 0.2, 1) infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="escaner"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top::after,
        html[data-wf-efecto="escaner"] #wf-panel-colores .wf-fila-top::after {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 30% !important;
            height: 100% !important;
            transform-origin: left center !important;
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-fila-color) 62%, #ffffff) 0%, color-mix(in srgb, var(--wf-fila-color) 32%, transparent) 16%, transparent 100%) !important;
            z-index: -1;
            will-change: transform, opacity;
            pointer-events: none !important;
            animation: wfEscaner calc(var(--wf-duracion, 1.25s) * 1.15) cubic-bezier(0.4, 0, 0.2, 1) infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="barrido"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top::after,
        html[data-wf-efecto="barrido"] #wf-panel-colores .wf-fila-top::after {
            content: "" !important;
            position: absolute !important;
            bottom: 0 !important;
            left: 0 !important;
            width: 55% !important;
            height: 2px !important;
            background: linear-gradient(90deg, transparent 0%, var(--wf-fila-color) 32%, #ffffff 50%, var(--wf-fila-color) 68%, transparent 100%) !important;
            z-index: 2;
            will-change: transform;
            pointer-events: none !important;
            animation: wfBarrido var(--wf-duracion, 1.25s) ease-in-out infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="fijo"] :is(#leaderboard-panel, .wf-tabla-top) .wf-fila-top,
        html[data-wf-efecto="fijo"] #wf-panel-colores .wf-fila-top {
            animation: none !important;
            opacity: 1 !important;
            border-left-width: 4px !important;
        }

        /* Base reforzada para Top 1 */
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1,
        #wf-panel-colores .wf-top1 {
            --wf-fila-color: var(--wf-top1);
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top1) 46%, transparent) 0%, color-mix(in srgb, var(--wf-top1) 14%, transparent) 100%) !important;
            border-left: 4px solid var(--wf-top1) !important;
            box-shadow: inset 0 0 12px color-mix(in srgb, var(--wf-top1) 34%, transparent) !important;
        }
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1:not([data-wf-sondeo]),
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1:not([data-wf-sondeo]) *,
        #wf-panel-colores .wf-top1,
        #wf-panel-colores .wf-top1 * {
            color: color-mix(in srgb, var(--wf-top1) 25%, #ffffff) !important;
            text-shadow: 0 0 7px var(--wf-top1), 0 0 14px var(--wf-top1) !important;
        }

        html[data-wf-activo="1"]:not([data-wf-top1-efecto="ninguno"]) :is(#leaderboard-panel, .wf-tabla-top) .wf-top1,
        html:not([data-wf-top1-efecto="ninguno"]) #wf-panel-colores .wf-top1 {
            position: relative !important;
            overflow: hidden !important;
            isolation: isolate !important;
        }

        /* Efectos exclusivos Top 1 (::before) */
        /* 1. Haz doble */
        html[data-wf-activo="1"][data-wf-top1-efecto="corona"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1,
        html[data-wf-top1-efecto="corona"] #wf-panel-colores .wf-top1 {
            border-top: 1px solid color-mix(in srgb, var(--wf-top1) 28%, transparent) !important;
            border-bottom: 1px solid color-mix(in srgb, var(--wf-top1) 28%, transparent) !important;
        }
        html[data-wf-activo="1"][data-wf-top1-efecto="corona"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1::before,
        html[data-wf-top1-efecto="corona"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 70% !important;
            height: 100% !important;
            background-image:
                linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--wf-top1) 70%, #ffffff) 40%, #ffffff 50%, color-mix(in srgb, var(--wf-top1) 70%, #ffffff) 60%, transparent 100%),
                linear-gradient(90deg, transparent 0%, var(--wf-top1) 40%, #ffffff 50%, var(--wf-top1) 60%, transparent 100%) !important;
            background-position: top center, bottom center !important;
            background-size: 100% 2px, 100% 2px !important;
            background-repeat: no-repeat !important;
            z-index: 2;
            will-change: transform;
            pointer-events: none !important;
            animation: wfCorona var(--wf-duracion, 1.25s) ease-in-out infinite !important;
        }

        /* 2. Baliza */
        html[data-wf-activo="1"][data-wf-top1-efecto="baliza"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1,
        html[data-wf-top1-efecto="baliza"] #wf-panel-colores .wf-top1 {
            padding-right: 24px !important;
            background:
                radial-gradient(circle at calc(100% - 12px) 50%, #ffffff 0 2px, var(--wf-top1) 2.4px 3.5px, transparent 4px),
                linear-gradient(90deg, color-mix(in srgb, var(--wf-top1) 46%, transparent) 0%, color-mix(in srgb, var(--wf-top1) 14%, transparent) 100%) !important;
        }
        html[data-wf-activo="1"][data-wf-top1-efecto="baliza"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1::before,
        html[data-wf-top1-efecto="baliza"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            right: 6px !important;
            top: 50% !important;
            margin-top: -6px !important;
            width: 12px !important;
            height: 12px !important;
            border-radius: 50% !important;
            border: 1.5px solid var(--wf-top1) !important;
            box-sizing: border-box !important;
            z-index: 1;
            will-change: transform, opacity;
            pointer-events: none !important;
            animation: wfBaliza calc(var(--wf-duracion, 1.25s) * 0.95) cubic-bezier(0.22, 1, 0.36, 1) infinite !important;
        }

        /* 3. Foco */
        html[data-wf-activo="1"][data-wf-top1-efecto="spotlight"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1::before,
        html[data-wf-top1-efecto="spotlight"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            top: -40% !important;
            left: 0 !important;
            width: 100% !important;
            height: 180% !important;
            background: radial-gradient(ellipse 36% 62% at 50% 50%, color-mix(in srgb, var(--wf-top1) 52%, #ffffff) 0%, color-mix(in srgb, var(--wf-top1) 24%, transparent) 48%, transparent 78%) !important;
            z-index: -1;
            will-change: transform, opacity;
            pointer-events: none !important;
            animation: wfSpotlight calc(var(--wf-duracion, 1.25s) * 1.3) ease-in-out infinite alternate !important;
        }

        /* 4. Figuras de cometas */
        html[data-wf-activo="1"][data-wf-top1-efecto="cometas"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1::before,
        html[data-wf-top1-efecto="cometas"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: calc(100% + 160px) !important;
            height: calc(100% + 60px) !important;
            background-image: ${SVG_COMETAS} !important;
            background-size: 160px 60px !important;
            background-repeat: repeat !important;
            z-index: -1;
            will-change: transform;
            pointer-events: none !important;
            animation: wfCometasVeloz calc(var(--wf-duracion, 1.25s) * 0.85) linear infinite !important;
        }

        /* 5. Latido en letras */
        html[data-wf-activo="1"][data-wf-top1-efecto="letras"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top1 .wf-texto-animado,
        html[data-wf-top1-efecto="letras"] #wf-panel-colores .wf-top1 .wf-texto-animado {
            display: inline-block !important;
            transform-origin: left center !important;
            will-change: transform;
            animation: wfLatidoCorazon calc(var(--wf-duracion, 1.25s) * 0.82) ease-in-out infinite !important;
        }

        /* Rangos Top 2 al 10 y Party */
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top2-5,
        #wf-panel-colores .wf-top2-5 {
            --wf-fila-color: var(--wf-top25);
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top25) 30%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-top25) !important;
        }
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top2-5:not([data-wf-sondeo]),
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top2-5:not([data-wf-sondeo]) *,
        #wf-panel-colores .wf-top2-5 {
            color: color-mix(in srgb, var(--wf-top25) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-top25), 0 0 13px var(--wf-top25) !important;
        }

        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top6-10,
        #wf-panel-colores .wf-top6-10 {
            --wf-fila-color: var(--wf-top610);
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top610) 28%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-top610) !important;
        }
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top6-10:not([data-wf-sondeo]),
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-top6-10:not([data-wf-sondeo]) *,
        #wf-panel-colores .wf-top6-10 {
            color: color-mix(in srgb, var(--wf-top610) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-top610), 0 0 12px var(--wf-top610) !important;
        }

        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-party,
        #wf-panel-colores .wf-party {
            --wf-fila-color: var(--wf-party);
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-party) 30%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-party) !important;
        }
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-party:not([data-wf-sondeo]),
        html[data-wf-activo="1"] :is(#leaderboard-panel, .wf-tabla-top) .wf-party:not([data-wf-sondeo]) *,
        #wf-panel-colores .wf-party {
            color: color-mix(in srgb, var(--wf-party) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-party), 0 0 13px var(--wf-party) !important;
        }

        /* Aviso discreto de estado (estética mate Warfre!) */
        #wf-aviso-estado {
            position: fixed;
            bottom: 18px;
            left: 50%;
            transform: translate3d(-50%, 6px, 0);
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 6px 13px;
            background: #0b0b0c;
            border: 1px solid #27272c;
            border-radius: 999px;
            box-shadow: 0 8px 22px rgba(0, 0, 0, 0.55);
            color: #f4f4f5;
            font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 11.5px;
            font-weight: 600;
            letter-spacing: 0.2px;
            pointer-events: none;
            user-select: none;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.16s ease, transform 0.16s ease, visibility 0.16s ease;
            z-index: 999998;
        }
        #wf-aviso-estado.wf-visible {
            opacity: 1;
            visibility: visible;
            transform: translate3d(-50%, 0, 0);
        }
        #wf-aviso-estado .wf-punto {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #22c55e;
        }
        #wf-aviso-estado.wf-apagado .wf-punto {
            background: #ef4444;
        }

        /* Botón en #main-center */
        html[data-wf-activo="0"] #wf-btn-abrir {
            display: none !important;
        }
        #wf-btn-abrir {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            width: calc(100% - 16px);
            margin: 8px auto 2px auto;
            padding: 7px 10px;
            background: #0b0b0c;
            background-image: none;
            color: #f4f4f5;
            border: 1px solid #2b2b31;
            border-radius: 7px;
            font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 11.5px;
            font-weight: 600;
            letter-spacing: 0.3px;
            cursor: pointer;
            transition: background 0.14s ease, border-color 0.14s ease;
        }
        #wf-btn-abrir:hover {
            background: #17171b;
            border-color: #52525b;
        }
        #wf-btn-abrir .wf-btn-dot {
            width: 6px;
            height: 6px;
            border-radius: 2px;
            background: #f4f4f5;
        }
        #wf-btn-abrir .wf-btn-key {
            margin-left: auto;
            padding: 1px 5px;
            font-size: 10px;
            font-weight: 700;
            color: #a1a1aa;
            background: #18181c;
            border: 1px solid #2a2a30;
            border-radius: 4px;
        }

        /* Menú F10: estética mate industrial Warfre! (sin backdrop-filter) */
        #wf-panel-colores {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate3d(-50%, -50%, 0);
            width: 356px;
            padding: 14px 16px 13px 16px;
            background: #0b0b0c;
            border: 1px solid #27272c;
            border-radius: 10px;
            box-shadow: 0 20px 46px rgba(0, 0, 0, 0.72);
            color: #f4f4f5;
            font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 12px;
            line-height: 1.35;
            z-index: 999999;
            display: none;
            user-select: none;
            box-sizing: border-box;
            pointer-events: auto !important;
        }
        #wf-panel-colores *,
        #wf-panel-colores *::before,
        #wf-panel-colores *::after {
            box-sizing: border-box;
        }

        #wf-panel-colores .wf-cabecera {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-bottom: 11px;
            margin-bottom: 11px;
            border-bottom: 1px solid #1f1f24;
        }
        #wf-panel-colores .wf-marca-wrap {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        #wf-panel-colores .wf-badge-marca {
            display: inline-flex;
            align-items: center;
            padding: 2px 6px;
            border-radius: 4px;
            background: #f4f4f5;
            color: #0b0b0c;
            font-size: 9.5px;
            font-weight: 800;
            letter-spacing: 0.7px;
            line-height: 1.2;
        }
        #wf-panel-colores .wf-titulo {
            font-size: 12.5px;
            font-weight: 800;
            letter-spacing: 0.5px;
            color: #f4f4f5;
            white-space: nowrap;
        }
        #wf-panel-colores .wf-version {
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 10px;
            color: #71717a;
            margin-left: 1px;
        }
        #wf-panel-colores .wf-cerrar {
            appearance: none !important;
            -webkit-appearance: none !important;
            width: 24px;
            height: 24px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: #141418 !important;
            background-image: none !important;
            border: 1px solid #26262b !important;
            border-radius: 6px !important;
            color: #a1a1aa !important;
            font-size: 13px !important;
            line-height: 1 !important;
            cursor: pointer !important;
            pointer-events: auto !important;
            padding: 0 !important;
            transition: color 0.12s ease, border-color 0.12s ease, background 0.12s ease;
        }
        #wf-panel-colores .wf-cerrar:hover {
            color: #f4f4f5 !important;
            border-color: #3f3f46 !important;
            background: #1c1c21 !important;
        }

        #wf-panel-colores .wf-vista-previa {
            padding: 8px 9px;
            margin-bottom: 12px;
            background: #101013;
            border: 1px solid #202026;
            border-radius: 7px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            font-size: 11.5px;
        }

        #wf-panel-colores .wf-seccion {
            margin-bottom: 11px;
        }
        #wf-panel-colores .wf-seccion-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 6px;
        }
        #wf-panel-colores .wf-etiqueta {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.75px;
            color: #8b8b96;
            text-transform: uppercase;
        }
        #wf-panel-colores .wf-meta {
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 10px;
            color: #a1a1aa;
        }

        #wf-panel-colores .wf-chips {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
        }
        #wf-panel-colores .wf-chip {
            appearance: none !important;
            -webkit-appearance: none !important;
            padding: 6px 4px !important;
            margin: 0 !important;
            border-radius: 6px !important;
            border: 1px solid #25252b !important;
            background: #131317 !important;
            background-image: none !important;
            color: #b4b4bd !important;
            font-family: inherit !important;
            font-size: 11px !important;
            font-weight: 600 !important;
            line-height: 1.2 !important;
            text-align: center !important;
            cursor: pointer !important;
            pointer-events: auto !important;
            touch-action: manipulation;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            box-shadow: none !important;
            outline: none !important;
            transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
        }
        #wf-panel-colores .wf-chip:hover {
            border-color: #3f3f46 !important;
            color: #f4f4f5 !important;
            background: #1a1a1f !important;
        }
        #wf-panel-colores .wf-chip.wf-activo {
            background: #f4f4f5 !important;
            color: #0b0b0c !important;
            border-color: #f4f4f5 !important;
            font-weight: 700 !important;
        }

        #wf-panel-colores .wf-swatches {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 6px;
            margin-bottom: 10px;
        }
        #wf-panel-colores .wf-swatch-card {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            padding: 6px 5px 5px 5px;
            background: #131317;
            border: 1px solid #25252b;
            border-radius: 6px;
            cursor: pointer;
            pointer-events: auto !important;
            transition: border-color 0.12s ease;
        }
        #wf-panel-colores .wf-swatch-card:hover {
            border-color: #46464f;
        }
        #wf-panel-colores input[type="color"] {
            width: 100%;
            height: 20px;
            padding: 0;
            border: 1px solid rgba(255, 255, 255, 0.18);
            border-radius: 4px;
            background: transparent;
            cursor: pointer !important;
            pointer-events: auto !important;
        }
        #wf-panel-colores input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
        #wf-panel-colores input[type="color"]::-webkit-color-swatch { border: none; border-radius: 3px; }
        #wf-panel-colores input[type="color"]::-moz-color-swatch { border: none; border-radius: 3px; }
        #wf-panel-colores .wf-swatch-lbl {
            font-size: 9.5px;
            font-weight: 700;
            letter-spacing: 0.4px;
            color: #a1a1aa;
            text-transform: uppercase;
        }

        #wf-panel-colores .wf-control-vel {
            padding: 7px 9px 6px 9px;
            background: #131317;
            border: 1px solid #25252b;
            border-radius: 6px;
            transition: opacity 0.14s ease;
        }
        #wf-panel-colores .wf-control-vel.wf-inactivo {
            opacity: 0.52;
        }
        #wf-panel-colores input[type="range"] {
            -webkit-appearance: none;
            appearance: none;
            display: block;
            width: 100%;
            height: 4px;
            margin: 6px 0 3px 0;
            background: #2b2b33;
            border-radius: 999px;
            outline: none;
            cursor: pointer !important;
            pointer-events: auto !important;
        }
        #wf-panel-colores input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #f4f4f5;
            border: 2px solid #0b0b0c;
            box-shadow: 0 0 0 1px #52525b;
            cursor: pointer !important;
        }
        #wf-panel-colores input[type="range"]::-moz-range-thumb {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #f4f4f5;
            border: 2px solid #0b0b0c;
            box-shadow: 0 0 0 1px #52525b;
            cursor: pointer !important;
        }

        #wf-panel-colores input[type="text"] {
            width: 100%;
            padding: 7px 9px;
            background: #131317;
            color: #f4f4f5;
            border: 1px solid #27272c;
            border-radius: 6px;
            font-size: 11.5px;
            outline: none;
            user-select: text;
            pointer-events: auto !important;
            cursor: text !important;
            transition: border-color 0.12s ease;
        }
        #wf-panel-colores input[type="text"]:focus {
            border-color: #6b6b76;
        }
        #wf-panel-colores input[type="text"]::placeholder {
            color: #5c5c66;
        }

        #wf-panel-colores .wf-botones {
            display: flex;
            gap: 7px;
            margin-top: 12px;
        }
        #wf-panel-colores .wf-btn {
            appearance: none !important;
            -webkit-appearance: none !important;
            flex: 1;
            padding: 7px 10px !important;
            margin: 0 !important;
            border-radius: 6px !important;
            border: 1px solid #2a2a31 !important;
            background: #15151a !important;
            background-image: none !important;
            color: #e4e4e7 !important;
            font-family: inherit !important;
            font-size: 11.5px !important;
            font-weight: 600 !important;
            line-height: 1.2 !important;
            cursor: pointer !important;
            pointer-events: auto !important;
            touch-action: manipulation;
            box-shadow: none !important;
            transition: background 0.12s ease, border-color 0.12s ease;
        }
        #wf-panel-colores .wf-btn:hover {
            background: #1e1e24 !important;
            border-color: #3f3f46 !important;
        }
        #wf-panel-colores .wf-btn-principal {
            background: #f4f4f5 !important;
            border-color: #f4f4f5 !important;
            color: #0b0b0c !important;
            font-weight: 700 !important;
        }
        #wf-panel-colores .wf-btn-principal:hover {
            background: #ffffff !important;
            border-color: #ffffff !important;
        }

        #wf-panel-colores .wf-pie {
            margin-top: 10px;
            padding-top: 9px;
            border-top: 1px solid #1d1d22;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 10px;
            color: #71717a;
        }
        #wf-panel-colores .wf-pie a {
            color: #e4e4e7;
            text-decoration: none;
            font-weight: 600;
        }
        #wf-panel-colores .wf-pie a:hover {
            text-decoration: underline;
        }
    `;

    const CLASES_RANGOS = ['wf-fila-top', 'wf-top1', 'wf-top2-5', 'wf-top6-10', 'wf-party'];
    const TEXTOS_UI_PERFIL = /^(level|xp|profile|social|shop|logout|login|register|advertisement|guest|account|stats|servers|settings|skins|party|friends|coins|tokens|ffa|teams|experimental|instant|mega|ultra|camlan)\b/i;

    const hojaEstilo = document.createElement('style');
    hojaEstilo.id = 'wf-top10-estilos';
    hojaEstilo.textContent = ESTILOS_CSS;
    document.head.appendChild(hojaEstilo);

    const avisoEstado = document.createElement('div');
    avisoEstado.id = 'wf-aviso-estado';
    avisoEstado.innerHTML = '<span class="wf-punto"></span><span id="wf-aviso-texto"></span>';
    document.body.appendChild(avisoEstado);

    const textoAviso = avisoEstado.querySelector('#wf-aviso-texto');
    let temporizadorAviso = null;

    function mostrarAvisoEstado(estaActivo) {
        textoAviso.textContent = `${NOMBRE_SCRIPT}: ${estaActivo ? 'Activado' : 'Desactivado'}`;
        avisoEstado.classList.toggle('wf-apagado', !estaActivo);
        avisoEstado.classList.add('wf-visible');

        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => {
            avisoEstado.classList.remove('wf-visible');
        }, 1600);
    }

    function renderChips(lista, attr) {
        return lista
            .map((item) => `<button type="button" class="wf-chip" ${attr}="${item.id}">${item.label}</button>`)
            .join('');
    }

    const panel = document.createElement('div');
    panel.id = 'wf-panel-colores';
    panel.innerHTML = `
        <div class="wf-cabecera">
            <div class="wf-marca-wrap">
                <span class="wf-badge-marca">WARFRE!</span>
                <span class="wf-titulo">TOP 10 ANIMADO</span>
                <span class="wf-version">${VERSION_SCRIPT}</span>
            </div>
            <button type="button" class="wf-cerrar" id="wf-btn-cerrar" title="Cerrar (F10)">×</button>
        </div>

        <div class="wf-vista-previa">
            <div class="wf-fila-top wf-top1"><span class="wf-texto-animado">1. Warfre! · Top 1</span></div>
            <div class="wf-fila-top wf-top2-5">3. Warfre! · Top 2–5</div>
            <div class="wf-fila-top wf-top6-10">8. Warfre! · Top 6–10</div>
            <div class="wf-fila-top wf-party">4. Compañero · Party</div>
        </div>

        <div class="wf-seccion">
            <div class="wf-seccion-top">
                <span class="wf-etiqueta">Efecto general</span>
                <span class="wf-meta" id="wf-label-efecto"></span>
            </div>
            <div class="wf-chips">${renderChips(EFECTOS_GENERALES, 'data-wf-efecto')}</div>
        </div>

        <div class="wf-seccion">
            <div class="wf-seccion-top">
                <span class="wf-etiqueta">Exclusivo Top 1</span>
                <span class="wf-meta" id="wf-label-top1"></span>
            </div>
            <div class="wf-chips">${renderChips(EFECTOS_TOP1, 'data-wf-top1')}</div>
        </div>

        <div class="wf-seccion">
            <div class="wf-seccion-top">
                <span class="wf-etiqueta">Colores y ritmo</span>
            </div>
            <div class="wf-swatches">
                <label class="wf-swatch-card" title="Color Puesto #1">
                    <input type="color" id="wf-color-top1" value="${config.top1}">
                    <span class="wf-swatch-lbl">#1</span>
                </label>
                <label class="wf-swatch-card" title="Color Puestos 2 al 5">
                    <input type="color" id="wf-color-top25" value="${config.top25}">
                    <span class="wf-swatch-lbl">2–5</span>
                </label>
                <label class="wf-swatch-card" title="Color Puestos 6 al 10">
                    <input type="color" id="wf-color-top610" value="${config.top610}">
                    <span class="wf-swatch-lbl">6–10</span>
                </label>
                <label class="wf-swatch-card" title="Color Compañeros de Party">
                    <input type="color" id="wf-color-party" value="${config.party}">
                    <span class="wf-swatch-lbl">Party</span>
                </label>
            </div>
            <div class="wf-control-vel" id="wf-fila-velocidad">
                <div class="wf-seccion-top" style="margin-bottom: 0;">
                    <span class="wf-etiqueta">Velocidad</span>
                    <span class="wf-meta" id="wf-texto-velocidad"></span>
                </div>
                <input type="range" id="wf-rango-velocidad" min="0.5" max="2.6" step="0.05" value="${config.velocidad}">
            </div>
        </div>

        <div class="wf-seccion" style="margin-bottom: 0;">
            <div class="wf-seccion-top">
                <span class="wf-etiqueta">Nicks / Multibox</span>
                <span class="wf-meta" id="wf-contador-nicks">0 activos</span>
            </div>
            <input type="text" id="wf-nicks-extra" placeholder="Ej: BGS Warfre!, Nick2" autocomplete="off" spellcheck="false">
        </div>

        <div class="wf-botones">
            <button type="button" class="wf-btn" id="wf-btn-restaurar">Restaurar</button>
            <button type="button" class="wf-btn wf-btn-principal" id="wf-btn-listo">Listo [F10]</button>
        </div>

        <div class="wf-pie">
            <span><a href="https://www.youtube.com/@warfrecraft" target="_blank" rel="noopener">Warfre!</a> · México</span>
            <span>F9: ON/OFF · F10: Menú</span>
        </div>
    `;
    document.body.appendChild(panel);

    const selTop1 = panel.querySelector('#wf-color-top1');
    const selTop25 = panel.querySelector('#wf-color-top25');
    const selTop610 = panel.querySelector('#wf-color-top610');
    const selParty = panel.querySelector('#wf-color-party');
    const selVelocidad = panel.querySelector('#wf-rango-velocidad');
    const inpNicksExtra = panel.querySelector('#wf-nicks-extra');
    const filaVelocidad = panel.querySelector('#wf-fila-velocidad');
    const textoVelocidad = panel.querySelector('#wf-texto-velocidad');
    const labelEfecto = panel.querySelector('#wf-label-efecto');
    const labelTop1 = panel.querySelector('#wf-label-top1');
    const contadorNicks = panel.querySelector('#wf-contador-nicks');
    const chipsEfecto = panel.querySelectorAll('.wf-chip[data-wf-efecto]');
    const chipsTop1 = panel.querySelectorAll('.wf-chip[data-wf-top1]');

    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu'].forEach((ev) => {
        panel.addEventListener(ev, (e) => e.stopPropagation());
    });
    ['keydown', 'keyup', 'keypress'].forEach((ev) => {
        panel.addEventListener(ev, (e) => {
            if (e.key !== 'Escape' && e.key !== 'F9' && e.key !== 'F10') {
                e.stopPropagation();
            }
        });
    });

    function limpiarTexto(valor) {
        return (valor || '').replace(REGEX_INVISIBLES, ' ').replace(/\s+/g, ' ').trim();
    }

    function obtenerMenuCentro() {
        const candidatos = document.querySelectorAll('#main-center, .main-center');
        for (const el of candidatos) {
            if (el.getClientRects().length > 0) return el;
        }
        return candidatos[0] || null;
    }

    function obtenerTablaTop() {
        const directos = document.querySelectorAll('#leaderboard-panel');
        for (const el of directos) {
            if (el.getClientRects().length > 0) return el;
        }
        if (directos[0]) return directos[0];

        const respaldo = document.querySelectorAll('#leaderboard, .leaderboard-panel, [id*="leaderboard" i]');
        for (const el of respaldo) {
            if (el.id.startsWith('wf-') || panel.contains(el)) continue;
            const txt = limpiarTexto(el.textContent);
            if (el.getClientRects().length > 0 && /(?:^|\s)(10|[1-9])(?:[\.\):-]\s*|\s+)\S/.test(txt)) {
                return el;
            }
        }
        return null;
    }

    function actualizarControlVelocidad() {
        const sinAnimacion = config.efecto === 'fijo' && config.efectoTop1 === 'ninguno';
        filaVelocidad.classList.toggle('wf-inactivo', sinAnimacion);
        const txtVel = `${config.velocidad.toFixed(2).replace(/\.00$/, '')}s`;
        textoVelocidad.textContent = sinAnimacion ? `Inactivo · ${txtVel}` : txtVel;
    }

    function actualizarContadorNicks() {
        const total = obtenerMisNombres().length;
        contadorNicks.textContent = total === 1 ? '1 activo' : `${total} activos`;
    }

    function sincronizarUIPanel() {
        selTop1.value = config.top1;
        selTop25.value = config.top25;
        selTop610.value = config.top610;
        selParty.value = config.party;
        selVelocidad.value = String(config.velocidad);
        if (inpNicksExtra.value !== config.nicksExtra) {
            inpNicksExtra.value = config.nicksExtra;
        }
        labelEfecto.textContent = MAPA_EFECTO_GENERAL[config.efecto] || '';
        labelTop1.textContent = MAPA_EFECTO_TOP1[config.efectoTop1] || '';
        chipsEfecto.forEach((chip) => {
            chip.classList.toggle('wf-activo', chip.getAttribute('data-wf-efecto') === config.efecto);
        });
        chipsTop1.forEach((chip) => {
            chip.classList.toggle('wf-activo', chip.getAttribute('data-wf-top1') === config.efectoTop1);
        });
        actualizarControlVelocidad();
        actualizarContadorNicks();
    }

    function aplicarConfig() {
        aplicarVariables(config);
        guardarConfig(config);
        const tabla = obtenerTablaTop();
        if (tabla) {
            tabla.classList.add('wf-tabla-top');
            actualizarTablaTop(tabla);
        }
    }

    function sincronizarCambios() {
        config.top1 = validarHex(selTop1.value, POR_DEFECTO.top1);
        config.top25 = validarHex(selTop25.value, POR_DEFECTO.top25);
        config.top610 = validarHex(selTop610.value, POR_DEFECTO.top610);
        config.party = validarHex(selParty.value, POR_DEFECTO.party);
        config.velocidad = Math.min(2.6, Math.max(0.5, parseFloat(selVelocidad.value) || POR_DEFECTO.velocidad));
        config.nicksExtra = inpNicksExtra.value;
        actualizarControlVelocidad();
        actualizarContadorNicks();
        aplicarConfig();
    }

    function alternarPanel(mostrar) {
        if (!activo) {
            panel.style.display = 'none';
            return;
        }
        const visible = typeof mostrar === 'boolean' ? mostrar : panel.style.display !== 'block';
        if (visible) {
            sincronizarUIPanel();
        }
        panel.style.display = visible ? 'block' : 'none';
    }

    chipsEfecto.forEach((chip) => {
        chip.addEventListener('click', (e) => {
            e.stopPropagation();
            config.efecto = chip.getAttribute('data-wf-efecto');
            sincronizarUIPanel();
            aplicarConfig();
        });
    });

    chipsTop1.forEach((chip) => {
        chip.addEventListener('click', (e) => {
            e.stopPropagation();
            config.efectoTop1 = chip.getAttribute('data-wf-top1');
            sincronizarUIPanel();
            aplicarConfig();
        });
    });

    [selTop1, selTop25, selTop610, selParty, selVelocidad, inpNicksExtra].forEach((control) => {
        control.addEventListener('input', sincronizarCambios);
        control.addEventListener('change', sincronizarCambios);
    });

    panel.querySelector('#wf-btn-restaurar').addEventListener('click', (e) => {
        e.stopPropagation();
        config = { ...POR_DEFECTO };
        sincronizarUIPanel();
        aplicarConfig();
    });

    panel.querySelector('#wf-btn-cerrar').addEventListener('click', (e) => {
        e.stopPropagation();
        alternarPanel(false);
    });

    panel.querySelector('#wf-btn-listo').addEventListener('click', (e) => {
        e.stopPropagation();
        alternarPanel(false);
    });

    sincronizarUIPanel();

    window.addEventListener('storage', (e) => {
        if (e.key === CLAVE_GUARDADO) {
            config = cargarConfig();
            sincronizarUIPanel();
            aplicarVariables(config);
            const tabla = obtenerTablaTop();
            if (tabla) {
                tabla.classList.add('wf-tabla-top');
                actualizarTablaTop(tabla);
            }
        }
    });

    function agregarBotonMenu() {
        const menuCentro = obtenerMenuCentro();
        if (!menuCentro) return;

        const existente = document.getElementById('wf-btn-abrir');
        if (existente) {
            if (menuCentro.contains(existente)) return;
            existente.remove();
        }

        const boton = document.createElement('button');
        boton.id = 'wf-btn-abrir';
        boton.type = 'button';
        boton.innerHTML = '<span class="wf-btn-dot"></span><span>Top 10 Animado</span><span class="wf-btn-key">F10</span>';
        boton.addEventListener('click', (e) => {
            e.stopPropagation();
            alternarPanel();
        });
        menuCentro.appendChild(boton);
    }

    function obtenerMisNombres() {
        const nombres = new Set();

        document.querySelectorAll('#name-box, #main-center input[type="text"], input[id*="name" i], input[placeholder*="name" i], input[placeholder*="nick" i]').forEach((caja) => {
            if (caja.id === 'wf-nicks-extra') return;
            const val = limpiarTexto(caja.value).toLowerCase();
            if (val.length >= 2) nombres.add(val);
        });

        const panelIzquierdo = document.querySelector('#main-left');
        if (panelIzquierdo) {
            panelIzquierdo.querySelectorAll('div, span, p, h1, h2, h3, h4, b, strong').forEach((el) => {
                if (el.closest('button, input, select')) return;
                const txt = limpiarTexto(el.textContent);
                if (
                    txt.length >= 2 &&
                    txt.length <= 34 &&
                    !TEXTOS_UI_PERFIL.test(txt) &&
                    !/\d+\s*\/\s*\d+/.test(txt) &&
                    !/^\d+([.,]\d+)?$/.test(txt)
                ) {
                    nombres.add(txt.toLowerCase());
                    const sinTag = txt.replace(/\s*\[[^\]]+\]\s*$/, '').trim().toLowerCase();
                    if (sinTag.length >= 2) nombres.add(sinTag);
                }
            });
        }

        if (config.nicksExtra) {
            config.nicksExtra.split(',').forEach((parte) => {
                const limpio = limpiarTexto(parte).toLowerCase();
                if (limpio.length >= 2) nombres.add(limpio);
            });
        }

        return Array.from(nombres);
    }

    function aplicarClasesFila(fila, claseRango) {
        if (!claseRango) {
            for (const cls of CLASES_RANGOS) {
                if (fila.classList.contains(cls)) fila.classList.remove(cls);
            }
            return false;
        }

        let cambio = false;
        if (!fila.classList.contains('wf-fila-top')) {
            fila.classList.add('wf-fila-top');
            cambio = true;
        }
        for (const cls of CLASES_RANGOS) {
            if (cls === 'wf-fila-top') continue;
            if (cls === claseRango) {
                if (!fila.classList.contains(cls)) {
                    fila.classList.add(cls);
                    cambio = true;
                }
            } else if (fila.classList.contains(cls)) {
                fila.classList.remove(cls);
                cambio = true;
            }
        }
        return cambio;
    }

    function detectarColorJuego(fila, tieneClaseWf) {
        const nodos = [fila, ...fila.querySelectorAll('*')];

        for (const nodo of nodos) {
            const inlineColor = nodo.style && nodo.style.color;
            if (!inlineColor) continue;
            const rgb = inlineColor.match(/\d+/g);
            if (rgb && rgb.length >= 3) {
                const r = Number(rgb[0]);
                const g = Number(rgb[1]);
                const b = Number(rgb[2]);
                const esNeutro = (r > 225 && g > 225 && b > 225) || (Math.abs(r - g) < 14 && Math.abs(g - b) < 14);
                if (!esNeutro) {
                    return { resaltado: true, esParty: r > g + 25 && b > g + 25 };
                }
            }
        }

        if (tieneClaseWf) fila.setAttribute('data-wf-sondeo', '1');
        try {
            for (const nodo of nodos) {
                const rgb = getComputedStyle(nodo).color.match(/\d+/g);
                if (rgb && rgb.length >= 3) {
                    const r = Number(rgb[0]);
                    const g = Number(rgb[1]);
                    const b = Number(rgb[2]);
                    const esNeutro = (r > 225 && g > 225 && b > 225) || (Math.abs(r - g) < 14 && Math.abs(g - b) < 14);
                    if (!esNeutro) {
                        return { resaltado: true, esParty: r > g + 25 && b > g + 25 };
                    }
                }
            }
        } finally {
            if (tieneClaseWf) fila.removeAttribute('data-wf-sondeo');
        }

        return { resaltado: false, esParty: false };
    }

    function sincronizarAnimaciones(el) {
        if (!el || typeof el.getAnimations !== 'function') return;
        try {
            const anims = el.getAnimations({ subtree: true });
            for (const a of anims) {
                if (a.animationName && a.animationName.startsWith('wf') && a.startTime !== 0) {
                    a.startTime = 0;
                }
            }
        } catch {}
    }

    let tablaObservada = null;
    let observadorTabla = null;
    let ultimaFirmaNombres = '';

    function actualizarTablaTop(tabla) {
        const misNombres = obtenerMisNombres();
        let mutoHijos = false;

        tabla.querySelectorAll('div, li, tr').forEach((fila) => {
            const texto = limpiarTexto(fila.textContent);
            if (!texto || texto.length > 80) {
                aplicarClasesFila(fila, null);
                return;
            }

            const coincidencia = texto.match(REGEX_FILA);
            if (!coincidencia) {
                aplicarClasesFila(fila, null);
                return;
            }

            const hijosConRango = Array.from(fila.querySelectorAll('div, li, tr')).some((h) =>
                REGEX_HIJO_RANGO.test(limpiarTexto(h.textContent))
            );
            if (hijosConRango) {
                aplicarClasesFila(fila, null);
                return;
            }

            const puesto = parseInt(coincidencia[1], 10);
            const nombreFila = coincidencia[2].trim().toLowerCase();

            const esMiNombre = misNombres.some((n) =>
                n.length >= 3 ? nombreFila.includes(n) : nombreFila === n
            );

            let resaltado = false;
            let esParty = false;

            if (!esMiNombre) {
                const tieneClaseWf = fila.classList.contains('wf-fila-top');
                const estadoColor = detectarColorJuego(fila, tieneClaseWf);
                resaltado = estadoColor.resaltado;
                esParty = estadoColor.esParty;
            }

            if (!esMiNombre && !resaltado) {
                aplicarClasesFila(fila, null);
                return;
            }

            const soyYo = esMiNombre || (resaltado && !esParty);
            const claseDestino = !soyYo
                ? 'wf-party'
                : puesto === 1
                    ? 'wf-top1'
                    : puesto <= 5
                        ? 'wf-top2-5'
                        : 'wf-top6-10';

            const cambioClase = aplicarClasesFila(fila, claseDestino);
            let envolvioTexto = false;

            if (claseDestino === 'wf-top1' && !fila.querySelector('.wf-texto-animado')) {
                const contenedorTexto = document.createElement('span');
                contenedorTexto.className = 'wf-texto-animado';
                while (fila.firstChild) {
                    contenedorTexto.appendChild(fila.firstChild);
                }
                fila.appendChild(contenedorTexto);
                envolvioTexto = true;
                mutoHijos = true;
            }

            if (cambioClase || envolvioTexto) {
                sincronizarAnimaciones(fila);
            }
        });

        if (mutoHijos && observadorTabla && tabla === tablaObservada) {
            observadorTabla.takeRecords();
        }
    }

    function iniciarObservadorTop(tabla) {
        if (tablaObservada === tabla && tabla.isConnected) return;
        if (observadorTabla) observadorTabla.disconnect();

        tablaObservada = tabla;
        tabla.classList.add('wf-tabla-top');
        ultimaFirmaNombres = obtenerMisNombres().join('|');
        actualizarTablaTop(tabla);

        observadorTabla = new MutationObserver(() => {
            if (activo) actualizarTablaTop(tabla);
        });
        observadorTabla.observe(tabla, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['style']
        });
    }

    function asegurarIntegracion() {
        agregarBotonMenu();
        const tabla = obtenerTablaTop();
        if (!tabla) return;

        if (tabla !== tablaObservada || !tablaObservada.isConnected) {
            iniciarObservadorTop(tabla);
            return;
        }

        const firmaActual = obtenerMisNombres().join('|');
        const tieneFilasEstilizadas = Boolean(tabla.querySelector('.wf-fila-top'));
        if (activo && (firmaActual !== ultimaFirmaNombres || !tieneFilasEstilizadas)) {
            ultimaFirmaNombres = firmaActual;
            actualizarTablaTop(tabla);
        }
    }

    asegurarIntegracion();
    setInterval(asegurarIntegracion, 1000);

    window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && e.key !== 'Escape' && e.key !== 'F9' && e.key !== 'F10') {
            return;
        }
        if (e.key === 'F9') {
            if (e.repeat) return;
            e.preventDefault();
            activo = !activo;
            document.documentElement.dataset.wfActivo = activo ? '1' : '0';
            if (!activo) {
                alternarPanel(false);
            } else {
                asegurarIntegracion();
                const tabla = obtenerTablaTop();
                if (tabla) actualizarTablaTop(tabla);
            }
            mostrarAvisoEstado(activo);
        } else if (e.key === 'F10') {
            if (e.repeat) return;
            e.preventDefault();
            if (activo) alternarPanel();
        } else if (e.key === 'Escape' && panel.style.display === 'block') {
            e.stopPropagation();
            alternarPanel(false);
        }
    }, true);
})();
