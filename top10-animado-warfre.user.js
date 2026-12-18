// ==UserScript==
// @name         Top 10 Animado — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @supportURL   https://www.youtube.com/@warfrecraft
// @version      3.1
// @description  Resaltado animado para el Top 10 de Gota.io (Top 1, 2–5, 6–10 y Party), detector de Locked Name/multibox sincronizado entre ventanas y menú F10 con CSS acelerado por GPU sin impacto en FPS.
// @author       Warfre!
// @copyright    2026, Warfre! (México) - Todos los derechos reservados
// @match        *://*.gota.io/*
// @icon         https://gota.io/favicon.ico
// @license      All Rights Reserved
// @downloadURL  https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/top10-animado-warfre.user.js
// @updateURL    https://raw.githubusercontent.com/bgswarfredone/warfre-scriptsforgota.io/main/top10-animado-warfre.user.js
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

    const POR_DEFECTO = {
        top1: '#ffd700',
        top25: '#00f5d4',
        top610: '#ffffff',
        party: '#e879f9',
        efecto: 'pulso',
        efectoTop1: 'estrellas',
        velocidad: 1.25,
        nicksExtra: ''
    };

    function cargarConfig() {
        try {
            const datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
            const cfg = { ...POR_DEFECTO, ...(datos || {}) };

            if (cfg.efectoTop1 === 'lluvia') cfg.efectoTop1 = 'estrellas';
            if (cfg.efectoTop1 === 'llamas') cfg.efectoTop1 = 'electricidad';
            if (cfg.efectoTop1 === 'destellos') cfg.efectoTop1 = 'cometas';

            if (!['pulso', 'destello', 'fijo'].includes(cfg.efecto)) cfg.efecto = POR_DEFECTO.efecto;
            if (!['estrellas', 'electricidad', 'cometas', 'letras', 'ninguno'].includes(cfg.efectoTop1)) {
                cfg.efectoTop1 = POR_DEFECTO.efectoTop1;
            }
            if (!cfg.velocidad || cfg.velocidad < 0.4) cfg.velocidad = POR_DEFECTO.velocidad;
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

    const SVG_ESTRELLAS = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='84' height='52' viewBox='0 0 84 52'><path d='M16 3 L18 10 L25 12 L18 14 L16 21 L14 14 L7 12 L14 10 Z' fill='%23ffffff'/><path d='M56 8 L57.5 13 L62.5 14.5 L57.5 16 L56 21 L54.5 16 L49.5 14.5 L54.5 13 Z' fill='%23ffffff' opacity='0.9'/><path d='M36 27 L38 34 L45 36 L38 38 L36 45 L34 38 L27 36 L34 34 Z' fill='%23ffffff' opacity='0.95'/><path d='M72 31 L73.2 35 L77.2 36.2 L73.2 37.4 L72 41.4 L70.8 37.4 L66.8 36.2 L70.8 35 Z' fill='%23ffffff' opacity='0.85'/></svg>")`;

    const SVG_ELECTRICIDAD = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='150' height='32' viewBox='0 0 150 32'><path d='M0 16 L18 9 L28 21 L50 7 L64 20 L88 6 L102 19 L126 8 L150 16' stroke='%23ffffff' stroke-width='1.9' fill='none' stroke-linecap='round' stroke-linejoin='round'/><path d='M28 21 L41 28 M64 20 L76 27 M88 6 L98 2 M126 8 L136 3' stroke='%23bae6fd' stroke-width='1.3' fill='none' stroke-linecap='round' opacity='0.9'/></svg>")`;

    const SVG_COMETAS = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='60' viewBox='0 0 160 60'><defs><linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' stop-color='%23ffffff' stop-opacity='0'/><stop offset='100%' stop-color='%23ffffff' stop-opacity='0.95'/></linearGradient></defs><polygon points='6,6 48,20 45,24' fill='url(%23g)'/><circle cx='47' cy='22' r='2.5' fill='%23ffffff'/><path d='M47 17 L48 21 L52 22 L48 23 L47 27 L46 23 L42 22 L46 21 Z' fill='%23ffffff'/><polygon points='78,4 122,19 119,23' fill='url(%23g)'/><circle cx='121' cy='21' r='2.2' fill='%23ffffff'/><polygon points='28,33 78,50 75,54' fill='url(%23g)'/><circle cx='77' cy='52' r='2.7' fill='%23ffffff'/><path d='M77 47 L78 51 L82 52 L78 53 L77 57 L76 53 L72 52 L76 51 Z' fill='%23ffffff'/></svg>")`;

    const ESTILOS_CSS = `
        @keyframes wfPulso {
            0%, 100% { opacity: 1; }
            50%      { opacity: 0.48; }
        }

        @keyframes wfDestello {
            0%        { transform: translateX(-140%) skewX(-20deg); }
            60%, 100% { transform: translateX(250%) skewX(-20deg); }
        }

        @keyframes wfLluviaEstrellas {
            0%   { transform: translate3d(-84px, -52px, 0); }
            100% { transform: translate3d(0, 0, 0); }
        }

        @keyframes wfDescargaElectrica {
            0%, 100% { opacity: 0.95; transform: translate3d(0, 0, 0); }
            18%      { opacity: 0.15; transform: translate3d(-8px, 1px, 0); }
            22%      { opacity: 1;    transform: translate3d(6px, -1px, 0); }
            48%      { opacity: 0.25; transform: translate3d(10px, 0, 0); }
            53%      { opacity: 1;    transform: translate3d(-10px, 1px, 0); }
            78%      { opacity: 0.20; transform: translate3d(4px, -1px, 0); }
            82%      { opacity: 0.95; transform: translate3d(-4px, 0, 0); }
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

        html[data-wf-activo="1"] #leaderboard-panel .wf-fila-top,
        #wf-panel-colores .wf-fila-top {
            border-radius: 4px !important;
            padding: 1px 6px !important;
            font-weight: 700 !important;
        }

        /* Efectos generales acelerados por GPU */
        html[data-wf-activo="1"][data-wf-efecto="pulso"] #leaderboard-panel .wf-fila-top,
        html[data-wf-efecto="pulso"] #wf-panel-colores .wf-fila-top {
            will-change: opacity;
            animation: wfPulso var(--wf-duracion, 1.25s) ease-in-out infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="destello"] #leaderboard-panel .wf-fila-top,
        html[data-wf-efecto="destello"] #wf-panel-colores .wf-fila-top {
            position: relative !important;
            overflow: hidden !important;
        }
        html[data-wf-activo="1"][data-wf-efecto="destello"] #leaderboard-panel .wf-fila-top::after,
        html[data-wf-efecto="destello"] #wf-panel-colores .wf-fila-top::after {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 55% !important;
            height: 100% !important;
            background: linear-gradient(105deg, transparent 10%, rgba(255, 255, 255, 0.55) 50%, transparent 90%) !important;
            will-change: transform;
            pointer-events: none !important;
            animation: wfDestello var(--wf-duracion, 1.25s) ease-in-out infinite !important;
        }

        html[data-wf-activo="1"][data-wf-efecto="fijo"] #leaderboard-panel .wf-fila-top,
        html[data-wf-efecto="fijo"] #wf-panel-colores .wf-fila-top {
            animation: none !important;
            opacity: 1 !important;
            border-left-width: 4px !important;
        }

        /* Base reforzada para Top 1 */
        html[data-wf-activo="1"] #leaderboard-panel .wf-top1,
        #wf-panel-colores .wf-top1 {
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top1) 46%, transparent) 0%, color-mix(in srgb, var(--wf-top1) 14%, transparent) 100%) !important;
            border-left: 4px solid var(--wf-top1) !important;
            box-shadow: inset 0 0 12px color-mix(in srgb, var(--wf-top1) 35%, transparent) !important;
        }
        html[data-wf-activo="1"] #leaderboard-panel .wf-top1,
        html[data-wf-activo="1"] #leaderboard-panel .wf-top1 *,
        #wf-panel-colores .wf-top1,
        #wf-panel-colores .wf-top1 * {
            color: color-mix(in srgb, var(--wf-top1) 25%, #ffffff) !important;
            text-shadow: 0 0 7px var(--wf-top1), 0 0 15px var(--wf-top1) !important;
        }

        html[data-wf-activo="1"]:not([data-wf-top1-efecto="ninguno"]) #leaderboard-panel .wf-top1,
        html:not([data-wf-top1-efecto="ninguno"]) #wf-panel-colores .wf-top1 {
            position: relative !important;
            overflow: hidden !important;
        }

        /* 1. Lluvia de estrellas */
        html[data-wf-activo="1"][data-wf-top1-efecto="estrellas"] #leaderboard-panel .wf-top1::before,
        html[data-wf-top1-efecto="estrellas"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: calc(100% + 84px) !important;
            height: calc(100% + 52px) !important;
            background-image: ${SVG_ESTRELLAS} !important;
            background-size: 84px 52px !important;
            background-repeat: repeat !important;
            will-change: transform;
            pointer-events: none !important;
            animation: wfLluviaEstrellas 1.35s linear infinite !important;
        }

        /* 2. Electricidad */
        html[data-wf-activo="1"][data-wf-top1-efecto="electricidad"] #leaderboard-panel .wf-top1,
        html[data-wf-top1-efecto="electricidad"] #wf-panel-colores .wf-top1 {
            border-top: 1px solid color-mix(in srgb, var(--wf-top1) 70%, #ffffff) !important;
            border-bottom: 1px solid color-mix(in srgb, var(--wf-top1) 70%, #ffffff) !important;
        }
        html[data-wf-activo="1"][data-wf-top1-efecto="electricidad"] #leaderboard-panel .wf-top1::before,
        html[data-wf-top1-efecto="electricidad"] #wf-panel-colores .wf-top1::before {
            content: "" !important;
            position: absolute !important;
            top: 0 !important;
            left: -12px !important;
            width: calc(100% + 24px) !important;
            height: 100% !important;
            background-image: ${SVG_ELECTRICIDAD} !important;
            background-size: 150px 100% !important;
            background-repeat: repeat-x !important;
            will-change: transform, opacity;
            pointer-events: none !important;
            animation: wfDescargaElectrica 0.9s linear infinite !important;
        }

        /* 3. Figuras de cometas */
        html[data-wf-activo="1"][data-wf-top1-efecto="cometas"] #leaderboard-panel .wf-top1::before,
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
            will-change: transform;
            pointer-events: none !important;
            animation: wfCometasVeloz 1.1s linear infinite !important;
        }

        /* 4. Pulso de corazón en letras */
        html[data-wf-activo="1"][data-wf-top1-efecto="letras"] #leaderboard-panel .wf-top1 .wf-texto-animado,
        html[data-wf-top1-efecto="letras"] #wf-panel-colores .wf-top1 .wf-texto-animado {
            display: inline-block !important;
            transform-origin: left center !important;
            will-change: transform;
            animation: wfLatidoCorazon 1.15s ease-in-out infinite !important;
        }

        /* Rangos Top 2 al 10 y Party */
        html[data-wf-activo="1"] #leaderboard-panel .wf-top2-5,
        #wf-panel-colores .wf-top2-5 {
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top25) 30%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-top25) !important;
        }
        html[data-wf-activo="1"] #leaderboard-panel .wf-top2-5,
        html[data-wf-activo="1"] #leaderboard-panel .wf-top2-5 *,
        #wf-panel-colores .wf-top2-5 {
            color: color-mix(in srgb, var(--wf-top25) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-top25), 0 0 13px var(--wf-top25) !important;
        }

        html[data-wf-activo="1"] #leaderboard-panel .wf-top6-10,
        #wf-panel-colores .wf-top6-10 {
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-top610) 28%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-top610) !important;
        }
        html[data-wf-activo="1"] #leaderboard-panel .wf-top6-10,
        html[data-wf-activo="1"] #leaderboard-panel .wf-top6-10 *,
        #wf-panel-colores .wf-top6-10 {
            color: color-mix(in srgb, var(--wf-top610) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-top610), 0 0 12px var(--wf-top610) !important;
        }

        html[data-wf-activo="1"] #leaderboard-panel .wf-party,
        #wf-panel-colores .wf-party {
            background: linear-gradient(90deg, color-mix(in srgb, var(--wf-party) 30%, transparent) 0%, transparent 100%) !important;
            border-left: 3px solid var(--wf-party) !important;
        }
        html[data-wf-activo="1"] #leaderboard-panel .wf-party,
        html[data-wf-activo="1"] #leaderboard-panel .wf-party *,
        #wf-panel-colores .wf-party {
            color: color-mix(in srgb, var(--wf-party) 30%, #ffffff) !important;
            text-shadow: 0 0 6px var(--wf-party), 0 0 13px var(--wf-party) !important;
        }

        /* Aviso discreto de estado */
        #wf-aviso-estado {
            position: fixed;
            bottom: 18px;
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
            letter-spacing: 0.2px;
            pointer-events: none;
            user-select: none;
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.18s ease, visibility 0.18s ease;
            z-index: 999998;
        }
        #wf-aviso-estado.wf-visible {
            opacity: 1;
            visibility: visible;
        }
        #wf-aviso-estado .wf-punto {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #00f59b;
            box-shadow: 0 0 6px #00f59b;
        }
        #wf-aviso-estado.wf-apagado .wf-punto {
            background: #ff5c77;
            box-shadow: 0 0 6px #ff5c77;
        }

        /* Botón y panel del personalizador */
        html[data-wf-activo="0"] #wf-btn-abrir {
            display: none !important;
        }

        #wf-btn-abrir {
            display: block;
            width: calc(100% - 16px);
            margin: 8px auto 2px auto;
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
        #wf-btn-abrir:hover {
            background: rgba(255, 255, 255, 0.16);
            border-color: rgba(255, 255, 255, 0.5);
        }

        #wf-panel-colores {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 335px;
            padding: 16px 18px;
            background: rgba(16, 16, 22, 0.88);
            backdrop-filter: blur(10px) saturate(130%);
            -webkit-backdrop-filter: blur(10px) saturate(130%);
            border: 1px solid rgba(255, 255, 255, 0.24);
            border-radius: 12px;
            box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
            color: #f8fafc;
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 13px;
            z-index: 999999;
            display: none;
            user-select: none;
        }
        #wf-panel-colores .wf-cabecera {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.14);
        }
        #wf-panel-colores .wf-titulo {
            font-weight: 700;
            font-size: 14px;
        }
        #wf-panel-colores .wf-cerrar {
            background: transparent;
            border: none;
            color: #cbd5e1;
            font-size: 16px;
            cursor: pointer;
            padding: 0 4px;
        }
        #wf-panel-colores .wf-cerrar:hover { color: #ffffff; }

        #wf-panel-colores .wf-fila {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 9px;
            gap: 8px;
            transition: opacity 0.15s ease;
        }
        #wf-panel-colores .wf-fila.wf-inactivo {
            opacity: 0.42;
            pointer-events: none;
        }
        #wf-panel-colores input[type="color"] {
            width: 36px;
            height: 24px;
            padding: 0;
            border: 1px solid rgba(255, 255, 255, 0.35);
            border-radius: 6px;
            background: transparent;
            cursor: pointer;
        }
        #wf-panel-colores input[type="text"] {
            width: 145px;
            padding: 4px 8px;
            background: rgba(255, 255, 255, 0.10);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.28);
            border-radius: 6px;
            font-size: 12px;
            outline: none;
        }
        #wf-panel-colores input[type="text"]::placeholder {
            color: rgba(255, 255, 255, 0.42);
        }
        #wf-panel-colores select {
            background: rgba(255, 255, 255, 0.10);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.28);
            border-radius: 6px;
            padding: 4px 8px;
            font-size: 12px;
            cursor: pointer;
            outline: none;
        }
        #wf-panel-colores select option {
            background: #14141c;
            color: #f8fafc;
        }
        #wf-panel-colores input[type="range"] {
            width: 120px;
            accent-color: #00f5d4;
            cursor: pointer;
        }
        #wf-panel-colores .wf-vista-previa {
            margin: 12px 0;
            padding: 8px 10px;
            background: rgba(0, 0, 0, 0.38);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            gap: 4px;
            font-size: 12px;
        }
        #wf-panel-colores .wf-botones {
            display: flex;
            gap: 8px;
            margin-top: 10px;
        }
        #wf-panel-colores .wf-btn {
            flex: 1;
            padding: 7px 10px;
            border-radius: 7px;
            border: 1px solid rgba(255, 255, 255, 0.22);
            background: rgba(255, 255, 255, 0.08);
            color: #f8fafc;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
        }
        #wf-panel-colores .wf-btn:hover { background: rgba(255, 255, 255, 0.18); }
        #wf-panel-colores .wf-btn-principal {
            background: rgba(0, 245, 212, 0.2);
            border-color: rgba(0, 245, 212, 0.55);
        }
        #wf-panel-colores .wf-btn-principal:hover { background: rgba(0, 245, 212, 0.32); }
        #wf-panel-colores .wf-pie {
            margin-top: 8px;
            text-align: center;
            font-size: 11px;
            color: rgba(255, 255, 255, 0.55);
        }
        #wf-panel-colores .wf-pie a {
            color: #00f5d4;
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
        textoAviso.textContent = estaActivo ? 'Top 10 Élite: Activado' : 'Top 10 Élite: Desactivado';
        avisoEstado.classList.toggle('wf-apagado', !estaActivo);
        avisoEstado.classList.add('wf-visible');

        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => {
            avisoEstado.classList.remove('wf-visible');
        }, 1600);
    }

    const panel = document.createElement('div');
    panel.id = 'wf-panel-colores';
    panel.innerHTML = `
        <div class="wf-cabecera">
            <span class="wf-titulo">Personalizar Top 10</span>
            <button class="wf-cerrar" id="wf-btn-cerrar" title="Cerrar (F10)">✕</button>
        </div>

        <div class="wf-fila">
            <span>Puesto Top 1</span>
            <input type="color" id="wf-color-top1" value="${config.top1}">
        </div>
        <div class="wf-fila">
            <span>Puestos Top 2 al 5</span>
            <input type="color" id="wf-color-top25" value="${config.top25}">
        </div>
        <div class="wf-fila">
            <span>Puestos Top 6 al 10</span>
            <input type="color" id="wf-color-top610" value="${config.top610}">
        </div>
        <div class="wf-fila">
            <span>Compañeros de Party</span>
            <input type="color" id="wf-color-party" value="${config.party}">
        </div>
        <div class="wf-fila">
            <span>Efecto Top 1</span>
            <select id="wf-select-top1">
                <option value="estrellas">Lluvia de estrellas</option>
                <option value="electricidad">Electricidad</option>
                <option value="cometas">Figuras de cometas</option>
                <option value="letras">Pulso de corazón</option>
                <option value="ninguno">Ninguno</option>
            </select>
        </div>
        <div class="wf-fila">
            <span>Efecto general</span>
            <select id="wf-select-efecto">
                <option value="pulso">Pulso suave</option>
                <option value="destello">Destello metálico</option>
                <option value="fijo">Brillo fijo</option>
            </select>
        </div>
        <div class="wf-fila" id="wf-fila-velocidad">
            <span>Velocidad: <b id="wf-texto-velocidad">${config.velocidad}s</b></span>
            <input type="range" id="wf-rango-velocidad" min="0.5" max="2.6" step="0.05" value="${config.velocidad}">
        </div>
        <div class="wf-fila">
            <span>Nicks / Multibox</span>
            <input type="text" id="wf-nicks-extra" placeholder="Ej: BGS Warfre!, Nick2" value="${config.nicksExtra.replace(/"/g, '"')}">
        </div>

        <div class="wf-vista-previa">
            <div class="wf-fila-top wf-top1"><span class="wf-texto-animado">1. Warfre! (Top 1)</span></div>
            <div class="wf-fila-top wf-top2-5">3. Warfre! (Top 2-5)</div>
            <div class="wf-fila-top wf-top6-10">8. Warfre! (Top 6-10)</div>
            <div class="wf-fila-top wf-party">4. Compañero Party</div>
        </div>

        <div class="wf-botones">
            <button class="wf-btn" id="wf-btn-restaurar">Restaurar</button>
            <button class="wf-btn wf-btn-principal" id="wf-btn-listo">Listo [F10]</button>
        </div>
        <div class="wf-pie">Por <a href="https://www.youtube.com/@warfrecraft" target="_blank" rel="noopener">Warfre!</a> (México) • F9: Activar • F10: Menú</div>
    `;
    document.body.appendChild(panel);

    function alternarPanel(mostrar) {
        if (!activo) {
            panel.style.display = 'none';
            return;
        }
        const visible = typeof mostrar === 'boolean' ? mostrar : panel.style.display !== 'block';
        panel.style.display = visible ? 'block' : 'none';
    }

    const selTop1 = panel.querySelector('#wf-color-top1');
    const selTop25 = panel.querySelector('#wf-color-top25');
    const selTop610 = panel.querySelector('#wf-color-top610');
    const selParty = panel.querySelector('#wf-color-party');
    const selEfectoTop1 = panel.querySelector('#wf-select-top1');
    const selEfecto = panel.querySelector('#wf-select-efecto');
    const selVelocidad = panel.querySelector('#wf-rango-velocidad');
    const inpNicksExtra = panel.querySelector('#wf-nicks-extra');
    const filaVelocidad = panel.querySelector('#wf-fila-velocidad');
    const textoVelocidad = panel.querySelector('#wf-texto-velocidad');

    selEfectoTop1.value = config.efectoTop1;
    selEfecto.value = config.efecto;

    function actualizarControlVelocidad() {
        const esFijo = config.efecto === 'fijo';
        filaVelocidad.classList.toggle('wf-inactivo', esFijo);
        textoVelocidad.textContent = esFijo ? 'Fijo' : `${config.velocidad.toFixed(2).replace(/\.00$/, '')}s`;
    }

    function sincronizarCambios() {
        config.top1 = selTop1.value;
        config.top25 = selTop25.value;
        config.top610 = selTop610.value;
        config.party = selParty.value;
        config.efectoTop1 = selEfectoTop1.value;
        config.efecto = selEfecto.value;
        config.velocidad = parseFloat(selVelocidad.value);
        config.nicksExtra = inpNicksExtra.value;
        actualizarControlVelocidad();
        aplicarVariables(config);
        guardarConfig(config);

        const tabla = document.querySelector('#leaderboard-panel');
        if (tabla) actualizarTablaTop(tabla);
    }

    actualizarControlVelocidad();

    [selTop1, selTop25, selTop610, selParty, selEfectoTop1, selEfecto, selVelocidad, inpNicksExtra].forEach((control) => {
        control.addEventListener('input', sincronizarCambios);
        control.addEventListener('change', sincronizarCambios);
    });

    panel.querySelector('#wf-btn-restaurar').addEventListener('click', () => {
        config = { ...POR_DEFECTO };
        selTop1.value = config.top1;
        selTop25.value = config.top25;
        selTop610.value = config.top610;
        selParty.value = config.party;
        selEfectoTop1.value = config.efectoTop1;
        selEfecto.value = config.efecto;
        selVelocidad.value = config.velocidad;
        inpNicksExtra.value = config.nicksExtra;
        sincronizarCambios();
    });

    panel.querySelector('#wf-btn-cerrar').addEventListener('click', () => alternarPanel(false));
    panel.querySelector('#wf-btn-listo').addEventListener('click', () => alternarPanel(false));

    // Sincronización automática entre pestañas si juegas Multibox en dos ventanas
    window.addEventListener('storage', (e) => {
        if (e.key === CLAVE_GUARDADO) {
            config = cargarConfig();
            selTop1.value = config.top1;
            selTop25.value = config.top25;
            selTop610.value = config.top610;
            selParty.value = config.party;
            selEfectoTop1.value = config.efectoTop1;
            selEfecto.value = config.efecto;
            selVelocidad.value = config.velocidad;
            inpNicksExtra.value = config.nicksExtra;
            actualizarControlVelocidad();
            aplicarVariables(config);
            const tabla = document.querySelector('#leaderboard-panel');
            if (tabla) actualizarTablaTop(tabla);
        }
    });

    function agregarBotonMenu() {
        if (document.getElementById('wf-btn-abrir')) return;
        const menuCentro = document.querySelector('#main-center');
        if (!menuCentro) return;

        const boton = document.createElement('button');
        boton.id = 'wf-btn-abrir';
        boton.type = 'button';
        boton.textContent = '🎨 Colores Top 10 [F10]';
        boton.addEventListener('click', (e) => {
            e.stopPropagation();
            alternarPanel();
        });
        menuCentro.appendChild(boton);
    }

    // Detecta nick principal, caja de Multibox, Locked Name (incluso con spans/insignias) y nicks extra
    function obtenerMisNombres() {
        const nombres = new Set();

        // 1. Todas las cajas de texto de nombre en el menú (Principal + Multibox)
        document.querySelectorAll('#name-box, #main-center input[type="text"], input[id*="name" i], input[placeholder*="name" i], input[placeholder*="nick" i]').forEach((caja) => {
            if (caja.id === 'wf-nicks-extra') return;
            const val = (caja.value || '').trim().toLowerCase();
            if (val.length >= 2) nombres.add(val);
        });

        // 2. Perfil / Locked Name en panel izquierdo (soporta nombre + etiqueta [id] en sub-elementos)
        const panelIzquierdo = document.querySelector('#main-left');
        if (panelIzquierdo) {
            panelIzquierdo.querySelectorAll('div, span, p, h1, h2, h3, h4, b, strong').forEach((el) => {
                if (el.closest('button, input, select')) return;
                const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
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

        // 3. Nicks extra / Multibox configurados manualmente en F10
        if (config.nicksExtra) {
            config.nicksExtra.split(',').forEach((parte) => {
                const limpio = parte.trim().toLowerCase();
                if (limpio.length >= 2) nombres.add(limpio);
            });
        }

        return Array.from(nombres);
    }

    function actualizarTablaTop(tabla) {
        const misNombres = obtenerMisNombres();

        tabla.querySelectorAll('div, li, tr').forEach((fila) => {
            fila.classList.remove(...CLASES_RANGOS);

            const texto = (fila.textContent || '').trim();
            if (texto.length > 80) return;

            const coincidencia = texto.match(/^(10|[1-9])[\.\)\s:-]+(.*)$/);
            if (!coincidencia) return;

            const hijosConRango = Array.from(fila.querySelectorAll('div, li, tr')).some((h) =>
                /^(10|[1-9])[\.\)\s:-]+/.test((h.textContent || '').trim())
            );
            if (hijosConRango) return;

            const puesto = parseInt(coincidencia[1], 10);
            const nombreFila = coincidencia[2].trim().toLowerCase();

            const esMiNombre = misNombres.some((n) =>
                n.length >= 3 ? nombreFila.includes(n) : nombreFila === n
            );

            let resaltado = false;
            let esParty = false;

            const nodos = [fila, ...fila.querySelectorAll('*')];
            for (const nodo of nodos) {
                const rgb = getComputedStyle(nodo).color.match(/\d+/g);
                if (rgb && rgb.length >= 3) {
                    const r = Number(rgb[0]);
                    const g = Number(rgb[1]);
                    const b = Number(rgb[2]);
                    const esNeutro = (r > 225 && g > 225 && b > 225) || (Math.abs(r - g) < 14 && Math.abs(g - b) < 14);

                    if (!esNeutro) {
                        resaltado = true;
                        if (r > g + 25 && b > g + 25) esParty = true;
                        break;
                    }
                }
            }

            if (!esMiNombre && !resaltado) return;

            const soyYo = esMiNombre || (resaltado && !esParty);

            fila.classList.add('wf-fila-top');

            if (!soyYo) {
                fila.classList.add('wf-party');
            } else if (puesto === 1) {
                fila.classList.add('wf-top1');
                if (!fila.querySelector('.wf-texto-animado')) {
                    const contenedorTexto = document.createElement('span');
                    contenedorTexto.className = 'wf-texto-animado';
                    while (fila.firstChild) {
                        contenedorTexto.appendChild(fila.firstChild);
                    }
                    fila.appendChild(contenedorTexto);
                }
            } else if (puesto >= 2 && puesto <= 5) {
                fila.classList.add('wf-top2-5');
            } else {
                fila.classList.add('wf-top6-10');
            }
        });
    }

    function iniciarObservadorTop(tabla) {
        actualizarTablaTop(tabla);
        const observador = new MutationObserver(() => actualizarTablaTop(tabla));
        observador.observe(tabla, { childList: true, subtree: true, characterData: true });
    }

    agregarBotonMenu();
    const tablaInicial = document.querySelector('#leaderboard-panel');
    if (tablaInicial) {
        iniciarObservadorTop(tablaInicial);
    } else {
        const espera = new MutationObserver(() => {
            agregarBotonMenu();
            const tabla = document.querySelector('#leaderboard-panel');
            if (tabla) {
                espera.disconnect();
                iniciarObservadorTop(tabla);
            }
        });
        espera.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') && e.key !== 'Escape' && e.key !== 'F9' && e.key !== 'F10') {
            return;
        }
        if (e.key === 'F9') {
            e.preventDefault();
            activo = !activo;
            document.documentElement.dataset.wfActivo = activo ? '1' : '0';
            if (!activo) alternarPanel(false);
            mostrarAvisoEstado(activo);
        } else if (e.key === 'F10') {
            e.preventDefault();
            if (activo) alternarPanel();
        } else if (e.key === 'Escape' && panel.style.display === 'block') {
            e.stopPropagation();
            alternarPanel(false);
        }
    }, true);
})();
