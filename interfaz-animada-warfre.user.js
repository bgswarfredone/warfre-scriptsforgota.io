// ==UserScript==
// @name         Interfaz Animada — Warfre!
// @namespace    https://www.youtube.com/@warfrecraft
// @homepageURL  https://www.youtube.com/@warfrecraft
// @version      4.4
// @description  Efectos de cursor (hover y clic) exclusivos en el título GOTA.IO, botón Close horizontal limpio en Profile, animaciones internas GPU en Options/Hotkeys/Theme/Cell Panel/Skins (sin barras sueltas), transiciones por sección y entrada cinematográfica al volver con Esc (Camlan Build). Shop/código camlan intacto y 0% impacto en FPS en partida.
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

    const CLAVE_GUARDADO = 'warfre_interfaz_animada_v1';
    const RAIZ = document.documentElement;

    const SELECTOR_HUD_EXCLUSION = [
        '#wf-panel-colores',
        '#wf-ui-toggle',
        '#wf-aviso-estado',
        '#wf-ui-fx-wrap',
        '#wf-ui-logo-cursor',
        '#wf-ui-esc-hud',
        '#leaderboard-panel',
        '.wf-tabla-top',
        '#minimap-panel',
        '#chat-panel',
        '#chat-container',
        '#party-panel',
        '#score-panel'
    ].join(', ');

    const SELECTOR_SHOP_EXCLUSION = [
        '[id*="shop" i]',
        '[class*="shop" i]',
        '[class*="store" i]',
        '[class*="promo" i]',
        '[class*="discount" i]',
        '[class*="creator" i]',
        '[class*="coupon" i]',
        '[class*="tooltip" i]'
    ].join(', ');

    const ORDEN_SECCIONES = [
        'profile',
        'social',
        'servers',
        'cell-panel',
        'options',
        'skins',
        'hotkeys',
        'theme',
        'custom'
    ];

    const SECCIONES_PANEL_DER = new Set(['options', 'hotkeys', 'theme', 'cell-panel', 'skins']);

    const REGEX_PLAY = /^(play|jugar)$/i;
    const REGEX_SPEC = /^(spectate|espectar)$/i;
    const REGEX_REGION = /^(europe|north america|asia pacific|south america|oceania)$/i;
    const REGEX_BOTON_MENU = /^(play|jugar|spectate|espectar|servers|cell panel|options|skins|hotkeys|theme|profile|social|shop|logout|login|friends)$/i;
    const REGEX_PROTEC_SHOP = /\b(shop|store|camlan|creator\s*code|discount|promo|coupon|checkout|10%)\b/i;

    const REGEX_ANCLA_SOCIAL = /^(friends|social|discord linking|redeem tokens)$/i;
    const REGEX_TEXTO_SOCIAL = /(you have \d+\/\d+ friends|currently have \d+ online friends|add a friend|link with discord|unlink discord|your user id:)/i;
    const REGEX_ANCLA_PROFILE = /^(profile|my profile|player profile|edit username|account profile|statistics|stats)$/i;
    const REGEX_ANCLA_EXTRA = /^(party invite|custom game|custom game browser)$/i;
    const REGEX_ANCLA_AJUSTES = /^(options|hotkeys|theme|themes|cell panel|skins|locked name rules|cell options)$/i;

    const REGEX_TITULO_MODAL = /^(profile|my profile|player profile|social|friends|discord linking|redeem tokens|edit username|party invite|statistics|stats|custom game|custom game browser|options|hotkeys|theme|themes|cell panel|skins|locked name rules|cell options|servers)$/i;
    const REGEX_TRIGGER_MODAL = /(profile|social|friends|edit username|discord|redeem|add a friend|locked name|party invite|options|hotkeys|theme|cell panel|skins|custom game|servers|perfil|amigos|opciones|temas|servidores)/i;

    const REGEX_BACK = /^(chevron_left|back|volver|←|<)$/i;
    const REGEX_CLOSE_ICON = /^(×|✕|x|close_icon)$/i;
    const REGEX_CLOSE_TEXT = /^(close|cerrar)$/i;
    const REGEX_HEADER_TRIANGLE = /^[▾▼▸►‣▹▿]/;

    function limpiarTexto(valor) {
        return (valor || '').replace(/\s+/g, ' ').trim();
    }

    function identificarSeccionPorTexto(texto, estricto = false) {
        const t = limpiarTexto(texto);
        if (!t || t.length > 48) return null;
        if (REGEX_PROTEC_SHOP.test(t)) return null;

        if (estricto) {
            if (/^(servers?|servidores?)$/i.test(t)) return 'servers';
            if (/^(themes?|temas?)$/i.test(t)) return 'theme';
            if (/^(options?|opciones|settings?)$/i.test(t)) return 'options';
            if (/^(hotkeys?|keybinds?|teclas|controles)$/i.test(t)) return 'hotkeys';
            if (/^(cell\s*panel|cell\s*options|panel\s*de\s*c[eé]lula)$/i.test(t)) return 'cell-panel';
            if (/^(skins?|aspectos?)$/i.test(t)) return 'skins';
            if (/^(profile|my profile|player profile|edit username|account profile|statistics|stats|perfil)$/i.test(t)) return 'profile';
            if (/^(social|friends|discord linking|redeem tokens|amigos)$/i.test(t)) return 'social';
            if (/^(party invite|custom game|custom game browser|locked name rules)$/i.test(t)) return 'custom';
            return null;
        }

        if (/\b(servers?|servidores?)\b/i.test(t)) return 'servers';
        if (/\b(themes?|temas?)\b/i.test(t)) return 'theme';
        if (/\b(options?|opciones|settings?)\b/i.test(t)) return 'options';
        if (/\b(hotkeys?|keybinds?|teclas|controles)\b/i.test(t)) return 'hotkeys';
        if (/\b(cell\s*panel|cell\s*options)\b/i.test(t)) return 'cell-panel';
        if (/\b(skins?|aspectos?)\b/i.test(t)) return 'skins';
        if (/\b(profile|edit username|statistics|stats|perfil)\b/i.test(t)) return 'profile';
        if (/\b(social|friends|discord linking|redeem tokens|amigos)\b/i.test(t)) return 'social';
        if (/\b(party invite|custom game|locked name rules)\b/i.test(t)) return 'custom';
        return null;
    }

    function calcularDireccionSeccion(desde, hacia) {
        if (!desde || !hacia || desde === hacia) return 1;
        const i1 = ORDEN_SECCIONES.indexOf(desde);
        const i2 = ORDEN_SECCIONES.indexOf(hacia);
        if (i1 === -1 || i2 === -1) return 1;
        return i2 >= i1 ? 1 : -1;
    }

    function cargarEstado() {
        try {
            return localStorage.getItem(CLAVE_GUARDADO) !== '0';
        } catch {
            return true;
        }
    }

    function guardarEstado(valor) {
        try {
            localStorage.setItem(CLAVE_GUARDADO, valor ? '1' : '0');
        } catch {}
    }

    let activo = cargarEstado();
    let menuVisible = false;
    let modalAbierto = false;
    let refsActuales = { izq: null, cen: null, der: null, raiz: null, btnPlay: null };
    let intentosExtras = 0;
    let intentosSinMenu = 0;
    let tabsEscuchados = null;
    let timerEntrada = null;
    let timerEscHud = null;
    let timerFilas = null;
    let timerRegion = null;
    let timerFx = null;
    let timerCursorSnap = null;
    let timerLogoEnter = null;
    let timerLogoClick = null;
    let timersBurstModal = [];
    let rafRefrescoFilas = 0;
    let logueadoIntegracion = false;

    // Estado de navegación entre secciones
    let seccionActual = 'servers';
    let seccionPendiente = null;
    let direccionActual = 1;
    let ultimoCambioSeccionMs = 0;
    let ultimaRegionIdx = 0;

    // Estado exclusivo del cursor sobre el título GOTA.IO
    let logoHoverEl = null;
    let logoRafId = 0;
    let logoPtrX = 0;
    let logoPtrY = 0;
    let logoHoverRect = null;

    const modalesRastreados = new Set();
    const estadoVisibleModal = new WeakMap();
    const timersLimpiezaModal = new WeakMap();
    const timersLimpiezaSub = new WeakMap();
    const timersPopCtrl = new WeakMap();
    const tipoModalMap = new WeakMap();
    const seccionPanelMap = new WeakMap();

    let nodosObservados = [];
    let observadorMenu = null;
    let observadorModales = null;
    let fxWrap = null;
    let logoCursorEl = null;
    let escHudEl = null;

    function sincronizarAtributosRaiz() {
        RAIZ.dataset.wfUiActivo = activo ? '1' : '0';
        RAIZ.dataset.wfUiMenu = menuVisible ? '1' : '0';
        RAIZ.dataset.wfUiModal = modalAbierto ? '1' : '0';
        if (seccionActual) RAIZ.dataset.wfUiSeccion = seccionActual;
    }

    sincronizarAtributosRaiz();

    const ESTILOS_CSS = `
        /* =========================
           VARIABLES DE ESTÉTICA POR SECCIÓN
           (Monocromo limpio + acento ultra-sutil)
           ========================= */
        [data-wf-seccion="servers"],
        [data-wf-nav-sec="servers"]    { --wf-sec-col: #f4f4f5; }
        [data-wf-seccion="theme"],
        [data-wf-nav-sec="theme"]      { --wf-sec-col: #7dd3fc; }
        [data-wf-seccion="options"],
        [data-wf-nav-sec="options"]    { --wf-sec-col: #cbd5e1; }
        [data-wf-seccion="hotkeys"],
        [data-wf-nav-sec="hotkeys"]    { --wf-sec-col: #c4b5fd; }
        [data-wf-seccion="cell-panel"],
        [data-wf-nav-sec="cell-panel"] { --wf-sec-col: #93c5fd; }
        [data-wf-seccion="skins"],
        [data-wf-nav-sec="skins"]      { --wf-sec-col: #fcd34d; }
        [data-wf-seccion="profile"],
        [data-wf-nav-sec="profile"]    { --wf-sec-col: #86efac; }
        [data-wf-seccion="social"],
        [data-wf-nav-sec="social"]     { --wf-sec-col: #a5b4fc; }
        [data-wf-seccion="custom"],
        [data-wf-nav-sec="custom"]     { --wf-sec-col: #e4e4e7; }

        /* =========================
           KEYFRAMES (COMPOSITOR GPU)
           ========================= */
        /* Entrada cinematográfica al volver al menú con Esc */
        @keyframes wfUiEntrarIzq {
            from { opacity: 0; transform: perspective(900px) translate3d(-34px, 0, 0) rotateY(4deg) scale(0.955); }
            to   { opacity: 1; transform: perspective(900px) translate3d(0, 0, 0) rotateY(0deg) scale(1); }
        }
        @keyframes wfUiEntrarCen {
            from { opacity: 0; transform: translate3d(0, -24px, 0) scale(0.94); }
            to   { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes wfUiEntrarDer {
            from { opacity: 0; transform: perspective(900px) translate3d(34px, 0, 0) rotateY(-4deg) scale(0.955); }
            to   { opacity: 1; transform: perspective(900px) translate3d(0, 0, 0) rotateY(0deg) scale(1); }
        }
        @keyframes wfUiEntrarItem {
            from { opacity: 0; translate: 0 11px; scale: 0.955; }
            to   { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiLogoBoot {
            0%   { opacity: 0; translate: 0 -16px; scale: 0.84 1.14; }
            55%  { opacity: 1; translate: 0 2px; scale: 1.06 0.94; }
            78%  { scale: 0.98 1.02; }
            100% { opacity: 1; translate: 0 0; scale: 1 1; }
        }
        @keyframes wfUiPlayBoot {
            0%   { opacity: 0; translate: 0 10px; scale: 0.90; }
            62%  { opacity: 1; translate: 0 -1px; scale: 1.032; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiPlayLockTL {
            0%   { transform: translate3d(-11px, -11px, 0); opacity: 0; }
            45%  { opacity: 1; }
            100% { transform: translate3d(0, 0, 0); opacity: 0.95; }
        }
        @keyframes wfUiPlayLockBR {
            0%   { transform: translate3d(11px, 11px, 0); opacity: 0; }
            45%  { opacity: 1; }
            100% { transform: translate3d(0, 0, 0); opacity: 0.95; }
        }
        @keyframes wfUiRingBoot {
            0%   { opacity: 0; transform: rotate(-180deg) scale(0.84); }
            100% { opacity: 1; transform: rotate(0deg) scale(1); }
        }
        @keyframes wfUiXpBoot {
            0%   { opacity: 0; transform: scaleX(0.14); }
            100% { opacity: 1; transform: scaleX(1); }
        }
        @keyframes wfUiSocialBoot {
            0%   { opacity: 0; translate: 0 12px; scale: 0.78; }
            68%  { opacity: 1; translate: 0 -2px; scale: 1.08; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiFilaEntrar {
            from { opacity: 0; translate: calc(15px * var(--wf-dir, 1)) 0; scale: 0.985; }
            to   { opacity: 1; translate: 0 0; scale: 1; }
        }

        /* Cascada interna distinta por sección (Options/Hotkeys/Theme/Cell/Skins) */
        @keyframes wfUiOptDrop {
            from { opacity: 0; translate: 0 -6px; }
            to   { opacity: 1; translate: 0 0; }
        }
        @keyframes wfUiOptKeyIn {
            0%   { opacity: 0; translate: 10px 0; scale: 0.975; }
            72%  { opacity: 1; translate: -1px 0; scale: 1.006; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiOptBloom {
            from { opacity: 0; scale: 0.955; }
            to   { opacity: 1; scale: 1; }
        }
        @keyframes wfUiOptCellPop {
            0%   { opacity: 0; scale: 0.94; }
            68%  { opacity: 1; scale: 1.016; }
            100% { opacity: 1; scale: 1; }
        }
        @keyframes wfUiOptLift {
            from { opacity: 0; translate: 0 10px; }
            to   { opacity: 1; translate: 0 0; }
        }
        @keyframes wfUiAccOpen {
            from { opacity: 0.25; translate: 0 -6px; }
            to   { opacity: 1; translate: 0 0; }
        }
        @keyframes wfUiCheckPop {
            0%   { scale: 0.80; }
            55%  { scale: 1.18; }
            100% { scale: 1; }
        }
        @keyframes wfUiHotkeyFocus {
            0%, 100% { outline-color: rgba(196, 181, 253, 0.45); }
            50%      { outline-color: rgba(196, 181, 253, 0.98); }
        }

        /* Marco táctico de apertura al volver con Esc */
        @keyframes wfUiEscLine {
            0%   { transform: scaleX(0); opacity: 0; }
            22%  { opacity: 0.9; }
            68%  { transform: scaleX(1); opacity: 0.65; }
            100% { transform: scaleX(1.04); opacity: 0; }
        }
        @keyframes wfUiEscCornerTL {
            0%   { transform: translate3d(-14px, -14px, 0); opacity: 0; }
            30%  { opacity: 0.92; }
            72%  { transform: translate3d(0, 0, 0); opacity: 0.78; }
            100% { transform: translate3d(0, 0, 0); opacity: 0; }
        }
        @keyframes wfUiEscCornerTR {
            0%   { transform: translate3d(14px, -14px, 0); opacity: 0; }
            30%  { opacity: 0.92; }
            72%  { transform: translate3d(0, 0, 0); opacity: 0.78; }
            100% { transform: translate3d(0, 0, 0); opacity: 0; }
        }
        @keyframes wfUiEscCornerBL {
            0%   { transform: translate3d(-14px, 14px, 0); opacity: 0; }
            30%  { opacity: 0.92; }
            72%  { transform: translate3d(0, 0, 0); opacity: 0.78; }
            100% { transform: translate3d(0, 0, 0); opacity: 0; }
        }
        @keyframes wfUiEscCornerBR {
            0%   { transform: translate3d(14px, 14px, 0); opacity: 0; }
            30%  { opacity: 0.92; }
            72%  { transform: translate3d(0, 0, 0); opacity: 0.78; }
            100% { transform: translate3d(0, 0, 0); opacity: 0; }
        }

        /* =========================
           TRANSICIONES ÚNICAS POR SECCIÓN
           ========================= */
        @keyframes wfUiPopupIn {
            0%   { opacity: 0; translate: 0 18px; scale: 0.945; }
            68%  { opacity: 1; translate: 0 -2px; scale: 1.012; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecServers {
            0%   { opacity: 0; translate: calc(20px * var(--wf-dir, 1)) 0; scale: 0.98; }
            70%  { opacity: 1; translate: calc(-2px * var(--wf-dir, 1)) 0; scale: 1.004; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecTheme {
            0%   { opacity: 0; clip-path: inset(0 8% 0 8% round 8px); scale: 0.972; }
            68%  { opacity: 1; clip-path: inset(0 0 0 0 round 8px); scale: 1.008; }
            100% { opacity: 1; clip-path: inset(0 0 0 0); scale: 1; }
        }
        @keyframes wfUiSecOptions {
            0%   { opacity: 0; translate: 0 -13px; scale: 0.988; }
            70%  { opacity: 1; translate: 0 1px; scale: 1.003; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecHotkeys {
            0%   { opacity: 0; scale: 0.952; translate: calc(10px * var(--wf-dir, 1)) 0; }
            58%  { opacity: 1; scale: 1.014; translate: 0 0; }
            100% { opacity: 1; scale: 1; translate: 0 0; }
        }
        @keyframes wfUiSecCell {
            0%   { opacity: 0; scale: 0.93; }
            64%  { opacity: 1; scale: 1.02; }
            84%  { scale: 0.994; }
            100% { opacity: 1; scale: 1; }
        }
        @keyframes wfUiSecSkins {
            0%   { opacity: 0; translate: 0 14px; scale: 0.962; rotate: -0.7deg; }
            68%  { opacity: 1; translate: 0 -2px; scale: 1.008; rotate: 0.25deg; }
            100% { opacity: 1; translate: 0 0; scale: 1; rotate: 0deg; }
        }
        @keyframes wfUiSecProfile {
            0%   { opacity: 0; translate: 0 16px; scale: 0.955; }
            70%  { opacity: 1; translate: 0 -2px; scale: 1.01; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecSocial {
            0%   { opacity: 0; translate: calc(-18px * var(--wf-dir, 1)) 0; scale: 0.972; }
            70%  { opacity: 1; translate: 2px 0; scale: 1.006; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecCustom {
            0%   { opacity: 0; translate: 0 12px; scale: 0.97; }
            100% { opacity: 1; translate: 0 0; scale: 1; }
        }
        @keyframes wfUiSecSweep {
            0%   { transform: scaleX(0); opacity: 0; }
            18%  { opacity: 1; }
            62%  { transform: scaleX(1); opacity: 0.95; }
            100% { transform: scaleX(1); opacity: 0; }
        }
        @keyframes wfUiSubSwap {
            0%   { opacity: 0.25; translate: calc(10px * var(--wf-dir, 1)) 0; }
            100% { opacity: 1; translate: 0 0; }
        }

        /* Logo GOTA.IO */
        @keyframes wfUiCelulaRespira {
            0%, 100% { translate: 0 0; scale: 1 1; }
            35%      { translate: 0 -3px; scale: 1.028 0.976; }
            70%      { translate: 0 -1px; scale: 0.986 1.02; }
        }
        @keyframes wfUiGelatina {
            0%   { scale: 1 1; }
            28%  { scale: 1.09 0.91; }
            52%  { scale: 0.945 1.06; }
            74%  { scale: 1.025 0.98; }
            100% { scale: 1 1; }
        }
        @keyframes wfUiLogoClick {
            0%   { scale: 1 1; rotate: 0deg; }
            22%  { scale: 0.85 1.15; rotate: -2.8deg; }
            50%  { scale: 1.13 0.89; rotate: 2.2deg; }
            76%  { scale: 0.97 1.03; rotate: -0.7deg; }
            100% { scale: 1 1; rotate: 0deg; }
        }

        /* Cursor exclusivo sobre GOTA.IO */
        @keyframes wfUiCursorGira {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
        }
        @keyframes wfUiCursorSnap {
            0%   { scale: 1; border-color: rgba(255, 255, 255, 0.95); }
            35%  { scale: 0.62; border-color: #ffffff; }
            100% { scale: 1.12; border-color: rgba(255, 255, 255, 0.78); }
        }
        @keyframes wfUiFxRing1 {
            0%   { transform: translate(-50%, -50%) scale3d(0.22, 0.22, 1); opacity: 0.95; }
            100% { transform: translate(-50%, -50%) scale3d(2.05, 2.05, 1); opacity: 0; }
        }
        @keyframes wfUiFxRing2 {
            0%   { transform: translate(-50%, -50%) scale3d(0.18, 0.18, 1); opacity: 0.75; }
            100% { transform: translate(-50%, -50%) scale3d(2.3, 2.3, 1); opacity: 0; }
        }
        @keyframes wfUiFxDot {
            0%   { transform: translate(-50%, -50%) scale3d(1.3, 1.3, 1); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale3d(0.1, 0.1, 1); opacity: 0; }
        }
        @keyframes wfUiFxSpark {
            0%   { transform: translate(-50%, -50%) rotate(var(--wf-ang, 0deg)) translate3d(8px, 0, 0) scaleX(1.25); opacity: 0.96; }
            65%  { opacity: 0.72; }
            100% { transform: translate(-50%, -50%) rotate(var(--wf-ang, 0deg)) translate3d(var(--wf-dist, 46px), 0, 0) scaleX(0.3); opacity: 0; }
        }

        /* Avatar pendular + anillo orbital */
        @keyframes wfUiAvatarRespira {
            0%, 100% { rotate: -1.6deg; scale: 1; }
            50%      { rotate: 1.6deg; scale: 1.032; }
        }
        @keyframes wfUiAnilloGira {
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
        }

        /* Corchetes tácticos en Play */
        @keyframes wfUiMiraTL {
            0%, 100% { transform: translate3d(-2px, -2px, 0); opacity: 0.52; }
            50%      { transform: translate3d(1px, 1px, 0); opacity: 1; }
        }
        @keyframes wfUiMiraBR {
            0%, 100% { transform: translate3d(2px, 2px, 0); opacity: 0.52; }
            50%      { transform: translate3d(-1px, -1px, 0); opacity: 1; }
        }
        @keyframes wfUiPlayRespira {
            0%, 100% { scale: 1; }
            50%      { scale: 1.016; }
        }

        /* Barra XP */
        @keyframes wfUiCargaXp {
            from { transform: translate3d(0, 0, 0); }
            to   { transform: translate3d(20px, 0, 0); }
        }

        /* Títulos: pulso + escáner */
        @keyframes wfUiPulsoVivo {
            0%, 100% { opacity: 1; scale: 1; }
            50%      { opacity: 0.35; scale: 0.78; }
        }
        @keyframes wfUiPulsoDoble {
            0%, 60%, 100% { opacity: 1; scale: 1; }
            15%           { opacity: 0.28; scale: 0.72; }
            30%           { opacity: 1; scale: 1.15; }
            45%           { opacity: 0.32; scale: 0.8; }
        }
        @keyframes wfUiEscanerTitulo {
            0%, 100% { transform: translate3d(-20px, 0, 0) scaleX(0.65); opacity: 0.35; }
            50%      { transform: translate3d(20px, 0, 0) scaleX(1.1); opacity: 0.95; }
        }
        @keyframes wfUiMuescaPulso {
            0%, 100% { opacity: 1; }
            50%      { opacity: 0.4; }
        }

        /* Redes sociales: ola sutil */
        @keyframes wfUiSocialOla {
            0%, 16%, 100% { translate: 0 0; }
            8%            { translate: 0 -4px; }
        }

        /* Input enfocado */
        @keyframes wfUiInputFocus {
            0%, 100% { outline-color: rgba(255, 255, 255, 0.35); }
            50%      { outline-color: rgba(255, 255, 255, 0.85); }
        }

        /* will-change temporal SOLO mientras dura una animación (0 VRAM en partida) */
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu,
        html[data-wf-ui-activo="1"] .wf-ui-popup-in,
        html[data-wf-ui-activo="1"] .wf-ui-switch-in,
        html[data-wf-ui-activo="1"] .wf-ui-subswap,
        html[data-wf-ui-activo="1"] .wf-ui-acc-open,
        html[data-wf-ui-activo="1"] #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-line,
        html[data-wf-ui-activo="1"] #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-c {
            will-change: transform, opacity;
        }

        /* Apagado instantáneo */
        html[data-wf-ui-activo="0"] .wf-ui-col,
        html[data-wf-ui-activo="0"] .wf-ui-modal,
        html[data-wf-ui-activo="0"] .wf-ui-modal-card,
        html[data-wf-ui-activo="0"] .wf-ui-logo,
        html[data-wf-ui-activo="0"] .wf-ui-avatar,
        html[data-wf-ui-activo="0"] .wf-ui-avatar-ring::after,
        html[data-wf-ui-activo="0"] .wf-ui-xp-fill,
        html[data-wf-ui-activo="0"] .wf-ui-xp-fill::after,
        html[data-wf-ui-activo="0"] .wf-ui-btn,
        html[data-wf-ui-activo="0"] .wf-ui-btn::before,
        html[data-wf-ui-activo="0"] .wf-ui-btn::after,
        html[data-wf-ui-activo="0"] .wf-ui-social,
        html[data-wf-ui-activo="0"] .wf-ui-social::before,
        html[data-wf-ui-activo="0"] .wf-ui-social::after,
        html[data-wf-ui-activo="0"] .wf-ui-srv-title::before,
        html[data-wf-ui-activo="0"] .wf-ui-srv-title::after,
        html[data-wf-ui-activo="0"] .wf-ui-sec-scan::before,
        html[data-wf-ui-activo="0"] .wf-ui-tab::after,
        html[data-wf-ui-activo="0"] .wf-ui-row,
        html[data-wf-ui-activo="0"] .wf-ui-opt-row,
        html[data-wf-ui-activo="0"] .wf-ui-opt-head,
        html[data-wf-ui-activo="0"] .wf-ui-opt-head::after,
        html[data-wf-ui-activo="0"] .wf-ui-ctrl-check,
        html[data-wf-ui-activo="0"] .wf-ui-ctrl-select,
        html[data-wf-ui-activo="0"] .wf-ui-ctrl-range,
        html[data-wf-ui-activo="0"] .wf-ui-ctrl-color,
        html[data-wf-ui-activo="0"] .wf-ui-hotkey-box,
        html[data-wf-ui-activo="0"] [data-wf-seccion="skins"] img,
        html[data-wf-ui-activo="0"] .wf-ui-cell0::before,
        html[data-wf-ui-activo="0"] .wf-ui-cellLast::after,
        html[data-wf-ui-activo="0"] .wf-ui-legal::after,
        html[data-wf-ui-activo="0"] #wf-ui-fx-wrap,
        html[data-wf-ui-activo="0"] #wf-ui-logo-cursor,
        html[data-wf-ui-activo="0"] #wf-ui-logo-cursor::after,
        html[data-wf-ui-activo="0"] #wf-ui-esc-hud {
            animation: none !important;
            transition: none !important;
        }
        html[data-wf-ui-activo="0"] .wf-ui-avatar-ring::after,
        html[data-wf-ui-activo="0"] .wf-ui-srv-title::before,
        html[data-wf-ui-activo="0"] .wf-ui-srv-title::after,
        html[data-wf-ui-activo="0"] .wf-ui-sec-scan::before,
        html[data-wf-ui-activo="0"] .wf-ui-btn::before,
        html[data-wf-ui-activo="0"] .wf-ui-btn::after,
        html[data-wf-ui-activo="0"] .wf-ui-opt-head::after,
        html[data-wf-ui-activo="0"] .wf-ui-social::before,
        html[data-wf-ui-activo="0"] .wf-ui-social::after,
        html[data-wf-ui-activo="0"] .wf-ui-tab::after,
        html[data-wf-ui-activo="0"] .wf-ui-cell0::before,
        html[data-wf-ui-activo="0"] .wf-ui-cellLast::after,
        html[data-wf-ui-activo="0"] .wf-ui-legal::after,
        html[data-wf-ui-activo="0"] #wf-ui-fx-wrap,
        html[data-wf-ui-activo="0"] #wf-ui-logo-cursor,
        html[data-wf-ui-activo="0"] #wf-ui-esc-hud {
            opacity: 0 !important;
        }
        html[data-wf-ui-activo="0"] #wf-ui-esc-hud {
            display: none !important;
        }
        html[data-wf-ui-activo="0"] .wf-ui-logo {
            transform: none !important;
        }

        /* =========================
           MARCO TÁCTICO AL VOLVER CON ESC
           ========================= */
        #wf-ui-esc-hud {
            display: none;
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 2147482980;
            overflow: hidden;
        }
        #wf-ui-esc-hud.wf-ui-esc-active {
            display: block;
        }
        #wf-ui-esc-hud .wf-esc-line {
            position: absolute;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.88) 50%, transparent 100%);
            transform-origin: center;
            opacity: 0;
        }
        #wf-ui-esc-hud .wf-esc-line-top { top: 0; }
        #wf-ui-esc-hud .wf-esc-line-bot { bottom: 0; }
        #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-line {
            animation: wfUiEscLine 0.56s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards;
        }
        #wf-ui-esc-hud .wf-esc-c {
            position: absolute;
            width: 20px;
            height: 20px;
            box-sizing: border-box;
            opacity: 0;
        }
        #wf-ui-esc-hud .wf-esc-tl { top: 18px; left: 18px; border-top: 2px solid rgba(255, 255, 255, 0.9); border-left: 2px solid rgba(255, 255, 255, 0.9); }
        #wf-ui-esc-hud .wf-esc-tr { top: 18px; right: 18px; border-top: 2px solid rgba(255, 255, 255, 0.9); border-right: 2px solid rgba(255, 255, 255, 0.9); }
        #wf-ui-esc-hud .wf-esc-bl { bottom: 18px; left: 18px; border-bottom: 2px solid rgba(255, 255, 255, 0.9); border-left: 2px solid rgba(255, 255, 255, 0.9); }
        #wf-ui-esc-hud .wf-esc-br { bottom: 18px; right: 18px; border-bottom: 2px solid rgba(255, 255, 255, 0.9); border-right: 2px solid rgba(255, 255, 255, 0.9); }
        #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-tl { animation: wfUiEscCornerTL 0.60s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards; }
        #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-tr { animation: wfUiEscCornerTR 0.60s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards; }
        #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-bl { animation: wfUiEscCornerBL 0.60s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards; }
        #wf-ui-esc-hud.wf-ui-esc-active .wf-esc-br { animation: wfUiEscCornerBR 0.60s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards; }

        /* =========================
           CURSOR Y EXPLOSIÓN EXCLUSIVOS DE GOTA.IO
           ========================= */
        #wf-ui-logo-cursor {
            position: fixed;
            left: 0;
            top: 0;
            width: 44px;
            height: 44px;
            border-radius: 999px;
            border: 1.5px solid rgba(255, 255, 255, 0.82);
            pointer-events: none;
            z-index: 2147482990;
            opacity: 0;
            box-sizing: border-box;
            transform: translate3d(-120px, -120px, 0) translate(-50%, -50%);
            transition: opacity 0.16s ease;
        }
        #wf-ui-logo-cursor::before {
            content: "";
            position: absolute;
            left: 50%;
            top: 50%;
            width: 4px;
            height: 4px;
            margin: -2px 0 0 -2px;
            border-radius: 999px;
            background: #ffffff;
            pointer-events: none;
        }
        #wf-ui-logo-cursor::after {
            content: "";
            position: absolute;
            inset: -6px;
            border-radius: 999px;
            border: 1px dashed rgba(255, 255, 255, 0.45);
            pointer-events: none;
            animation: wfUiCursorGira 6s linear infinite;
            animation-play-state: paused;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] #wf-ui-logo-cursor.wf-ui-cursor-on {
            opacity: 1;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] #wf-ui-logo-cursor.wf-ui-cursor-on::after {
            animation-play-state: running;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] #wf-ui-logo-cursor.wf-ui-cursor-snap {
            animation: wfUiCursorSnap 0.28s cubic-bezier(0.22, 1, 0.36, 1) 1;
        }

        #wf-ui-fx-wrap {
            position: fixed;
            left: 0;
            top: 0;
            width: 0;
            height: 0;
            pointer-events: none;
            z-index: 2147483000;
        }
        #wf-ui-fx-wrap .wf-ui-fx-ring1 {
            position: absolute;
            left: 0;
            top: 0;
            width: 36px;
            height: 36px;
            border-radius: 999px;
            border: 2px solid rgba(255, 255, 255, 0.94);
            opacity: 0;
            box-sizing: border-box;
        }
        #wf-ui-fx-wrap .wf-ui-fx-ring2 {
            position: absolute;
            left: 0;
            top: 0;
            width: 52px;
            height: 52px;
            border-radius: 999px;
            border: 1px solid rgba(244, 244, 245, 0.65);
            opacity: 0;
            box-sizing: border-box;
        }
        #wf-ui-fx-wrap .wf-ui-fx-dot {
            position: absolute;
            left: 0;
            top: 0;
            width: 10px;
            height: 10px;
            border-radius: 999px;
            background: #ffffff;
            opacity: 0;
        }
        #wf-ui-fx-wrap .wf-ui-fx-spark {
            position: absolute;
            left: 0;
            top: 0;
            width: 12px;
            height: 2px;
            border-radius: 999px;
            background: #f4f4f5;
            opacity: 0;
            transform-origin: center;
        }
        #wf-ui-fx-wrap.wf-ui-fx-activo .wf-ui-fx-ring1 { animation: wfUiFxRing1 0.42s cubic-bezier(0.22, 1, 0.36, 1) 1 forwards; }
        #wf-ui-fx-wrap.wf-ui-fx-activo .wf-ui-fx-ring2 { animation: wfUiFxRing2 0.52s cubic-bezier(0.22, 1, 0.36, 1) 60ms 1 forwards; }
        #wf-ui-fx-wrap.wf-ui-fx-activo .wf-ui-fx-dot   { animation: wfUiFxDot 0.28s cubic-bezier(0.22, 1, 0.36, 1) 1 forwards; }
        #wf-ui-fx-wrap.wf-ui-fx-activo .wf-ui-fx-spark { animation: wfUiFxSpark 0.44s cubic-bezier(0.22, 1, 0.36, 1) 1 forwards; }

        /* Título GOTA.IO */
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-logo {
            cursor: pointer;
            user-select: none;
            -webkit-user-drag: none;
            transform: perspective(560px) rotateX(var(--wf-ry, 0deg)) rotateY(var(--wf-rx, 0deg)) translate3d(var(--wf-lx, 0px), var(--wf-ly, 0px), 0);
            transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
            animation: wfUiCelulaRespira 4.4s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-logo {
            animation: wfUiLogoBoot 0.56s cubic-bezier(0.16, 1, 0.3, 1) 70ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-logo.wf-ui-logo-hovering {
            transition: transform 0.08s ease-out;
            animation: none;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-logo.wf-ui-logo-enter {
            animation: wfUiGelatina 0.46s cubic-bezier(0.22, 1, 0.36, 1) 1 !important;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-logo.wf-ui-logo-clicked {
            animation: wfUiLogoClick 0.48s cubic-bezier(0.22, 1, 0.36, 1) 1 !important;
        }

        /* =========================
           ENSAMBLAJE AL VOLVER CON ESC
           ========================= */
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu.wf-ui-col-1 {
            animation: wfUiEntrarIzq 0.48s cubic-bezier(0.16, 1, 0.3, 1) 45ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu.wf-ui-col-2 {
            animation: wfUiEntrarCen 0.48s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu.wf-ui-col-3 {
            animation: wfUiEntrarDer 0.48s cubic-bezier(0.16, 1, 0.3, 1) 85ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-stagger {
            animation: wfUiEntrarItem 0.32s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-delay, 0ms);
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-btn-play {
            animation: wfUiPlayBoot 0.50s cubic-bezier(0.16, 1, 0.3, 1) 120ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-btn-play.wf-ui-brackets::before {
            animation: wfUiPlayLockTL 0.48s cubic-bezier(0.16, 1, 0.3, 1) 180ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-btn-play.wf-ui-brackets::after {
            animation: wfUiPlayLockBR 0.48s cubic-bezier(0.16, 1, 0.3, 1) 180ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-avatar-ring::after {
            animation: wfUiRingBoot 0.56s cubic-bezier(0.16, 1, 0.3, 1) 110ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-xp-fill {
            transform-origin: left center;
            animation: wfUiXpBoot 0.52s cubic-bezier(0.16, 1, 0.3, 1) 140ms backwards;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-en-menu .wf-ui-social {
            animation: wfUiSocialBoot 0.40s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: calc(160ms + var(--wf-ui-sdelay, 0ms) * 0.32);
        }

        /* =========================
           MODALES Y CAMBIO ESTÉTICO POR SECCIÓN
           ========================= */
        html[data-wf-ui-activo="1"][data-wf-ui-modal="1"] .wf-ui-modal.wf-ui-popup-in {
            animation: wfUiPopupIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) 0ms backwards;
        }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="servers"]    { animation: wfUiSecServers 0.34s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="theme"]      { animation: wfUiSecTheme 0.40s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="options"]    { animation: wfUiSecOptions 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="hotkeys"]    { animation: wfUiSecHotkeys 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="cell-panel"] { animation: wfUiSecCell 0.38s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="skins"]      { animation: wfUiSecSkins 0.38s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="profile"]    { animation: wfUiSecProfile 0.36s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="social"]     { animation: wfUiSecSocial 0.36s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion="custom"]     { animation: wfUiSecCustom 0.32s cubic-bezier(0.16, 1, 0.3, 1) 0ms backwards; }

        /* Línea escáner superior al cambiar entre opciones */
        .wf-ui-sec-scan.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-sec-scan::before {
            content: "";
            position: absolute;
            top: 0;
            left: 10px;
            right: 10px;
            height: 2px;
            border-radius: 999px;
            background: var(--wf-sec-col, #f4f4f5);
            transform: scaleX(0);
            transform-origin: var(--wf-scan-origin, left center);
            opacity: 0;
            pointer-events: none;
            z-index: 5;
        }
        html[data-wf-ui-activo="1"] .wf-ui-sec-scan.wf-ui-switch-in::before {
            animation: wfUiSecSweep 0.46s cubic-bezier(0.16, 1, 0.3, 1) 1 forwards;
        }

        /* Cambio entre sub-pestañas internas y acordeones */
        html[data-wf-ui-activo="1"] .wf-ui-subswap {
            animation: wfUiSubSwap 0.24s cubic-bezier(0.16, 1, 0.3, 1) 1 backwards;
        }
        html[data-wf-ui-activo="1"] .wf-ui-acc-open {
            animation: wfUiAccOpen 0.22s cubic-bezier(0.16, 1, 0.3, 1) 1 backwards;
        }

        html[data-wf-ui-activo="1"] .wf-ui-popup-in .wf-ui-stagger,
        html[data-wf-ui-activo="1"] .wf-ui-switch-in .wf-ui-stagger {
            animation: wfUiEntrarItem 0.28s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-delay, 0ms);
        }

        /* Cascada de filas:Servers direccional + firma propia en Options/Hotkeys/Theme/Cell/Skins */
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"].wf-ui-rows-in .wf-ui-row-stagger,
        html[data-wf-ui-activo="1"] .wf-ui-modal.wf-ui-rows-in .wf-ui-row-stagger {
            animation: wfUiFilaEntrar 0.26s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="options"].wf-ui-rows-in .wf-ui-opt-stagger {
            animation: wfUiOptDrop 0.24s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="hotkeys"].wf-ui-rows-in .wf-ui-opt-stagger {
            animation: wfUiOptKeyIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="theme"].wf-ui-rows-in .wf-ui-opt-stagger {
            animation: wfUiOptBloom 0.28s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="cell-panel"].wf-ui-rows-in .wf-ui-opt-stagger {
            animation: wfUiOptCellPop 0.28s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="skins"].wf-ui-rows-in .wf-ui-opt-stagger {
            animation: wfUiOptLift 0.26s cubic-bezier(0.16, 1, 0.3, 1) backwards;
            animation-delay: var(--wf-ui-rdelay, 0ms);
        }

        /* =========================
           ANIMACIONES LIMPIAS DENTRO DE OPTIONS, HOTKEYS, THEME, CELL PANEL Y SKINS
           (Sin barras verticales encima del texto)
           ========================= */
        .wf-ui-opt-head.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-head {
            border-radius: 5px;
            transition:
                translate 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                background-color 0.18s ease,
                opacity 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-head:hover {
            translate: 2px 0;
            background-color: rgba(255, 255, 255, 0.045);
            background-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 9%, transparent);
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-head:active {
            scale: 0.985;
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-head.wf-ui-head-line::after {
            content: "";
            position: absolute;
            left: 8px;
            right: 8px;
            bottom: 0;
            height: 1px;
            border-radius: 999px;
            background: var(--wf-sec-col, #f4f4f5);
            opacity: 0.72;
            transform: scaleX(0);
            transform-origin: center;
            transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
            pointer-events: none;
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-head.wf-ui-head-line:hover::after {
            transform: scaleX(1);
        }

        /* Filas de ajustes: resalte limpio en fondo + micro-avance lateral (cero barras sueltas) */
        html[data-wf-ui-activo="1"] .wf-ui-opt-row {
            border-radius: 5px;
            transition:
                translate 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                background-color 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-opt-row:hover {
            translate: 2.5px 0;
            background-color: rgba(255, 255, 255, 0.038);
            background-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 7%, transparent);
        }

        /* Checkboxes y Radios */
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-check {
            cursor: pointer;
            transition: scale 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-check:hover {
            scale: 1.14;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-check:active {
            scale: 0.84;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-check.wf-ui-ctrl-pop {
            animation: wfUiCheckPop 0.26s cubic-bezier(0.22, 1, 0.36, 1) 1;
        }

        /* Select / Dropdowns */
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-select {
            outline: 1px solid transparent;
            outline-offset: 0px;
            transition:
                translate 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                scale 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                outline-color 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-select:hover {
            translate: 0 -1px;
            outline-color: rgba(255, 255, 255, 0.32);
            outline-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 52%, transparent);
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-select:focus {
            outline-color: var(--wf-sec-col, #f4f4f5);
        }

        /* Sliders (range) */
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-range {
            transition: scale 0.14s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-range:hover {
            scale: 1.018;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-range::-webkit-slider-thumb {
            transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-range:hover::-webkit-slider-thumb {
            transform: scale(1.16);
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-range:active::-webkit-slider-thumb {
            transform: scale(0.95);
        }

        /* Color pickers (Theme / Cell Panel) */
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-color {
            cursor: pointer;
            outline: 1px solid transparent;
            outline-offset: 1px;
            transition:
                scale 0.15s cubic-bezier(0.22, 1, 0.36, 1),
                outline-color 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-color:hover {
            scale: 1.1;
            outline-color: var(--wf-sec-col, #f4f4f5);
        }
        html[data-wf-ui-activo="1"] .wf-ui-ctrl-color:active {
            scale: 0.92;
        }

        /* Hotkeys: efecto keycap táctil */
        html[data-wf-ui-activo="1"] .wf-ui-hotkey-box {
            outline: 1px solid transparent;
            outline-offset: 0px;
            transition:
                translate 0.13s cubic-bezier(0.22, 1, 0.36, 1),
                scale 0.13s cubic-bezier(0.22, 1, 0.36, 1),
                outline-color 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-hotkey-box:hover {
            translate: 0 -1.5px;
            scale: 1.045;
            outline-color: rgba(196, 181, 253, 0.65);
        }
        html[data-wf-ui-activo="1"] .wf-ui-hotkey-box:active {
            translate: 0 1.5px;
            scale: 0.94;
        }
        html[data-wf-ui-activo="1"] .wf-ui-hotkey-box:focus {
            outline-offset: 1px;
            animation: wfUiHotkeyFocus 1.4s ease-in-out infinite;
        }

        /* Skins: micro-zoom puro CSS sin bucles JS */
        html[data-wf-ui-activo="1"] [data-wf-seccion="skins"] img:not(.wf-ui-logo):not(.wf-ui-avatar) {
            outline: 1.5px solid transparent;
            outline-offset: 2px;
            transition:
                scale 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                translate 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                outline-color 0.16s ease;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="skins"] img:not(.wf-ui-logo):not(.wf-ui-avatar):hover {
            scale: 1.08;
            translate: 0 -2px;
            outline-color: rgba(252, 211, 77, 0.78);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="skins"] img:not(.wf-ui-logo):not(.wf-ui-avatar):active {
            scale: 0.96;
        }

        /* Micro-acento en contorno de columnas, modales y tarjetas según sección */
        html[data-wf-ui-activo="1"] .wf-ui-col,
        html[data-wf-ui-activo="1"] .wf-ui-modal {
            outline: 1px solid transparent;
            outline-offset: 0px;
            transition: outline-color 0.24s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-col:hover,
        html[data-wf-ui-activo="1"] .wf-ui-modal:hover {
            outline-color: rgba(255, 255, 255, 0.16);
            outline-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 28%, transparent);
        }
        html[data-wf-ui-activo="1"] .wf-ui-switch-in[data-wf-seccion] {
            outline-color: rgba(255, 255, 255, 0.34);
            outline-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 48%, transparent);
        }
        html[data-wf-ui-activo="1"] .wf-ui-modal-card {
            outline: 1px solid transparent;
            outline-offset: 0px;
            transition: translate 0.16s cubic-bezier(0.22, 1, 0.36, 1), outline-color 0.18s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-modal-card:hover {
            translate: 2px -1px;
            outline-color: rgba(255, 255, 255, 0.22);
            outline-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 32%, transparent);
        }

        /* =========================
           AVATAR Y ANILLO ORBITAL
           ========================= */
        html[data-wf-ui-activo="1"] .wf-ui-avatar {
            animation: wfUiAvatarRespira 5s ease-in-out infinite;
            transition: scale 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        html[data-wf-ui-activo="1"] .wf-ui-avatar:hover {
            scale: 1.06;
        }
        .wf-ui-avatar-ring.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-avatar-ring::after {
            content: "";
            position: absolute;
            inset: -4px;
            border-radius: 50%;
            border: 1.5px solid transparent;
            border-top-color: rgba(255, 255, 255, 0.72);
            border-right-color: rgba(255, 255, 255, 0.2);
            pointer-events: none;
            animation: wfUiAnilloGira 11s linear infinite;
            transition: border-top-color 0.18s ease, border-right-color 0.18s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-avatar-ring:hover::after {
            border-top-color: #ffffff;
            border-right-color: rgba(255, 255, 255, 0.6);
            animation-duration: 3.5s;
        }

        /* =========================
           BARRA DE XP / PROGRESO
           ========================= */
        .wf-ui-xp-fill.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-xp-fill {
            overflow: hidden !important;
            border-radius: inherit;
        }
        html[data-wf-ui-activo="1"] .wf-ui-xp-fill::after {
            content: "";
            position: absolute;
            top: 0;
            bottom: 0;
            left: -20px;
            width: calc(100% + 20px);
            background-image: linear-gradient(
                -45deg,
                rgba(255, 255, 255, 0.24) 25%,
                transparent 25%,
                transparent 50%,
                rgba(255, 255, 255, 0.24) 50%,
                rgba(255, 255, 255, 0.24) 75%,
                transparent 75%,
                transparent
            );
            background-size: 20px 20px;
            pointer-events: none;
            animation: wfUiCargaXp 1.5s linear infinite;
        }

        /* =========================
           BOTONES DEL MENÚ Y PANELES (SHOP PROTEGIDO)
           ========================= */
        .wf-ui-btn.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn {
            transition:
                translate 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                scale 0.14s cubic-bezier(0.22, 1, 0.36, 1),
                rotate 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.14s ease,
                outline-color 0.18s ease,
                outline-offset 0.18s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn:hover {
            translate: 0 -1.5px;
            scale: 1.02;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn:active {
            translate: 0 1px;
            scale: 0.96;
        }

        /* Opción activa del menú: limpia, pegada al borde y con corchetes de color */
        html[data-wf-ui-activo="1"] .wf-ui-btn.wf-ui-nav-activa {
            outline: 1px solid rgba(255, 255, 255, 0.42);
            outline: 1px solid color-mix(in srgb, var(--wf-sec-col, #ffffff) 48%, transparent);
            outline-offset: 0px;
            translate: 0 -1px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn.wf-ui-nav-activa.wf-ui-brackets::before,
        html[data-wf-ui-activo="1"] .wf-ui-btn.wf-ui-nav-activa.wf-ui-brackets::after {
            opacity: 0.95;
            border-color: var(--wf-sec-col, #ffffff);
            transform: translate3d(0, 0, 0);
        }

        /* Back */
        html[data-wf-ui-activo="1"] .wf-ui-btn-back:hover {
            translate: -3.5px 0;
            scale: 1.05;
        }

        /* Close ICONO (×, ✕) sí gira 90° */
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-icon:hover {
            translate: 0 0;
            rotate: 90deg;
            scale: 1.08;
        }

        /* Close TEXTO (Close / Cerrar en Profile, etc.): horizontal limpio, cero rotación */
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text {
            outline: 1px solid transparent;
            outline-offset: 0px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text:hover {
            translate: 0 -1.5px;
            scale: 1.03;
            rotate: 0deg;
            outline-color: rgba(255, 255, 255, 0.48);
            outline-color: color-mix(in srgb, var(--wf-sec-col, #ffffff) 62%, transparent);
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text:active {
            translate: 0 1px;
            scale: 0.96;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines::before,
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines::after {
            content: "";
            position: absolute;
            left: 16%;
            right: 16%;
            height: 1.5px;
            border-radius: 999px;
            background: var(--wf-sec-col, #f4f4f5);
            transform: scaleX(0);
            transform-origin: center;
            opacity: 0;
            pointer-events: none;
            transition:
                transform 0.2s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines::before { top: 3px; }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines::after  { bottom: 3px; }
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines:hover::before,
        html[data-wf-ui-activo="1"] .wf-ui-btn-close-text.wf-ui-close-lines:hover::after {
            transform: scaleX(1);
            opacity: 0.92;
        }

        /* Botón protegido (ej. Shop): sin ::before/::after, sin overflow, sin position */
        html[data-wf-ui-activo="1"] .wf-ui-btn-safe {
            outline: 1px solid transparent;
            outline-offset: 0px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-safe:hover {
            outline-color: rgba(255, 255, 255, 0.72);
            outline-offset: 2px;
        }

        /* Corchetes tácticos */
        html[data-wf-ui-activo="1"] .wf-ui-brackets::before,
        html[data-wf-ui-activo="1"] .wf-ui-brackets::after {
            content: "";
            position: absolute;
            width: 8px;
            height: 8px;
            pointer-events: none;
            opacity: 0;
            box-sizing: border-box;
            transition:
                transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.16s ease,
                border-color 0.18s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets:not(.wf-ui-btn-spec)::before {
            top: 3px;
            left: 3px;
            border-top: 2px solid rgba(255, 255, 255, 0.94);
            border-left: 2px solid rgba(255, 255, 255, 0.94);
            border-top-left-radius: 3px;
            transform: translate3d(-4px, -4px, 0);
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets:not(.wf-ui-btn-spec)::after {
            bottom: 3px;
            right: 3px;
            border-bottom: 2px solid rgba(255, 255, 255, 0.94);
            border-right: 2px solid rgba(255, 255, 255, 0.94);
            border-bottom-right-radius: 3px;
            transform: translate3d(4px, 4px, 0);
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets.wf-ui-btn-spec::before {
            top: 3px;
            right: 3px;
            opacity: 0.28;
            border-top: 2px solid rgba(255, 255, 255, 0.94);
            border-right: 2px solid rgba(255, 255, 255, 0.94);
            border-top-right-radius: 3px;
            transform: translate3d(3px, -3px, 0);
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets.wf-ui-btn-spec::after {
            bottom: 3px;
            left: 3px;
            opacity: 0.28;
            border-bottom: 2px solid rgba(255, 255, 255, 0.94);
            border-left: 2px solid rgba(255, 255, 255, 0.94);
            border-bottom-left-radius: 3px;
            transform: translate3d(-3px, 3px, 0);
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets:hover::before,
        html[data-wf-ui-activo="1"] .wf-ui-brackets:hover::after {
            opacity: 1;
            transform: translate3d(0, 0, 0);
        }
        html[data-wf-ui-activo="1"] .wf-ui-brackets:not(.wf-ui-btn-spec):active::before { transform: translate3d(1.5px, 1.5px, 0); }
        html[data-wf-ui-activo="1"] .wf-ui-brackets:not(.wf-ui-btn-spec):active::after  { transform: translate3d(-1.5px, -1.5px, 0); }
        html[data-wf-ui-activo="1"] .wf-ui-brackets.wf-ui-btn-spec:active::before       { transform: translate3d(-1.5px, 1.5px, 0); }
        html[data-wf-ui-activo="1"] .wf-ui-brackets.wf-ui-btn-spec:active::after        { transform: translate3d(1.5px, -1.5px, 0); }

        /* Play */
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-btn-play {
            animation: wfUiPlayRespira 2.6s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-btn-play:hover,
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-btn-play:active {
            animation: none;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-btn-play.wf-ui-brackets::before {
            width: 10px;
            height: 10px;
            border-top-color: #ffffff;
            border-left-color: #ffffff;
            animation: wfUiMiraTL 2.1s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-btn-play.wf-ui-brackets::after {
            width: 10px;
            height: 10px;
            border-bottom-color: #ffffff;
            border-right-color: #ffffff;
            animation: wfUiMiraBR 2.1s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"] .wf-ui-btn-play.wf-ui-brackets:hover::before,
        html[data-wf-ui-activo="1"] .wf-ui-btn-play.wf-ui-brackets:hover::after {
            animation: none;
            opacity: 1;
            transform: translate3d(0, 0, 0);
        }

        /* =========================
           INPUTS
           ========================= */
        html[data-wf-ui-activo="1"] .wf-ui-input {
            outline: 1.5px solid transparent;
            outline-offset: 0px;
            transition:
                scale 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                translate 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                outline-color 0.18s ease,
                outline-offset 0.18s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-input:hover {
            translate: 0 -1px;
            outline-color: rgba(255, 255, 255, 0.25);
        }
        html[data-wf-ui-activo="1"] .wf-ui-input:focus {
            translate: 0 -1px;
            scale: 1.02;
            outline-offset: 1px;
            animation: wfUiInputFocus 2.2s ease-in-out infinite;
        }

        /* =========================
           REDES SOCIALES Y LEGALES
           ========================= */
        .wf-ui-social.wf-ui-rel,
        .wf-ui-legal.wf-ui-rel {
            position: relative;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition:
                translate 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                scale 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                rotate 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.16s ease;
        }
        html[data-wf-ui-activo="1"][data-wf-ui-menu="1"] .wf-ui-social {
            animation: wfUiSocialOla 6.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
            animation-delay: var(--wf-ui-sdelay, 0ms);
        }
        html[data-wf-ui-activo="1"] .wf-ui-social:hover {
            animation: none !important;
            translate: 0 -5px;
            scale: 1.2;
            rotate: -6deg;
            z-index: 25;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social.wf-ui-social-even:hover {
            rotate: 6deg;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social:active {
            scale: 0.9;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social.wf-ui-social-halo::before {
            content: "";
            position: absolute;
            inset: -6px;
            border-radius: 999px;
            border: 1.5px solid var(--wf-ui-s-col, rgba(244, 244, 245, 0.85));
            opacity: 0;
            transform: scale3d(0.62, 0.62, 1);
            pointer-events: none;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social.wf-ui-social-halo:hover::before {
            opacity: 0.92;
            transform: scale3d(1.06, 1.06, 1);
        }
        html[data-wf-ui-activo="1"] .wf-ui-social.wf-ui-social-tip[data-wf-label]::after {
            content: attr(data-wf-label);
            position: absolute;
            bottom: calc(100% + 10px);
            left: 50%;
            padding: 2px 7px;
            border-radius: 5px;
            background: #0b0b0c;
            border: 1px solid var(--wf-ui-s-col, #3f3f46);
            color: #f4f4f5;
            font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.2px;
            line-height: 1.3;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            z-index: 30;
            transform: translate3d(-50%, 6px, 0) scale3d(0.9, 0.9, 1);
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-social.wf-ui-social-tip[data-wf-label]:hover::after {
            opacity: 1;
            transform: translate3d(-50%, 0, 0) scale3d(1, 1, 1);
        }
        html[data-wf-ui-activo="1"] .wf-ui-legal {
            transition: translate 0.14s ease, opacity 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-legal:hover {
            translate: 0 -1px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-legal.wf-ui-legal-line::after {
            content: "";
            position: absolute;
            left: 0;
            right: 0;
            bottom: -1px;
            height: 1px;
            background: currentColor;
            opacity: 0.75;
            transform: scaleX(0);
            transform-origin: center;
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
            pointer-events: none;
        }
        html[data-wf-ui-activo="1"] .wf-ui-legal.wf-ui-legal-line:hover::after {
            transform: scaleX(1);
        }

        /* =========================
           TÍTULOS (FORMA + ACENTO POR SECCIÓN), TABS Y FILAS DE SERVERS
           ========================= */
        .wf-ui-srv-title.wf-ui-rel,
        .wf-ui-tab.wf-ui-rel,
        .wf-ui-cell0.wf-ui-rel,
        .wf-ui-cellLast.wf-ui-rel {
            position: relative;
        }

        html[data-wf-ui-activo="1"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            content: "";
            display: inline-block;
            width: 6px;
            height: 6px;
            margin-right: 7px;
            vertical-align: middle;
            border-radius: 50%;
            background: var(--wf-sec-col, #f4f4f5);
            box-sizing: border-box;
            pointer-events: none;
            animation: wfUiPulsoVivo 2s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="options"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            border-radius: 1.5px;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="theme"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            width: 7px;
            height: 7px;
            background: transparent;
            border: 1.5px solid var(--wf-sec-col, #7dd3fc);
            outline: 1px solid rgba(125, 211, 252, 0.4);
            outline-offset: 1px;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="hotkeys"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            width: 9px;
            height: 6px;
            border-radius: 2px;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="cell-panel"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            width: 7px;
            height: 7px;
            background: transparent;
            border: 1.5px solid var(--wf-sec-col, #93c5fd);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="skins"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            width: 6px;
            height: 6px;
            border-radius: 1px;
            rotate: 45deg;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="social"] .wf-ui-srv-title.wf-ui-srv-dot::before {
            animation-name: wfUiPulsoDoble;
        }

        html[data-wf-ui-activo="1"] .wf-ui-srv-title.wf-ui-srv-scan::after {
            content: "";
            position: absolute;
            left: 50%;
            bottom: -2px;
            width: 44px;
            height: 1.5px;
            margin-left: -22px;
            border-radius: 999px;
            background: var(--wf-sec-col, #f4f4f5);
            pointer-events: none;
            animation: wfUiEscanerTitulo 3.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }

        html[data-wf-ui-activo="1"] .wf-ui-tab {
            transition: translate 0.14s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease, scale 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-tab.wf-ui-tab-line::after {
            content: "";
            position: absolute;
            left: 10%;
            right: 10%;
            bottom: 0;
            height: 2px;
            border-radius: 999px;
            background: var(--wf-sec-col, currentColor);
            transform: scaleX(0);
            transform-origin: center;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
            pointer-events: none;
        }
        html[data-wf-ui-activo="1"] .wf-ui-tab:hover { translate: 0 -1px; }
        html[data-wf-ui-activo="1"] .wf-ui-tab:active { scale: 0.96; }
        html[data-wf-ui-activo="1"] .wf-ui-tab.wf-ui-tab-line:hover::after,
        html[data-wf-ui-activo="1"] .wf-ui-tab.wf-ui-tab-line.wf-ui-tab-activa::after {
            transform: scaleX(1);
        }

        html[data-wf-ui-activo="1"] .wf-ui-th {
            transition: opacity 0.14s ease, translate 0.14s ease;
        }
        html[data-wf-ui-activo="1"] .wf-ui-th:hover { translate: 0 -1px; }

        /* Filas e indicadores laterales ESTRICTAMENTE para Servers */
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row {
            transition:
                translate 0.13s cubic-bezier(0.22, 1, 0.36, 1),
                scale 0.12s cubic-bezier(0.22, 1, 0.36, 1);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row:hover {
            translate: 4px 0;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row:active {
            scale: 0.99;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-cell0::before {
            content: "";
            position: absolute;
            left: -4px;
            top: 2px;
            bottom: 2px;
            width: 2.5px;
            border-radius: 2px;
            background: var(--wf-sec-col, #f4f4f5);
            transform: scaleY(0);
            transform-origin: center;
            transition: transform 0.15s cubic-bezier(0.22, 1, 0.36, 1);
            pointer-events: none;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row:hover .wf-ui-cell0::before {
            transform: scaleY(1);
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row-activa .wf-ui-cell0::before {
            transform: scaleY(1);
            animation: wfUiMuescaPulso 2s ease-in-out infinite;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-cellLast.wf-ui-chev::after {
            content: "";
            position: absolute;
            right: 2px;
            top: 50%;
            width: 5px;
            height: 5px;
            margin-top: -3px;
            border-top: 1.5px solid var(--wf-sec-col, #f4f4f5);
            border-right: 1.5px solid var(--wf-sec-col, #f4f4f5);
            opacity: 0;
            pointer-events: none;
            transform: translate3d(-6px, 0, 0) rotate(45deg);
            transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.14s ease;
        }
        html[data-wf-ui-activo="1"] [data-wf-seccion="servers"] .wf-ui-row:hover .wf-ui-cellLast.wf-ui-chev::after {
            opacity: 0.9;
            transform: translate3d(0, 0, 0) rotate(45deg);
        }

        /* Scrollbars oscuros minimalistas */
        html[data-wf-ui-activo="1"] .wf-ui-scroll::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-scroll::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.03);
            border-radius: 999px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-scroll::-webkit-scrollbar-thumb {
            background: #3f3f46;
            border-radius: 999px;
        }
        html[data-wf-ui-activo="1"] .wf-ui-scroll::-webkit-scrollbar-thumb:hover {
            background: #71717a;
        }

        /* Pausa total durante la partida */
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-logo,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-avatar,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-avatar-ring::after,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-xp-fill::after,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-btn-play,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-btn-play::before,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-btn-play::after,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-social,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-srv-title::before,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-srv-title::after,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-row-activa .wf-ui-cell0::before,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-input:focus,
        html[data-wf-ui-menu="0"][data-wf-ui-modal="0"] .wf-ui-hotkey-box:focus {
            animation-play-state: paused !important;
        }
        html[data-wf-ui-menu="0"] .wf-ui-col .wf-ui-logo,
        html[data-wf-ui-menu="0"] .wf-ui-col .wf-ui-social,
        html[data-wf-ui-menu="0"] .wf-ui-col .wf-ui-btn-play {
            animation-play-state: paused !important;
        }

        /* =========================
           INTERRUPTOR ÚNICO EN EL MENÚ
           ========================= */
        #wf-ui-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex: 0 0 auto;
            flex-basis: 100%;
            grid-column: 1 / -1;
            width: calc(100% - 10px);
            max-width: 100%;
            margin: 8px auto 4px auto;
            padding: 6px 10px;
            background: #0b0b0c;
            border: 1px solid #2b2b31;
            border-radius: 7px;
            color: #f4f4f5;
            font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 11.5px;
            font-weight: 600;
            letter-spacing: 0.25px;
            cursor: pointer;
            user-select: none;
            box-sizing: border-box;
            transition: background 0.14s ease, border-color 0.14s ease, scale 0.14s cubic-bezier(0.22, 1, 0.36, 1);
        }
        #wf-ui-toggle:hover { background: #17171b; border-color: #52525b; }
        #wf-ui-toggle:active { scale: 0.975; }
        #wf-ui-toggle .wf-ui-izq { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }
        #wf-ui-toggle .wf-ui-indicador {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #71717a;
            transition: background 0.16s ease;
        }
        #wf-ui-toggle[aria-pressed="true"] .wf-ui-indicador { background: #f4f4f5; }
        #wf-ui-toggle .wf-ui-switch {
            position: relative;
            width: 32px;
            height: 17px;
            flex-shrink: 0;
            border-radius: 999px;
            background: #1d1d22;
            border: 1px solid #35353d;
            transition: background 0.16s ease, border-color 0.16s ease;
        }
        #wf-ui-toggle .wf-ui-switch::before {
            content: "";
            position: absolute;
            top: 2px;
            left: 2px;
            width: 11px;
            height: 11px;
            border-radius: 50%;
            background: #a1a1aa;
            transform: translate3d(0, 0, 0);
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease;
        }
        #wf-ui-toggle[aria-pressed="true"] .wf-ui-switch { background: #f4f4f5; border-color: #f4f4f5; }
        #wf-ui-toggle[aria-pressed="true"] .wf-ui-switch::before { background: #0b0b0c; transform: translate3d(15px, 0, 0); }
    `;

    const hoja = document.createElement('style');
    hoja.id = 'wf-ui-estilos';
    hoja.textContent = ESTILOS_CSS;
    (document.head || RAIZ).appendChild(hoja);

    /* =========================
       UTILIDADES
       ========================= */
    function esDelSistemaWarfre(el) {
        if (!el) return false;
        if (el.id && el.id.startsWith('wf-')) return true;
        return Boolean(el.closest('#wf-panel-colores, #wf-ui-toggle, #wf-aviso-estado, #wf-ui-fx-wrap, #wf-ui-logo-cursor, #wf-ui-esc-hud'));
    }

    function esHudExcluido(el) {
        if (!el || esDelSistemaWarfre(el)) return true;
        return Boolean(el.closest(SELECTOR_HUD_EXCLUSION));
    }

    function tienePseudoNativo(el, pseudo) {
        try {
            const st = getComputedStyle(el, pseudo);
            const c = (st.content || '').trim();
            if (c && c !== 'none' && c !== 'normal' && c !== '""' && c !== "''") return true;
            if (st.backgroundImage && st.backgroundImage !== 'none') return true;
            return false;
        } catch {
            return true;
        }
    }

    function esProtegidoShop(el, modoContenedor = false) {
        if (!el) return true;
        const txt = el.tagName === 'INPUT' ? el.value : (el.textContent || '');
        const revisarTexto = !modoContenedor && (
            el.tagName === 'BUTTON' ||
            el.tagName === 'A' ||
            el.tagName === 'INPUT' ||
            txt.length <= 48
        );
        const firma = [
            revisarTexto ? txt : '',
            el.id,
            typeof el.className === 'string' ? el.className : '',
            el.getAttribute('href'),
            el.getAttribute('title'),
            el.getAttribute('aria-label')
        ].filter(Boolean).join(' ');

        if (REGEX_PROTEC_SHOP.test(firma)) return true;
        if (!modoContenedor && (el.hasAttribute('data-tooltip') || el.hasAttribute('data-tip') || el.hasAttribute('aria-describedby'))) {
            return true;
        }
        return Boolean(el.closest(SELECTOR_SHOP_EXCLUSION));
    }

    function estaOcultoEnCadena(el, { ignorarOpacidadPropia = false } = {}) {
        let cur = el;
        while (cur && cur !== RAIZ) {
            if (cur.hidden) return true;
            if (cur !== document.body && cur.getAttribute('aria-hidden') === 'true') return true;
            if (cur.style) {
                if (cur.style.display === 'none' || cur.style.visibility === 'hidden' || cur.style.opacity === '0') {
                    return true;
                }
            }
            const st = getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden') return true;

            const esAnimPropia = ignorarOpacidadPropia && cur === el && (
                cur.classList.contains('wf-ui-en-menu') ||
                cur.classList.contains('wf-ui-popup-in') ||
                cur.classList.contains('wf-ui-switch-in')
            );

            if (!esAnimPropia && parseFloat(st.opacity) <= 0.02) {
                const btnPlay = refsActuales.btnPlay;
                const tp = typeof st.transitionProperty === 'string' ? st.transitionProperty : '';
                const recienAbriendo = (
                    cur.style && cur.style.opacity === '1'
                ) || (
                    st.pointerEvents !== 'none' &&
                    (tp.includes('opacity') || tp === 'all') &&
                    parseFloat(st.transitionDuration) > 0 &&
                    btnPlay &&
                    cur.contains(btnPlay) &&
                    getComputedStyle(btnPlay).pointerEvents !== 'none'
                );
                if (!recienAbriendo) return true;
            }
            cur = cur.parentElement;
        }
        return false;
    }

    function esVisible(el, minSize = 6, ignorarOpacidadPropia = false) {
        if (!el || !el.isConnected || el.getClientRects().length === 0) return false;
        const r = el.getBoundingClientRect();
        if (r.width < minSize || r.height < minSize) return false;
        return !estaOcultoEnCadena(el, { ignorarOpacidadPropia });
    }

    function obtenerAncestroComun(a, b) {
        if (!a) return b || null;
        if (!b) return a;
        const vistos = new Set();
        let cur = a;
        while (cur) {
            vistos.add(cur);
            cur = cur.parentElement;
        }
        cur = b;
        while (cur) {
            if (vistos.has(cur)) return cur;
            cur = cur.parentElement;
        }
        return null;
    }

    function contieneAlguno(contenedor, nodos) {
        return nodos.some((n) => n && n !== contenedor && contenedor.contains(n));
    }

    function buscarPorTexto(regex, { permitirDiv = true, maxW = 360, maxH = 96 } = {}) {
        for (const el of document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"], a')) {
            if (esHudExcluido(el) || !esVisible(el)) continue;
            const txt = limpiarTexto(el.tagName === 'INPUT' ? el.value : el.textContent);
            if (regex.test(txt)) return el;
        }
        if (!permitirDiv) return null;

        for (const el of document.querySelectorAll('div, span, li')) {
            if (esHudExcluido(el) || el.children.length > 1 || !esVisible(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 28 || r.width > maxW || r.height < 14 || r.height > maxH) continue;
            if (regex.test(limpiarTexto(el.textContent))) return el;
        }
        return null;
    }

    function subirAColumna(inicio, { evitar, minW, minH, maxW, maxH }) {
        if (!inicio) return null;
        let cur = inicio;
        let mejor = null;

        while (cur && cur !== document.body && cur !== RAIZ) {
            if (contieneAlguno(cur, evitar) || cur.querySelector('canvas')) break;
            if (esHudExcluido(cur)) break;

            const r = cur.getBoundingClientRect();
            if (r.width > maxW || r.height > maxH) break;
            if (r.width >= minW && r.height >= minH) {
                mejor = cur;
            }
            cur = cur.parentElement;
        }
        return mejor;
    }

    /* =========================
       MARCO TÁCTICO AL VOLVER CON ESC
       ========================= */
    function asegurarEscHud() {
        if (escHudEl && escHudEl.isConnected) return escHudEl;
        escHudEl = document.createElement('div');
        escHudEl.id = 'wf-ui-esc-hud';
        escHudEl.setAttribute('aria-hidden', 'true');
        escHudEl.innerHTML =
            '<div class="wf-esc-line wf-esc-line-top"></div>' +
            '<div class="wf-esc-line wf-esc-line-bot"></div>' +
            '<div class="wf-esc-c wf-esc-tl"></div>' +
            '<div class="wf-esc-c wf-esc-tr"></div>' +
            '<div class="wf-esc-c wf-esc-bl"></div>' +
            '<div class="wf-esc-c wf-esc-br"></div>';
        (document.body || RAIZ).appendChild(escHudEl);
        return escHudEl;
    }

    function dispararEscHud() {
        if (!activo) return;
        const hud = asegurarEscHud();
        const yaActivo = hud.classList.contains('wf-ui-esc-active');
        hud.classList.remove('wf-ui-esc-active');
        if (timerEscHud) clearTimeout(timerEscHud);
        if (yaActivo) void hud.offsetWidth;

        hud.classList.add('wf-ui-esc-active');
        timerEscHud = setTimeout(() => {
            if (escHudEl) escHudEl.classList.remove('wf-ui-esc-active');
            timerEscHud = null;
        }, 680);
    }

    function limpiarEscHud() {
        if (timerEscHud) {
            clearTimeout(timerEscHud);
            timerEscHud = null;
        }
        if (escHudEl) escHudEl.classList.remove('wf-ui-esc-active');
    }

    /* =========================
       EFECTOS DE CURSOR EXCLUSIVOS DEL TÍTULO GOTA.IO
       ========================= */
    function asegurarNodosLogoFx() {
        if (!logoCursorEl || !logoCursorEl.isConnected) {
            logoCursorEl = document.createElement('div');
            logoCursorEl.id = 'wf-ui-logo-cursor';
            logoCursorEl.setAttribute('aria-hidden', 'true');
            (document.body || RAIZ).appendChild(logoCursorEl);
        }
        if (!fxWrap || !fxWrap.isConnected) {
            fxWrap = document.createElement('div');
            fxWrap.id = 'wf-ui-fx-wrap';
            fxWrap.setAttribute('aria-hidden', 'true');
            fxWrap.innerHTML =
                '<div class="wf-ui-fx-ring1"></div>' +
                '<div class="wf-ui-fx-ring2"></div>' +
                '<div class="wf-ui-fx-dot"></div>' +
                '<span class="wf-ui-fx-spark"></span>'.repeat(6);
            (document.body || RAIZ).appendChild(fxWrap);
        }
    }

    function limpiarEstadoHoverLogo() {
        if (logoRafId) {
            cancelAnimationFrame(logoRafId);
            logoRafId = 0;
        }
        if (logoHoverEl) {
            logoHoverEl.classList.remove('wf-ui-logo-hovering', 'wf-ui-logo-enter');
            logoHoverEl.style.setProperty('--wf-rx', '0deg');
            logoHoverEl.style.setProperty('--wf-ry', '0deg');
            logoHoverEl.style.setProperty('--wf-lx', '0px');
            logoHoverEl.style.setProperty('--wf-ly', '0px');
            logoHoverEl = null;
            logoHoverRect = null;
        }
        if (logoCursorEl) {
            logoCursorEl.classList.remove('wf-ui-cursor-on', 'wf-ui-cursor-snap');
        }
    }

    function actualizarTiltYCursorLogo() {
        logoRafId = 0;
        if (!logoHoverEl || !activo || !menuVisible) return;

        const r = logoHoverRect || logoHoverEl.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;

        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const nx = Math.max(-1, Math.min(1, (logoPtrX - cx) / (r.width / 2)));
        const ny = Math.max(-1, Math.min(1, (logoPtrY - cy) / (r.height / 2)));

        logoHoverEl.style.setProperty('--wf-rx', `${(nx * 9).toFixed(2)}deg`);
        logoHoverEl.style.setProperty('--wf-ry', `${(-ny * 8).toFixed(2)}deg`);
        logoHoverEl.style.setProperty('--wf-lx', `${(nx * 6).toFixed(2)}px`);
        logoHoverEl.style.setProperty('--wf-ly', `${(ny * 4).toFixed(2)}px`);

        if (logoCursorEl) {
            logoCursorEl.style.transform = `translate3d(${logoPtrX}px, ${logoPtrY}px, 0) translate(-50%, -50%)`;
        }
    }

    function dispararExplosionLogo(x, y) {
        asegurarNodosLogoFx();
        fxWrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        fxWrap.classList.remove('wf-ui-fx-activo');

        const sparks = fxWrap.querySelectorAll('.wf-ui-fx-spark');
        const offset = Math.random() * 24 - 12;
        sparks.forEach((sp, i) => {
            const ang = (i * 60 + offset + (Math.random() * 14 - 7)).toFixed(1);
            const dist = Math.round(38 + Math.random() * 22);
            sp.style.setProperty('--wf-ang', `${ang}deg`);
            sp.style.setProperty('--wf-dist', `${dist}px`);
        });

        void fxWrap.offsetWidth;
        fxWrap.classList.add('wf-ui-fx-activo');

        if (timerFx) clearTimeout(timerFx);
        timerFx = setTimeout(() => {
            if (fxWrap) fxWrap.classList.remove('wf-ui-fx-activo');
        }, 620);

        if (logoCursorEl && logoHoverEl) {
            logoCursorEl.classList.remove('wf-ui-cursor-snap');
            void logoCursorEl.offsetWidth;
            logoCursorEl.classList.add('wf-ui-cursor-snap');
            if (timerCursorSnap) clearTimeout(timerCursorSnap);
            timerCursorSnap = setTimeout(() => {
                if (logoCursorEl) logoCursorEl.classList.remove('wf-ui-cursor-snap');
            }, 300);
        }
    }

    document.addEventListener('pointerover', (e) => {
        if (!activo || !menuVisible) return;
        const target = e.target;
        if (!target || target.nodeType !== 1) return;
        const logo = target.closest('.wf-ui-logo');
        if (!logo || logo === logoHoverEl) return;

        asegurarNodosLogoFx();
        logoHoverEl = logo;
        logoHoverRect = logo.getBoundingClientRect();
        logoPtrX = e.clientX;
        logoPtrY = e.clientY;

        logo.classList.add('wf-ui-logo-hovering');
        logo.classList.remove('wf-ui-logo-enter');
        void logo.offsetWidth;
        logo.classList.add('wf-ui-logo-enter');
        if (timerLogoEnter) clearTimeout(timerLogoEnter);
        timerLogoEnter = setTimeout(() => {
            if (logo) logo.classList.remove('wf-ui-logo-enter');
        }, 480);

        logoCursorEl.style.transform = `translate3d(${logoPtrX}px, ${logoPtrY}px, 0) translate(-50%, -50%)`;
        logoCursorEl.classList.add('wf-ui-cursor-on');
        if (!logoRafId) logoRafId = requestAnimationFrame(actualizarTiltYCursorLogo);
    }, { passive: true });

    document.addEventListener('pointermove', (e) => {
        if (!logoHoverEl || !activo || !menuVisible) return;
        logoPtrX = e.clientX;
        logoPtrY = e.clientY;
        if (!logoRafId) logoRafId = requestAnimationFrame(actualizarTiltYCursorLogo);
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
        if (!logoHoverEl) return;
        const rel = e.relatedTarget;
        if (rel && logoHoverEl.contains(rel)) return;
        const logoSalida = e.target && e.target.nodeType === 1 ? e.target.closest('.wf-ui-logo') : null;
        if (logoSalida === logoHoverEl) {
            limpiarEstadoHoverLogo();
        }
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
        if (!activo || !menuVisible) return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const target = e.target;
        if (!target || target.nodeType !== 1) return;

        const logo = target.closest('.wf-ui-logo');
        if (!logo) return;

        logo.classList.remove('wf-ui-logo-clicked', 'wf-ui-logo-enter');
        void logo.offsetWidth;
        logo.classList.add('wf-ui-logo-clicked');
        if (timerLogoClick) clearTimeout(timerLogoClick);
        timerLogoClick = setTimeout(() => {
            if (logo) logo.classList.remove('wf-ui-logo-clicked');
        }, 510);

        dispararExplosionLogo(e.clientX, e.clientY);
    }, { passive: true });

    // Micro-pop táctil en checkboxes y radios (delegado: 0 listeners por fila)
    document.addEventListener('change', (e) => {
        if (!activo || (!menuVisible && !modalAbierto)) return;
        const t = e.target;
        if (!t || t.nodeType !== 1 || !t.matches('input[type="checkbox"], input[type="radio"]')) return;
        if (esHudExcluido(t) || esProtegidoShop(t)) return;

        t.classList.add('wf-ui-ctrl-check');
        t.classList.remove('wf-ui-ctrl-pop');
        void t.offsetWidth;
        t.classList.add('wf-ui-ctrl-pop');
        const prev = timersPopCtrl.get(t);
        if (prev) clearTimeout(prev);
        timersPopCtrl.set(t, setTimeout(() => {
            t.classList.remove('wf-ui-ctrl-pop');
            timersPopCtrl.delete(t);
        }, 280));
    }, { passive: true });

    /* =========================
       TRANSICIÓN Y ESTÉTICA POR SECCIÓN
       ========================= */
    function actualizarBotonNavActivo(seccion, btnPreferido = null) {
        document.querySelectorAll('.wf-ui-nav-activa').forEach((b) => {
            b.classList.remove('wf-ui-nav-activa');
        });
        if (!seccion) return;

        if (btnPreferido && !esProtegidoShop(btnPreferido) && btnPreferido.classList.contains('wf-ui-btn')) {
            btnPreferido.dataset.wfNavSec = seccion;
            btnPreferido.classList.add('wf-ui-nav-activa');
            return;
        }

        const cand = Array.from(document.querySelectorAll('.wf-ui-btn')).find((b) => {
            if (esProtegidoShop(b)) return false;
            return b.dataset.wfNavSec === seccion;
        });
        if (cand) cand.classList.add('wf-ui-nav-activa');
    }

    function limpiarClasesFilasServidor(contenedor) {
        if (!contenedor) return;
        contenedor.querySelectorAll('.wf-ui-row, .wf-ui-row-activa, .wf-ui-row-stagger, .wf-ui-cell0, .wf-ui-cellLast, .wf-ui-chev').forEach((el) => {
            el.classList.remove('wf-ui-row', 'wf-ui-row-activa', 'wf-ui-row-stagger', 'wf-ui-cell0', 'wf-ui-cellLast', 'wf-ui-chev');
            delete el.dataset.wfUiC0;
            delete el.dataset.wfUiCL;
        });
    }

    function limpiarClasesAjustes(contenedor) {
        if (!contenedor) return;
        contenedor.querySelectorAll('.wf-ui-opt-row, .wf-ui-opt-head, .wf-ui-opt-stagger').forEach((el) => {
            el.classList.remove('wf-ui-opt-row', 'wf-ui-opt-head', 'wf-ui-opt-stagger');
        });
    }

    function detectarSeccionEnContenedor(contenedor) {
        if (!contenedor || !esVisible(contenedor, 60, true)) return null;
        const rectC = contenedor.getBoundingClientRect();

        const candidatos = contenedor.querySelectorAll('h1, h2, h3, h4, .title, [class*="title" i], [class*="header" i], div, span');
        for (const el of candidatos) {
            if (esHudExcluido(el) || el.children.length > 0 || el.closest('button, a')) continue;
            const r = el.getBoundingClientRect();
            if (r.height === 0 || (r.top - rectC.top) > Math.min(130, rectC.height * 0.42)) continue;
            const sec = identificarSeccionPorTexto(el.textContent, true);
            if (sec) return sec;
        }

        const idCls = `${contenedor.id || ''} ${typeof contenedor.className === 'string' ? contenedor.className : ''}`;
        return identificarSeccionPorTexto(idCls, false);
    }

    function prepararEscaneoSeccion(panel) {
        if (!panel || esHudExcluido(panel) || esProtegidoShop(panel, true)) return;
        if (panel.dataset.wfUiScan !== '1' && !tienePseudoNativo(panel, '::before')) {
            panel.dataset.wfUiScan = '1';
            if (getComputedStyle(panel).position === 'static') panel.classList.add('wf-ui-rel');
            panel.classList.add('wf-ui-sec-scan');
        }
    }

    function limpiarEntradaModal(modal) {
        const previo = timersLimpiezaModal.get(modal);
        if (previo) clearTimeout(previo);
        modal.classList.remove('wf-ui-popup-in', 'wf-ui-switch-in', 'wf-ui-rows-in');
        timersLimpiezaModal.delete(modal);
    }

    function dispararTransicionSeccion(panel, seccion, dir = 1) {
        if (!panel || !activo || esProtegidoShop(panel, true)) return;
        const sec = seccion || 'custom';
        const d = dir < 0 ? -1 : 1;

        panel.dataset.wfSeccion = sec;
        panel.style.setProperty('--wf-dir', String(d));
        panel.style.setProperty('--wf-scan-origin', sec === 'theme' ? 'center' : (d >= 0 ? 'left center' : 'right center'));
        prepararEscaneoSeccion(panel);

        if (sec !== 'servers') {
            limpiarClasesFilasServidor(panel);
        }
        if (SECCIONES_PANEL_DER.has(sec)) {
            decorarContenidoSeccionDerecha(panel, sec);
        }

        const yaAnimando = panel.classList.contains('wf-ui-switch-in') || panel.classList.contains('wf-ui-popup-in');
        limpiarEntradaModal(panel);
        if (yaAnimando) void panel.offsetWidth;

        seccionPanelMap.set(panel, sec);
        seccionActual = sec;
        ultimoCambioSeccionMs = Date.now();
        sincronizarAtributosRaiz();

        panel.classList.add('wf-ui-switch-in', 'wf-ui-rows-in');
        timersLimpiezaModal.set(panel, setTimeout(() => {
            limpiarEntradaModal(panel);
        }, 600));
    }

    function dispararSubSwap(contenedor, dir = 1) {
        if (!contenedor || !activo || esHudExcluido(contenedor) || esProtegidoShop(contenedor, true)) return;
        contenedor.style.setProperty('--wf-dir', String(dir < 0 ? -1 : 1));
        const previo = timersLimpiezaSub.get(contenedor);
        if (previo) clearTimeout(previo);
        const ya = contenedor.classList.contains('wf-ui-subswap');
        contenedor.classList.remove('wf-ui-subswap');
        if (ya) void contenedor.offsetWidth;

        contenedor.classList.add('wf-ui-subswap');
        timersLimpiezaSub.set(contenedor, setTimeout(() => {
            contenedor.classList.remove('wf-ui-subswap');
            timersLimpiezaSub.delete(contenedor);
        }, 300));
    }

    function dispararAperturaAcordeon(contenedor) {
        if (!contenedor || !activo || esHudExcluido(contenedor) || esProtegidoShop(contenedor, true)) return;
        const previo = timersLimpiezaSub.get(contenedor);
        if (previo) clearTimeout(previo);
        contenedor.classList.remove('wf-ui-acc-open');
        void contenedor.offsetWidth;
        contenedor.classList.add('wf-ui-acc-open');
        timersLimpiezaSub.set(contenedor, setTimeout(() => {
            contenedor.classList.remove('wf-ui-acc-open');
            timersLimpiezaSub.delete(contenedor);
        }, 260));
    }

    /* =========================
       DECORADOR LIGERO DE OPCIONES, HOTKEYS, TEMAS, CELL PANEL Y SKINS
       ========================= */
    function decorarContenidoSeccionDerecha(panel, seccion) {
        if (!panel || esHudExcluido(panel) || esProtegidoShop(panel, true)) return;
        limpiarClasesFilasServidor(panel);

        let staggerIdx = 0;
        const asignarStagger = (el) => {
            if (staggerIdx < 16 && !el.classList.contains('wf-ui-opt-stagger')) {
                el.classList.add('wf-ui-opt-stagger');
                el.style.setProperty('--wf-ui-rdelay', `${staggerIdx * 16}ms`);
            }
            staggerIdx++;
        };

        // 1. Controles nativos (checkbox, radio, select, range, color)
        panel.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach((chk) => {
            if (esHudExcluido(chk) || esProtegidoShop(chk)) return;
            chk.classList.add('wf-ui-ctrl-check');
        });
        panel.querySelectorAll('select').forEach((sel) => {
            if (esHudExcluido(sel) || esProtegidoShop(sel)) return;
            sel.classList.add('wf-ui-ctrl-select');
        });
        panel.querySelectorAll('input[type="range"]').forEach((rng) => {
            if (esHudExcluido(rng) || esProtegidoShop(rng)) return;
            rng.classList.add('wf-ui-ctrl-range');
        });
        panel.querySelectorAll('input[type="color"]').forEach((col) => {
            if (esHudExcluido(col) || esProtegidoShop(col)) return;
            col.classList.add('wf-ui-ctrl-color');
        });

        // 2. Cabeceras plegables (Account, Performance, Visuals, etc.)
        const candidatasHead = panel.querySelectorAll('summary, h3, h4, .option-header, [class*="category" i], [class*="section-header" i], [class*="group-header" i], div');
        let headsCount = 0;
        for (const el of candidatasHead) {
            if (headsCount >= 24) break;
            if (esHudExcluido(el) || esProtegidoShop(el, true) || el.closest('button, a, label, tr')) continue;
            if (el.children.length > 2) continue;
            if (el.querySelector('input, select, textarea, button')) continue;
            const txt = limpiarTexto(el.textContent);
            if (!txt || txt.length < 3 || txt.length > 28) continue;
            if (REGEX_TITULO_MODAL.test(txt)) continue;

            const tieneTriangulo = REGEX_HEADER_TRIANGLE.test(txt) || el.tagName === 'SUMMARY' ||
                (el.firstElementChild && /arrow|caret|tri|chev|icon/i.test(String(el.firstElementChild.className || '')));
            const esHeaderClase = /header|category|group/i.test(String(el.className || '')) || el.tagName === 'H3' || el.tagName === 'H4';
            const r = el.getBoundingClientRect();
            const esTituloCortoCentrado = esHeaderClase || (tieneTriangulo && r.width >= 100 && r.height >= 16 && r.height <= 42);
            if (!esTituloCortoCentrado) continue;

            if (!el.classList.contains('wf-ui-opt-head')) {
                el.classList.add('wf-ui-opt-head');
                if (!tienePseudoNativo(el, '::after')) {
                    if (getComputedStyle(el).position === 'static') el.classList.add('wf-ui-rel');
                    el.classList.add('wf-ui-head-line');
                }
            }
            if (r.height > 0) asignarStagger(el);
            headsCount++;
        }

        // 3. Filas de opción (tight wrapper con exactamente 1 control)
        const filasMarcadas = new Set();
        const selectorCtrls = 'input[type="checkbox"], input[type="radio"], input[type="range"], input[type="color"], input[type="number"], select';
        panel.querySelectorAll(selectorCtrls).forEach((ctrl) => {
            if (esHudExcluido(ctrl) || esProtegidoShop(ctrl)) return;
            let row = ctrl.parentElement;
            let mejorRow = null;
            for (let i = 0; i < 3 && row && row !== panel; i++) {
                const btnsCount = row.querySelectorAll('button').length;
                const ctrlsCount = row.querySelectorAll(selectorCtrls).length;
                if (btnsCount >= 2 || ctrlsCount > 2) break;
                const r = row.getBoundingClientRect();
                if (r.width >= 130 && r.height >= 18 && r.height <= 64) {
                    mejorRow = row;
                    if (row.tagName === 'TR' || row.tagName === 'LABEL') break;
                }
                row = row.parentElement;
            }
            if (mejorRow && !filasMarcadas.has(mejorRow) && !esHudExcluido(mejorRow) && !esProtegidoShop(mejorRow, true)) {
                filasMarcadas.add(mejorRow);
                mejorRow.classList.add('wf-ui-opt-row');
                if (mejorRow.getBoundingClientRect().height > 0) asignarStagger(mejorRow);
            }
        });

        // 4. Hotkeys: cajas / botones de asignación de tecla
        if (seccion === 'hotkeys') {
            panel.querySelectorAll('button, input[type="text"], input:not([type]), [class*="hotkey" i], [class*="keybind" i], kbd').forEach((kb) => {
                if (esHudExcluido(kb) || esProtegidoShop(kb)) return;
                const txt = limpiarTexto(kb.tagName === 'INPUT' ? kb.value : kb.textContent);
                const r = kb.getBoundingClientRect();
                if (r.width < 22 || r.width > 165 || r.height < 16 || r.height > 40) return;
                if (txt.length > 20 || /^(expand all|collapse all|reset|default|back|close|save)$/i.test(txt)) return;

                kb.classList.add('wf-ui-hotkey-box');
                const row = kb.parentElement && kb.parentElement !== panel ? kb.parentElement : null;
                if (row && !filasMarcadas.has(row) && row.querySelectorAll('button').length <= 2) {
                    const rr = row.getBoundingClientRect();
                    if (rr.width >= 130 && rr.height >= 18 && rr.height <= 54) {
                        filasMarcadas.add(row);
                        row.classList.add('wf-ui-opt-row');
                        asignarStagger(row);
                    }
                }
            });
        }

        // 5. Skins: no tocar cada <img> por JS (puro CSS arriba); solo animar la barra superior
        if (seccion === 'skins') {
            panel.querySelectorAll('input[type="text"], input[type="search"], input:not([type])').forEach((inp) => {
                if (esHudExcluido(inp) || esProtegidoShop(inp)) return;
                inp.classList.add('wf-ui-input');
                asignarStagger(inp);
            });
        }
    }

    /* =========================
       DETECCIÓN DEL MENÚ PRINCIPAL
       ========================= */
    function encontrarLogoGota(cen) {
        const porSelector = cen.querySelector('#logo, #title, .logo, [id*="logo" i], [class*="game-title" i], [class*="main-title" i]');
        if (porSelector && esVisible(porSelector, 30) && !esHudExcluido(porSelector) && !porSelector.closest('button, a')) {
            return porSelector;
        }

        const imgs = Array.from(cen.querySelectorAll('img, svg')).filter((el) => {
            if (esHudExcluido(el) || el.closest('button, a')) return false;
            const r = el.getBoundingClientRect();
            return r.width >= 80 && r.height >= 30;
        });
        if (imgs.length) {
            imgs.sort((a, b) => {
                const ra = a.getBoundingClientRect();
                const rb = b.getBoundingClientRect();
                return (rb.width * rb.height) - (ra.width * ra.height);
            });
            return imgs[0];
        }

        return Array.from(cen.querySelectorAll('h1, h2, h3, div, span')).find((el) => {
            if (esHudExcluido(el) || el.children.length > 0 || el.closest('button, a')) return false;
            if (!/^gota(\.io)?$/i.test(limpiarTexto(el.textContent))) return false;
            return el.getBoundingClientRect().height >= 20;
        }) || null;
    }

    function detectarPanelesMenu() {
        const idPlay = document.getElementById('btn-play');
        const idSpec = document.getElementById('btn-spec');

        const btnPlay = (idPlay && esVisible(idPlay) && !esHudExcluido(idPlay)) ? idPlay : buscarPorTexto(REGEX_PLAY);
        const btnSpec = (idSpec && esVisible(idSpec) && !esHudExcluido(idSpec)) ? idSpec : buscarPorTexto(REGEX_SPEC);

        if (!btnPlay && !btnSpec) {
            return { izq: null, cen: null, der: null, raiz: null, btnPlay: null };
        }

        const anclaIzq =
            buscarPorTexto(/^(logout|cerrar sesión)$/i) ||
            buscarPorTexto(/^(profile|perfil)$/i) ||
            buscarPorTexto(/^(login|iniciar sesión)$/i);

        const anclaDer =
            buscarPorTexto(REGEX_REGION, { maxW: 260, maxH: 60 }) ||
            buscarPorTexto(REGEX_ANCLA_AJUSTES, { maxW: 260, maxH: 60 });

        const baseCen = obtenerAncestroComun(btnPlay, btnSpec) || btnPlay || btnSpec;
        const maxWCen = Math.min(window.innerWidth * 0.45, 560);
        const maxH = window.innerHeight * 0.96;

        let cen = null;
        for (const id of ['main-center', 'main-content']) {
            const el = document.getElementById(id);
            if (el && esVisible(el) && !esHudExcluido(el) && (!btnPlay || el.contains(btnPlay))) {
                cen = el;
                break;
            }
        }
        if (!cen) {
            cen = subirAColumna(baseCen, {
                evitar: [anclaIzq, anclaDer],
                minW: 180,
                minH: 240,
                maxW: maxWCen,
                maxH
            }) || baseCen;
        }

        let izq = null;
        const ml = document.getElementById('main-left');
        if (ml && esVisible(ml) && !esHudExcluido(ml) && (!cen || !ml.contains(cen))) {
            izq = ml;
        } else if (anclaIzq && (!cen || !cen.contains(anclaIzq))) {
            izq = subirAColumna(anclaIzq, {
                evitar: [cen, anclaDer],
                minW: 140,
                minH: 80,
                maxW: Math.min(window.innerWidth * 0.42, 480),
                maxH
            });
        }

        let der = null;
        for (const id of ['main-right', 'main-side']) {
            const el = document.getElementById(id);
            if (el && esVisible(el) && !esHudExcluido(el) && (!cen || !el.contains(cen))) {
                der = el;
                break;
            }
        }
        if (!der && anclaDer && (!cen || !cen.contains(anclaDer))) {
            der = subirAColumna(anclaDer, {
                evitar: [cen, izq],
                minW: 160,
                minH: 120,
                maxW: Math.min(window.innerWidth * 0.50, 620),
                maxH
            });
        }

        let raiz = obtenerAncestroComun(obtenerAncestroComun(izq, cen), der);
        if (!raiz || raiz === document.body || raiz === RAIZ || raiz.querySelector('canvas')) {
            const mainId = document.getElementById('main');
            raiz = (mainId && cen && mainId.contains(cen) && !mainId.querySelector('canvas')) ? mainId : cen;
        }

        return { izq, cen, der, raiz, btnPlay: btnPlay || null };
    }

    /* =========================
       DECORADORES COMPARTIDOS
       ========================= */
    function marcarBoton(btn) {
        if (!btn || esHudExcluido(btn) || btn.dataset.wfUiBtn === '1') return;
        btn.dataset.wfUiBtn = '1';

        const txt = limpiarTexto(btn.tagName === 'INPUT' ? btn.value : btn.textContent);
        const aria = limpiarTexto((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || ''));
        const r = btn.getBoundingClientRect();

        const esPlay = btn.id === 'btn-play' || REGEX_PLAY.test(txt);
        const esSpec = btn.id === 'btn-spec' || REGEX_SPEC.test(txt);
        const esBack = REGEX_BACK.test(txt) || /\b(back|volver)\b/i.test(aria);

        const esCloseText = REGEX_CLOSE_TEXT.test(txt) || (/\b(close|cerrar)\b/i.test(aria) && (txt.length > 2 || r.width > 48));
        const esCloseIcon = !esCloseText && (
            REGEX_CLOSE_ICON.test(txt) ||
            (/\b(close|cerrar)\b/i.test(aria) && txt.length <= 2 && r.width <= 48 && r.height <= 48)
        );

        btn.classList.add('wf-ui-btn');
        if (esPlay) btn.classList.add('wf-ui-btn-play');
        if (esSpec) btn.classList.add('wf-ui-btn-spec');
        if (esBack) btn.classList.add('wf-ui-btn-back');
        if (esCloseIcon) btn.classList.add('wf-ui-btn-close-icon');
        if (esCloseText) btn.classList.add('wf-ui-btn-close-text');

        const protegido = esProtegidoShop(btn) ||
            tienePseudoNativo(btn, '::before') ||
            tienePseudoNativo(btn, '::after');

        if (!protegido) {
            const sec = identificarSeccionPorTexto(txt, true) || identificarSeccionPorTexto(aria, true);
            if (sec) btn.dataset.wfNavSec = sec;
        }

        if (esCloseText && !protegido) {
            if (getComputedStyle(btn).position === 'static') btn.classList.add('wf-ui-rel');
            btn.classList.add('wf-ui-close-lines');
            return;
        }

        if (
            btn.tagName !== 'INPUT' &&
            !protegido &&
            !esBack &&
            !esCloseIcon &&
            !btn.querySelector('input, select, [role="menu"]')
        ) {
            if (getComputedStyle(btn).position === 'static') btn.classList.add('wf-ui-rel');
            btn.classList.add('wf-ui-brackets');
        } else {
            btn.classList.add('wf-ui-btn-safe');
        }
    }

    function decorarAvatar(contenedor) {
        contenedor.querySelectorAll('img').forEach((img) => {
            if (esHudExcluido(img) || esProtegidoShop(img) || img.classList.contains('wf-ui-logo')) return;
            const r = img.getBoundingClientRect();
            const ratio = r.height > 0 ? r.width / r.height : 0;
            const brSelf = getComputedStyle(img).borderRadius || '';
            const brParent = img.parentElement ? (getComputedStyle(img.parentElement).borderRadius || '') : '';
            const esRedondo =
                brSelf.includes('%') || (parseFloat(brSelf) || 0) >= 12 ||
                brParent.includes('%') || (parseFloat(brParent) || 0) >= 12;

            if (r.width >= 38 && r.width <= 160 && ratio > 0.75 && ratio < 1.35 && esRedondo) {
                img.classList.add('wf-ui-avatar');

                const wrap = img.parentElement;
                if (wrap && wrap !== contenedor && wrap.dataset.wfUiRing !== '1') {
                    const rw = wrap.getBoundingClientRect();
                    const stW = getComputedStyle(wrap);
                    const ajusta =
                        rw.width >= r.width * 0.9 &&
                        rw.width <= r.width * 1.18 &&
                        rw.height >= r.height * 0.9 &&
                        rw.height <= r.height * 1.18 &&
                        stW.overflow !== 'hidden' &&
                        !tienePseudoNativo(wrap, '::after');

                    if (ajusta) {
                        wrap.dataset.wfUiRing = '1';
                        if (stW.position === 'static') wrap.classList.add('wf-ui-rel');
                        wrap.classList.add('wf-ui-avatar-ring');
                    }
                }
            }
        });
    }

    function decorarBarraXp(contenedor) {
        let track = null;
        for (const bar of contenedor.querySelectorAll('.xp-meter, .xp-bar, [class*="xp-bar" i], [class*="xp-meter" i], [class*="progress" i]')) {
            if (esHudExcluido(bar) || esProtegidoShop(bar, true)) continue;
            const r = bar.getBoundingClientRect();
            if (r.width >= 40 && r.height >= 4 && r.height <= 24) {
                track = bar;
                break;
            }
        }

        if (!track) {
            const nodoXp = Array.from(contenedor.querySelectorAll('div, span, p')).find((el) =>
                el.children.length === 0 && /\b(XP|LV|LVL|LEVEL)\b/i.test(limpiarTexto(el.textContent))
            );
            if (nodoXp) {
                const rXp = nodoXp.getBoundingClientRect();
                for (const cand of contenedor.querySelectorAll('div')) {
                    if (esHudExcluido(cand) || esProtegidoShop(cand, true) || cand === nodoXp) continue;
                    const r = cand.getBoundingClientRect();
                    if (
                        r.width >= 70 &&
                        r.width <= 360 &&
                        r.height >= 4 &&
                        r.height <= 18 &&
                        r.top >= rXp.top - 4 &&
                        r.top <= rXp.bottom + 36 &&
                        cand.children.length <= 2 &&
                        limpiarTexto(cand.textContent).length === 0
                    ) {
                        track = cand;
                        break;
                    }
                }
            }
        }

        if (!track || track.dataset.wfUiXp === '1') return;

        const rTrack = track.getBoundingClientRect();
        const fill = Array.from(track.children).find((ch) => {
            const r = ch.getBoundingClientRect();
            return r.width >= 10 && r.width <= rTrack.width + 1 && r.height >= rTrack.height * 0.5 && limpiarTexto(ch.textContent).length === 0;
        }) || (limpiarTexto(track.textContent).length === 0 ? track : null);

        if (!fill || fill.querySelector('a, button') || tienePseudoNativo(fill, '::after')) return;
        track.dataset.wfUiXp = '1';
        if (getComputedStyle(fill).position === 'static') fill.classList.add('wf-ui-rel');
        fill.classList.add('wf-ui-xp-fill');
    }

    function detectarRedSocial(el) {
        const info = [
            el.getAttribute('href') || '',
            el.getAttribute('title') || '',
            el.getAttribute('aria-label') || '',
            typeof el.className === 'string' ? el.className : '',
            el.id || ''
        ].join(' ').toLowerCase();

        if (/youtube|youtu\.be/.test(info)) return { id: 'youtube', label: 'YouTube', color: '#ff4d5a' };
        if (/twitter|\bx\.com\b|share on x/.test(info)) return { id: 'x', label: 'X', color: '#f4f4f5' };
        if (/facebook|fb\.com/.test(info)) return { id: 'facebook', label: 'Facebook', color: '#5c9bff' };
        if (/discord/.test(info)) return { id: 'discord', label: 'Discord', color: '#8291ff' };
        return null;
    }

    function decorarRedesYLegales(cen) {
        let socialIdx = 0;
        cen.querySelectorAll('a, button').forEach((el) => {
            if (esHudExcluido(el) || esProtegidoShop(el)) return;
            const txt = limpiarTexto(el.textContent);

            if (/privacy policy|cookie policy/i.test(txt)) {
                if (el.dataset.wfUiLegal !== '1') {
                    el.dataset.wfUiLegal = '1';
                    el.classList.add('wf-ui-legal');
                    if (!tienePseudoNativo(el, '::after')) {
                        if (getComputedStyle(el).position === 'static') el.classList.add('wf-ui-rel');
                        el.classList.add('wf-ui-legal-line');
                    }
                }
                return;
            }

            const r = el.getBoundingClientRect();
            const soloIcono = el.querySelector('svg, img, i') && txt.length <= 1;
            const red = detectarRedSocial(el);
            if (!red && !(soloIcono && r.width > 0 && r.width <= 48 && r.height <= 48)) return;
            if (r.width === 0 || r.width > 64 || r.height > 64) return;

            if (el.dataset.wfUiSocial !== '1') {
                el.dataset.wfUiSocial = '1';
                el.classList.add('wf-ui-social');
                if (socialIdx % 2 === 1) el.classList.add('wf-ui-social-even');
                el.style.setProperty('--wf-ui-sdelay', `${socialIdx * 160}ms`);

                if (red) {
                    el.style.setProperty('--wf-ui-s-col', red.color);
                    el.dataset.wfLabel = red.label;
                }

                const necesitaRel = !tienePseudoNativo(el, '::before') || (red && !tienePseudoNativo(el, '::after'));
                if (necesitaRel && getComputedStyle(el).position === 'static') {
                    el.classList.add('wf-ui-rel');
                }
                if (!tienePseudoNativo(el, '::before')) el.classList.add('wf-ui-social-halo');
                if (red && !tienePseudoNativo(el, '::after')) el.classList.add('wf-ui-social-tip');
            }
            socialIdx++;
        });
    }

    function decorarTituloTactico(el) {
        if (!el || el.dataset.wfUiTitle === '1' || esProtegidoShop(el)) return;
        el.dataset.wfUiTitle = '1';
        el.classList.add('wf-ui-srv-title');
        if (!tienePseudoNativo(el, '::before')) el.classList.add('wf-ui-srv-dot');
        if (!tienePseudoNativo(el, '::after')) {
            if (getComputedStyle(el).position === 'static') el.classList.add('wf-ui-rel');
            el.classList.add('wf-ui-srv-scan');
        }
    }

    function decorarScrollbars(contenedor) {
        contenedor.querySelectorAll('div, tbody, ul, section').forEach((el) => {
            if (esHudExcluido(el)) return;
            const oy = getComputedStyle(el).overflowY;
            if (oy === 'auto' || oy === 'scroll') el.classList.add('wf-ui-scroll');
        });
    }

    /* =========================
       PANEL DE SERVIDORES
       ========================= */
    function tieneFondoColor(el) {
        const bg = getComputedStyle(el).backgroundColor;
        const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return false;
        const a = m[4] === undefined ? 1 : Number(m[4]);
        return a > 0.25 && (Math.max(Number(m[1]), Number(m[2]), Number(m[3])) - Math.min(Number(m[1]), Number(m[2]), Number(m[3]))) > 36;
    }

    function marcarFilaActiva(row) {
        return row.classList.contains('selected') ||
            row.classList.contains('active') ||
            row.getAttribute('aria-selected') === 'true' ||
            tieneFondoColor(row);
    }

    function dispararEntradaFilas(der, dir = 1) {
        if (!der || !activo || !menuVisible) return;
        der.style.setProperty('--wf-dir', String(dir < 0 ? -1 : 1));
        const yaTenia = der.classList.contains('wf-ui-rows-in');
        der.classList.remove('wf-ui-rows-in');
        if (timerFilas) clearTimeout(timerFilas);
        if (yaTenia) void der.offsetWidth;

        der.classList.add('wf-ui-rows-in');
        timerFilas = setTimeout(() => {
            der.classList.remove('wf-ui-rows-in');
        }, 760);
    }

    function esRealmentePanelServers(der) {
        if (!der) return false;
        if (der.dataset.wfSeccion && der.dataset.wfSeccion !== 'servers') return false;
        const tieneCabecera = Array.from(der.querySelectorAll('th, div, span')).some((el) =>
            !esHudExcluido(el) && el.children.length === 0 && /^(gamemode|players)$/i.test(limpiarTexto(el.textContent))
        );
        return tieneCabecera;
    }

    function obtenerFilasServidor(der) {
        if (!esRealmentePanelServers(der)) return [];
        const directas = Array.from(der.querySelectorAll('tbody tr, .server-row, [class*="server-row" i], [role="row"]'))
            .filter((row) => !esHudExcluido(row) && !row.querySelector('th') && !row.querySelector('input[type="checkbox"], select, input[type="range"]'));
        if (directas.length > 0) return directas;

        const header = Array.from(der.querySelectorAll('div, span')).find((el) =>
            el.children.length === 0 && /^gamemode$/i.test(limpiarTexto(el.textContent))
        );
        if (!header) return [];
        const filaCabecera = header.parentElement;
        const contLista = filaCabecera && filaCabecera.parentElement ? filaCabecera.parentElement : null;
        if (!contLista) return [];
        return Array.from(contLista.children).filter((ch) =>
            ch !== filaCabecera && !esHudExcluido(ch) && ch.children.length >= 3 && esVisible(ch, 16)
        );
    }

    function decorarFilaInteractiva(row, idx, conFlecha = true) {
        if (esHudExcluido(row) || esProtegidoShop(row, true)) return;
        row.classList.add('wf-ui-row');
        if (idx < 16) {
            row.classList.add('wf-ui-row-stagger');
            row.style.setProperty('--wf-ui-rdelay', `${idx * 18}ms`);
        }

        const c0 = row.firstElementChild;
        if (c0 && c0.dataset.wfUiC0 !== '1' && !tienePseudoNativo(c0, '::before')) {
            c0.dataset.wfUiC0 = '1';
            if (getComputedStyle(c0).position === 'static') c0.classList.add('wf-ui-rel');
            c0.classList.add('wf-ui-cell0');
        }

        if (conFlecha) {
            const cLast = row.lastElementChild;
            if (cLast && cLast !== c0 && cLast.dataset.wfUiCL !== '1' && !tienePseudoNativo(cLast, '::after')) {
                cLast.dataset.wfUiCL = '1';
                if (getComputedStyle(cLast).position === 'static') cLast.classList.add('wf-ui-rel');
                cLast.classList.add('wf-ui-cellLast', 'wf-ui-chev');
            }
        }
    }

    function decorarFilasServidor(der, conCascada = false, dir = 1) {
        if (!esRealmentePanelServers(der)) return;
        const filas = obtenerFilasServidor(der);
        filas.forEach((row, idx) => {
            decorarFilaInteractiva(row, idx, true);
            row.classList.toggle('wf-ui-row-activa', marcarFilaActiva(row));
        });
        decorarScrollbars(der);
        if (conCascada) dispararEntradaFilas(der, dir);
    }

    function detectarTabActivo(tabs) {
        if (!tabs.length) return null;
        const explicito = tabs.find((t) =>
            t.classList.contains('active') ||
            t.classList.contains('selected') ||
            t.getAttribute('aria-selected') === 'true'
        );
        if (explicito) return explicito;

        const conBorde = tabs.find((t) => {
            const st = getComputedStyle(t);
            return (parseFloat(st.borderBottomWidth) || 0) >= 1 && !/transparent|rgba\([^)]*,\s*0\)$/.test(st.borderBottomColor);
        });
        if (conBorde) return conBorde;

        let mejor = null;
        let maxLum = -1;
        tabs.forEach((t) => {
            const m = getComputedStyle(t).color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            if (!m) return;
            const a = m[4] === undefined ? 1 : Number(m[4]);
            const lum = (Number(m[1]) + Number(m[2]) + Number(m[3])) * a;
            if (lum > maxLum) {
                maxLum = lum;
                mejor = t;
            }
        });
        return mejor;
    }

    function decorarPanelServidores(der) {
        const secDetectada = detectarSeccionEnContenedor(der) || 'servers';
        der.dataset.wfSeccion = secDetectada;
        seccionPanelMap.set(der, secDetectada);
        prepararEscaneoSeccion(der);
        decorarScrollbars(der);

        const titulo = Array.from(der.querySelectorAll('h1, h2, h3, h4, div, span')).find((el) =>
            !esHudExcluido(el) && el.children.length === 0 && REGEX_TITULO_MODAL.test(limpiarTexto(el.textContent))
        );
        if (titulo) decorarTituloTactico(titulo);

        if (SECCIONES_PANEL_DER.has(secDetectada)) {
            limpiarClasesFilasServidor(der);
            decorarContenidoSeccionDerecha(der, secDetectada);
            return;
        }

        const tabs = Array.from(der.querySelectorAll('button, a, [role="tab"], li, div, span')).filter((el) =>
            !esHudExcluido(el) && el.children.length === 0 && REGEX_REGION.test(limpiarTexto(el.textContent))
        );
        tabs.forEach((el, idx) => {
            el.dataset.wfTabIdx = String(idx);
            if (el.dataset.wfUiTab !== '1') {
                el.dataset.wfUiTab = '1';
                el.classList.add('wf-ui-tab');
                if (!tienePseudoNativo(el, '::after')) {
                    if (getComputedStyle(el).position === 'static') el.classList.add('wf-ui-rel');
                    el.classList.add('wf-ui-tab-line');
                }
            }
        });

        const tabActivo = detectarTabActivo(tabs);
        tabs.forEach((t, idx) => {
            const esAct = t === tabActivo;
            t.classList.toggle('wf-ui-tab-activa', esAct);
            if (esAct) ultimaRegionIdx = idx;
        });

        if (der !== tabsEscuchados) {
            tabsEscuchados = der;
            der.addEventListener('click', (e) => {
                const head = e.target.closest('.wf-ui-opt-head');
                if (head && der.contains(head)) {
                    const sig = head.nextElementSibling;
                    if (sig) setTimeout(() => { if (esVisible(sig, 8)) dispararAperturaAcordeon(sig); }, 25);
                    return;
                }
                const row = e.target.closest('.wf-ui-row');
                if (row && der.contains(row) && esRealmentePanelServers(der)) {
                    der.querySelectorAll('.wf-ui-row-activa').forEach((r) => r.classList.remove('wf-ui-row-activa'));
                    row.classList.add('wf-ui-row-activa');
                    return;
                }
                const tab = e.target.closest('.wf-ui-tab');
                if (!tab || !der.contains(tab) || !esRealmentePanelServers(der)) return;
                const nuevoIdx = Number(tab.dataset.wfTabIdx || 0);
                const dirTab = nuevoIdx >= ultimaRegionIdx ? 1 : -1;
                ultimaRegionIdx = nuevoIdx;

                der.querySelectorAll('.wf-ui-tab-activa').forEach((t) => t.classList.remove('wf-ui-tab-activa'));
                tab.classList.add('wf-ui-tab-activa');

                if (timerRegion) clearTimeout(timerRegion);
                timerRegion = setTimeout(() => decorarFilasServidor(der, true, dirTab), 90);
            });
        }

        der.querySelectorAll('th, div, span').forEach((el) => {
            if (esHudExcluido(el) || el.children.length > 0) return;
            if (/^(name|players|bots|gamemode)$/i.test(limpiarTexto(el.textContent))) {
                el.classList.add('wf-ui-th');
            }
        });

        decorarFilasServidor(der, false, 1);
    }

    /* =========================
       DECORACIÓN DEL MENÚ PRINCIPAL
       ========================= */
    function decorarElementos({ izq, cen, der }) {
        [izq, cen, der].forEach((col, i) => {
            if (!col || esDelSistemaWarfre(col)) return;
            col.classList.add('wf-ui-col', `wf-ui-col-${i + 1}`);
        });

        [izq, cen, der].forEach((col) => {
            if (!col) return;

            col.querySelectorAll('button, input[type="button"], input[type="submit"], [role="button"], .gota-btn, .btn, [class*="btn" i]').forEach((btn) => {
                if (btn.tagName === 'INPUT' && btn.type !== 'button' && btn.type !== 'submit') return;
                if (btn.children.length > 2) return;
                marcarBoton(btn);
            });

            col.querySelectorAll('div, span').forEach((el) => {
                if (esHudExcluido(el) || el.children.length > 0) return;
                if (!REGEX_BOTON_MENU.test(limpiarTexto(el.textContent))) return;
                const r = el.getBoundingClientRect();
                if (r.width >= 40 && r.width <= 340 && r.height >= 18 && r.height <= 68) {
                    marcarBoton(el.closest('button, [role="button"]') || el);
                }
            });

            col.querySelectorAll('input[type="text"], input[type="search"], input[type="password"], input:not([type])').forEach((inp) => {
                if (esHudExcluido(inp) || esProtegidoShop(inp)) return;
                inp.classList.add('wf-ui-input');
            });
        });

        if (cen) {
            const logo = encontrarLogoGota(cen);
            if (logo) logo.classList.add('wf-ui-logo');

            let idx = 0;
            cen.querySelectorAll('.wf-ui-input, .wf-ui-btn').forEach((el) => {
                if (esDelSistemaWarfre(el)) return;
                if (!el.classList.contains('wf-ui-stagger')) {
                    el.classList.add('wf-ui-stagger');
                    el.style.setProperty('--wf-ui-delay', `${Math.min(idx * 26, 260)}ms`);
                }
                idx++;
            });

            decorarRedesYLegales(cen);
        }

        if (izq) {
            decorarBarraXp(izq);
            decorarAvatar(izq);

            let btnIdx = 0;
            izq.querySelectorAll('.wf-ui-btn').forEach((btn) => {
                if (esDelSistemaWarfre(btn)) return;
                if (!btn.classList.contains('wf-ui-stagger')) {
                    btn.classList.add('wf-ui-stagger');
                    btn.style.setProperty('--wf-ui-delay', `${Math.min(btnIdx * 42, 210)}ms`);
                }
                btnIdx++;
            });
        }

        if (der) {
            decorarPanelServidores(der);
        }
    }

    function limpiarEntradaMenu({ izq, cen, der }) {
        if (timerEntrada) {
            clearTimeout(timerEntrada);
            timerEntrada = null;
        }
        if (timerFilas) {
            clearTimeout(timerFilas);
            timerFilas = null;
        }
        if (rafRefrescoFilas) {
            cancelAnimationFrame(rafRefrescoFilas);
            rafRefrescoFilas = 0;
        }
        [izq, cen, der].filter(Boolean).forEach((c) => {
            c.classList.remove('wf-ui-en-menu');
            c.classList.remove('wf-ui-rows-in');
        });
    }

    function dispararEntradaMenu({ izq, cen, der }) {
        const cols = [izq, cen, der].filter(Boolean);
        if (!cols.length || !activo || !menuVisible) return;

        // Síncrono antes del primer pintado: cero flash al volver con Esc
        const yaTeniaClase = cols.some((c) => c.classList.contains('wf-ui-en-menu'));
        limpiarEntradaMenu({ izq, cen, der });
        if (yaTeniaClase) void cols[0].offsetWidth;

        dispararEscHud();
        if (der) der.style.setProperty('--wf-dir', '1');
        cols.forEach((c) => c.classList.add('wf-ui-en-menu'));
        if (der) der.classList.add('wf-ui-rows-in');

        timerEntrada = setTimeout(() => {
            limpiarEntradaMenu({ izq, cen, der });
        }, 860);
    }

    /* =========================
       PROFILE, SOCIAL Y PANELES SECUNDARIOS
       ========================= */
    function esContenedorModalValido(el) {
        if (!el || el === document.body || el === RAIZ) return false;
        if (esHudExcluido(el) || esProtegidoShop(el, true)) return false;
        if (el === refsActuales.izq || el === refsActuales.cen || el === refsActuales.der) return false;
        if (refsActuales.btnPlay && el.contains(refsActuales.btnPlay)) return false;
        if (el.querySelector('canvas')) return false;
        if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT') return false;

        const txt = el.textContent || '';
        if (/cookie policy|we've updated our cookie/i.test(txt) && txt.length < 900) return false;
        if (/\bshop\b/i.test(txt) && /\blogout\b/i.test(txt) && /\bprofile\b/i.test(txt) && el.querySelectorAll('button, a').length <= 6) {
            return false;
        }

        const r = el.getBoundingClientRect();
        if (r.width < 200 || r.height < 110) return false;
        if (r.width > window.innerWidth * 0.94 || r.height > window.innerHeight * 0.96) return false;
        return true;
    }

    function subirAModal(ancla) {
        let cur = ancla;
        let mejor = null;
        while (cur && cur !== document.body && cur !== RAIZ) {
            if (
                cur === refsActuales.izq ||
                cur === refsActuales.cen ||
                cur === refsActuales.der ||
                (refsActuales.btnPlay && cur.contains(refsActuales.btnPlay)) ||
                cur.querySelector('canvas')
            ) {
                break;
            }
            if (esContenedorModalValido(cur)) {
                const st = getComputedStyle(cur);
                const tieneCaja =
                    st.position === 'fixed' ||
                    st.position === 'absolute' ||
                    (st.backgroundColor && !/rgba\([^)]*,\s*0\)$|transparent/.test(st.backgroundColor)) ||
                    (parseFloat(st.borderTopWidth) || 0) >= 1;
                if (tieneCaja) {
                    mejor = cur;
                    if (st.position === 'fixed' || st.position === 'absolute') {
                        const r = cur.getBoundingClientRect();
                        if (r.width >= 260 && r.height >= 180) break;
                    }
                }
            }
            cur = cur.parentElement;
        }
        return mejor;
    }

    function detectarModalesAbiertos() {
        const encontrados = new Map();

        document.querySelectorAll(
            '[id*="profile" i], [id*="social" i], [id*="friend" i], [class*="profile-panel" i], [class*="profile-modal" i], [class*="social-panel" i], [class*="social-modal" i], [class*="friends-panel" i]'
        ).forEach((el) => {
            if (!esVisible(el, 110, true) || !esContenedorModalValido(el)) return;
            encontrados.set(el, 'rich');
        });

        document.querySelectorAll('h1, h2, h3, h4, div, span, p').forEach((el) => {
            if (esHudExcluido(el) || !esVisible(el, 10, true)) return;
            if (el.children.length > 1) return;
            if (el.closest('button, a, [role="button"]')) return;

            const txt = limpiarTexto(el.textContent);
            if (!txt || txt.length > 96) return;

            const esRico = REGEX_ANCLA_SOCIAL.test(txt) || REGEX_TEXTO_SOCIAL.test(txt) || REGEX_ANCLA_PROFILE.test(txt) || REGEX_ANCLA_EXTRA.test(txt);
            const esAjustes = !esRico && REGEX_ANCLA_AJUSTES.test(txt);
            if (!esRico && !esAjustes) return;

            const modal = subirAModal(el);
            if (!modal) return;
            if (!encontrados.has(modal) || esRico) {
                encontrados.set(modal, esRico ? 'rich' : 'settings');
            }
        });

        const lista = Array.from(encontrados.keys());
        const filtrados = new Map();
        lista.forEach((m) => {
            const envuelveOtroGrande = lista.some((otro) => otro !== m && m.contains(otro) && (m.getBoundingClientRect().width > window.innerWidth * 0.85));
            if (!envuelveOtroGrande) filtrados.set(m, encontrados.get(m));
        });
        return filtrados;
    }

    function decorarModal(modal, tipo = 'rich', seccionHint = null) {
        if (!modal || esHudExcluido(modal) || esProtegidoShop(modal, true)) return null;
        const esAjustes = tipo === 'settings';

        modal.classList.add('wf-ui-modal');
        prepararEscaneoSeccion(modal);
        decorarScrollbars(modal);

        let secDetectada = seccionHint || detectarSeccionEnContenedor(modal);
        if (!secDetectada) {
            secDetectada = seccionPanelMap.get(modal) || (esAjustes ? 'options' : 'custom');
        }
        modal.dataset.wfSeccion = secDetectada;
        seccionPanelMap.set(modal, secDetectada);

        if (secDetectada !== 'servers') {
            limpiarClasesFilasServidor(modal);
        }

        modal.querySelectorAll('h1, h2, h3, h4, div, span').forEach((el) => {
            if (esHudExcluido(el) || el.children.length > 0 || el.closest('button, a')) return;
            if (REGEX_TITULO_MODAL.test(limpiarTexto(el.textContent))) {
                decorarTituloTactico(el);
            }
        });

        modal.querySelectorAll('[role="tab"], .tab').forEach((tab) => {
            if (esHudExcluido(tab) || esProtegidoShop(tab)) return;
            if (tab.dataset.wfUiTab !== '1') {
                tab.dataset.wfUiTab = '1';
                tab.classList.add('wf-ui-tab');
                if (!tienePseudoNativo(tab, '::after')) {
                    if (getComputedStyle(tab).position === 'static') tab.classList.add('wf-ui-rel');
                    tab.classList.add('wf-ui-tab-line');
                }
            }
        });

        let itemIdx = 0;
        const botones = modal.querySelectorAll('button, input[type="button"], input[type="submit"], [role="button"], a');
        if (!esAjustes || botones.length <= 45) {
            botones.forEach((btn) => {
                if (btn.tagName === 'INPUT' && btn.type !== 'button' && btn.type !== 'submit') return;
                if (btn.tagName === 'A' && btn.children.length > 2 && limpiarTexto(btn.textContent).length > 36) return;
                if (esHudExcluido(btn)) return;
                marcarBoton(btn);
                if (!esAjustes && !btn.classList.contains('wf-ui-stagger')) {
                    btn.classList.add('wf-ui-stagger');
                    btn.style.setProperty('--wf-ui-delay', `${Math.min(itemIdx * 24, 240)}ms`);
                    itemIdx++;
                }
            });
        }

        modal.querySelectorAll('input[type="text"], input[type="search"], input[type="password"], input:not([type])').forEach((inp) => {
            if (esHudExcluido(inp) || esProtegidoShop(inp)) return;
            inp.classList.add('wf-ui-input');
            if (!esAjustes && !inp.classList.contains('wf-ui-stagger')) {
                inp.classList.add('wf-ui-stagger');
                inp.style.setProperty('--wf-ui-delay', `${Math.min(itemIdx * 24, 240)}ms`);
                itemIdx++;
            }
        });

        if (SECCIONES_PANEL_DER.has(secDetectada) || esAjustes) {
            decorarContenidoSeccionDerecha(modal, secDetectada);
            return secDetectada;
        }

        decorarAvatar(modal);
        decorarBarraXp(modal);

        Array.from(modal.querySelectorAll('section, [class*="card" i], [class*="section" i]')).forEach((card, idx) => {
            if (card === modal || esHudExcluido(card) || esProtegidoShop(card, true)) return;
            const r = card.getBoundingClientRect();
            if (r.width < 160 || r.height < 52 || r.height > modal.getBoundingClientRect().height * 0.92) return;
            card.classList.add('wf-ui-modal-card');
            if (idx < 16 && !card.classList.contains('wf-ui-row-stagger')) {
                card.classList.add('wf-ui-row-stagger');
                card.style.setProperty('--wf-ui-rdelay', `${idx * 22}ms`);
            }
        });

        return secDetectada;
    }

    function dispararEntradaModal(modal, seccion = null) {
        if (!modal || !activo) return;
        const sec = seccion || seccionPanelMap.get(modal) || detectarSeccionEnContenedor(modal);
        modalAbierto = true;
        if (sec) {
            dispararTransicionSeccion(modal, sec, direccionActual);
        } else {
            const yaTenia = modal.classList.contains('wf-ui-popup-in');
            limpiarEntradaModal(modal);
            if (yaTenia) void modal.offsetWidth;
            sincronizarAtributosRaiz();
            modal.classList.add('wf-ui-popup-in', 'wf-ui-rows-in');
            timersLimpiezaModal.set(modal, setTimeout(() => {
                limpiarEntradaModal(modal);
            }, 620));
        }
    }

    function actualizarEstadoModales(escanearNuevos = false) {
        let algunoVisible = false;
        let modalActivoPrincipal = null;

        for (const m of Array.from(modalesRastreados)) {
            if (!m.isConnected) {
                modalesRastreados.delete(m);
                continue;
            }
            const vis = esVisible(m, 80, true);
            const antes = Boolean(estadoVisibleModal.get(m));
            estadoVisibleModal.set(m, vis);

            if (vis) {
                algunoVisible = true;
                modalActivoPrincipal = m;
                const secAhora = (escanearNuevos && seccionPendiente) ? seccionPendiente : detectarSeccionEnContenedor(m);
                const secAntes = seccionPanelMap.get(m);
                const cambioContenidoEnMismoModal = Boolean(secAhora && secAntes && secAhora !== secAntes);

                if ((!antes || cambioContenidoEnMismoModal) && activo) {
                    const secFinal = decorarModal(m, tipoModalMap.get(m) || 'rich', secAhora || secAntes);
                    dispararEntradaModal(m, secFinal);
                    if (secFinal) actualizarBotonNavActivo(secFinal);
                }
            } else if (antes) {
                limpiarEntradaModal(m);
            }
        }

        if (escanearNuevos) {
            const encontrados = detectarModalesAbiertos();
            if (!observadorModales) {
                observadorModales = new MutationObserver(() => {
                    actualizarEstadoModales(false);
                });
            }

            encontrados.forEach((tipo, m) => {
                const esNuevo = !modalesRastreados.has(m);
                if (esNuevo) {
                    modalesRastreados.add(m);
                    observadorModales.observe(m, {
                        attributes: true,
                        attributeFilter: ['style', 'class', 'hidden', 'aria-hidden']
                    });
                }
                tipoModalMap.set(m, tipo);
                const antes = Boolean(estadoVisibleModal.get(m));
                estadoVisibleModal.set(m, true);
                algunoVisible = true;
                modalActivoPrincipal = m;

                const secAntes = seccionPanelMap.get(m);
                const secFinal = decorarModal(m, tipo, seccionPendiente || detectarSeccionEnContenedor(m) || secAntes);
                const cambioSeccion = Boolean(secFinal && secAntes && secFinal !== secAntes);

                if ((esNuevo || !antes || cambioSeccion) && activo) {
                    dispararEntradaModal(m, secFinal);
                    if (secFinal) actualizarBotonNavActivo(secFinal);
                }
            });

            // Si la columna derecha cambió de sección in-place (ej. Servers -> Options -> Theme -> Hotkeys)
            if (!algunoVisible && refsActuales.der && esVisible(refsActuales.der, 60, true)) {
                const secDerAntes = seccionPanelMap.get(refsActuales.der) || refsActuales.der.dataset.wfSeccion || 'servers';
                const secDerAhora = detectarSeccionEnContenedor(refsActuales.der) || seccionPendiente;
                if (secDerAhora && secDerAhora !== secDerAntes && Date.now() - ultimoCambioSeccionMs > 80) {
                    direccionActual = calcularDireccionSeccion(secDerAntes, secDerAhora);
                    if (secDerAhora === 'servers') limpiarClasesAjustes(refsActuales.der);
                    decorarPanelServidores(refsActuales.der);
                    dispararTransicionSeccion(refsActuales.der, secDerAhora, direccionActual);
                    actualizarBotonNavActivo(secDerAhora);
                }
            }
        }

        if (algunoVisible !== modalAbierto) {
            const seCerroModal = modalAbierto && !algunoVisible;
            modalAbierto = algunoVisible;
            if (seCerroModal) {
                seccionActual = refsActuales.der ? (detectarSeccionEnContenedor(refsActuales.der) || 'servers') : 'servers';
                seccionPendiente = null;
                actualizarBotonNavActivo(refsActuales.der ? seccionActual : null);
            }
            sincronizarAtributosRaiz();
        } else if (algunoVisible && modalActivoPrincipal && seccionPendiente) {
            seccionPendiente = null;
        }
    }

    function programarEscaneoModales(seccionHint = null) {
        if (seccionHint) seccionPendiente = seccionHint;
        timersBurstModal.forEach((t) => clearTimeout(t));
        timersBurstModal = [24, 110, 260].map((ms) =>
            setTimeout(() => {
                if (activo || modalesRastreados.size > 0) {
                    actualizarEstadoModales(true);
                }
                if (ms === 260) seccionPendiente = null;
            }, ms)
        );
    }

    document.addEventListener('click', (e) => {
        if (!menuVisible && !modalAbierto) return;
        const t = e.target;
        if (!t || t.nodeType !== 1 || esDelSistemaWarfre(t)) return;

        // Acordeón de categorías dentro de Options / Hotkeys / Theme / Cell Panel
        const head = t.closest('.wf-ui-opt-head');
        if (head && !t.closest('button, a, input, select')) {
            const sig = head.nextElementSibling;
            if (sig) setTimeout(() => { if (esVisible(sig, 8)) dispararAperturaAcordeon(sig); }, 25);
            return;
        }

        const accion = t.closest('button, a, [role="button"], [role="tab"], .tab, .wf-ui-tab');
        if (!accion || esProtegidoShop(accion)) return;

        if ((accion.matches('[role="tab"], .tab') || accion.classList.contains('wf-ui-tab')) && (!refsActuales.der || !refsActuales.der.contains(accion))) {
            const modalPadre = accion.closest('.wf-ui-modal');
            if (modalPadre) {
                modalPadre.querySelectorAll('.wf-ui-tab-activa').forEach((tb) => tb.classList.remove('wf-ui-tab-activa'));
                accion.classList.add('wf-ui-tab-activa');
                const cuerpo = modalPadre.querySelector('.wf-ui-scroll') || modalPadre.querySelector('tbody')?.parentElement || modalPadre.lastElementChild;
                if (cuerpo && cuerpo !== accion && !cuerpo.contains(accion)) {
                    dispararSubSwap(cuerpo, 1);
                }
            }
            return;
        }

        const txt = limpiarTexto((accion.textContent || '') + ' ' + (accion.getAttribute('aria-label') || '') + ' ' + (accion.getAttribute('title') || ''));
        const secClick = identificarSeccionPorTexto(txt, true) || accion.dataset.wfNavSec || null;

        if (secClick) {
            const dirNueva = calcularDireccionSeccion(seccionActual, secClick);
            const cambio = secClick !== seccionActual;
            direccionActual = dirNueva;
            actualizarBotonNavActivo(secClick, accion);

            if (secClick === 'servers' && refsActuales.der && !modalAbierto && cambio) {
                limpiarClasesAjustes(refsActuales.der);
                dispararTransicionSeccion(refsActuales.der, 'servers', dirNueva);
                decorarFilasServidor(refsActuales.der, true, dirNueva);
            }
            programarEscaneoModales(secClick);
            return;
        }

        if (REGEX_TRIGGER_MODAL.test(txt) || REGEX_BACK.test(txt) || REGEX_CLOSE_TEXT.test(txt) || REGEX_CLOSE_ICON.test(txt)) {
            programarEscaneoModales(null);
        }
    }, { passive: true });

    /* =========================
       INTERRUPTOR ÚNICO EN EL MENÚ
       ========================= */
    function actualizarBotonToggle(btn) {
        if (!btn) return;
        btn.setAttribute('aria-pressed', activo ? 'true' : 'false');
        btn.title = activo ? 'Desactivar animaciones del menú' : 'Activar animaciones del menú';
    }

    function crearBotonToggle() {
        const btn = document.createElement('button');
        btn.id = 'wf-ui-toggle';
        btn.type = 'button';
        btn.innerHTML = `
            <span class="wf-ui-izq">
                <span class="wf-ui-indicador"></span>
                <span>Animaciones UI</span>
            </span>
            <span class="wf-ui-switch" aria-hidden="true"></span>
        `;
        actualizarBotonToggle(btn);

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            activo = !activo;
            guardarEstado(activo);
            sincronizarAtributosRaiz();
            actualizarBotonToggle(btn);
            if (activo) {
                if (menuVisible && refsActuales.cen) {
                    decorarElementos(refsActuales);
                    dispararEntradaMenu(refsActuales);
                }
                actualizarEstadoModales(true);
            } else {
                limpiarEscHud();
                limpiarEstadoHoverLogo();
                limpiarEntradaMenu(refsActuales);
                modalesRastreados.forEach((m) => limpiarEntradaModal(m));
            }
        });

        return btn;
    }

    function encontrarPuntoInsercion(cen, btnPlay) {
        const btnTop10 = cen.querySelector('#wf-btn-abrir');
        if (btnTop10 && btnTop10.parentElement) {
            return { padre: btnTop10.parentElement, antes: btnTop10 };
        }

        const social = cen.querySelector('#main-social, .main-bottom-links');
        if (social && social.parentElement && cen.contains(social.parentElement) && (!btnPlay || !social.contains(btnPlay))) {
            return { padre: social.parentElement, antes: social };
        }

        const refPie = Array.from(cen.querySelectorAll('a')).find((a) =>
            /privacy policy|cookie policy/i.test(limpiarTexto(a.textContent)) ||
            (a.querySelector('svg, img, i') && limpiarTexto(a.textContent).length <= 1)
        );
        if (refPie) {
            let hijo = refPie;
            while (hijo.parentElement && hijo.parentElement !== cen) {
                if (btnPlay && hijo.parentElement.contains(btnPlay)) break;
                hijo = hijo.parentElement;
            }
            if (hijo.parentElement && (!btnPlay || !hijo.contains(btnPlay))) {
                return { padre: hijo.parentElement, antes: hijo };
            }
        }

        return { padre: cen, antes: null };
    }

    function asegurarToggleEnMenu(cen, btnPlay) {
        if (!cen) return;

        let btn = document.getElementById('wf-ui-toggle');
        if (btn && cen.contains(btn)) {
            actualizarBotonToggle(btn);
            return;
        }
        if (btn) btn.remove();

        btn = crearBotonToggle();
        btn.classList.add('wf-ui-stagger');
        btn.style.setProperty('--wf-ui-delay', '240ms');

        const { padre, antes } = encontrarPuntoInsercion(cen, btnPlay);
        if (antes && antes.parentElement === padre) {
            padre.insertBefore(btn, antes);
        } else {
            padre.appendChild(btn);
        }
    }

    /* =========================
       OBSERVACIÓN ULTRA-LIGERA (TODA LA CADENA DE ANCESTROS)
       ========================= */
    function obtenerCadenaAncestros(refs) {
        const set = new Set();
        [refs.izq, refs.cen, refs.der, refs.raiz].forEach((nodo) => {
            let cur = nodo;
            while (cur) {
                set.add(cur);
                if (cur === RAIZ) break;
                cur = cur.parentElement;
            }
        });
        return Array.from(set);
    }

    function estaMenuActivo() {
        const { cen } = refsActuales;
        if (!cen || !cen.isConnected) return false;
        return esVisible(cen, 40, true);
    }

    function alCambiarVisibilidad() {
        const visibleAhora = estaMenuActivo();
        if (visibleAhora === menuVisible) return;

        menuVisible = visibleAhora;
        sincronizarAtributosRaiz();
        if (visibleAhora && activo) {
            dispararEntradaMenu(refsActuales);

            if (!refsActuales.izq || !refsActuales.der) {
                const recheck = detectarPanelesMenu();
                if (recheck.izq && !refsActuales.izq) refsActuales.izq = recheck.izq;
                if (recheck.der && !refsActuales.der) refsActuales.der = recheck.der;
                if (recheck.raiz && refsActuales.raiz === refsActuales.cen && recheck.raiz !== recheck.cen) {
                    refsActuales.raiz = recheck.raiz;
                }
                engancharObservador(refsActuales);
                decorarElementos(refsActuales);
            } else if (refsActuales.der && esRealmentePanelServers(refsActuales.der)) {
                if (rafRefrescoFilas) cancelAnimationFrame(rafRefrescoFilas);
                rafRefrescoFilas = requestAnimationFrame(() => {
                    rafRefrescoFilas = 0;
                    if (menuVisible && refsActuales.der && esRealmentePanelServers(refsActuales.der)) {
                        decorarFilasServidor(refsActuales.der, false, 1);
                    }
                });
            }
        } else if (!visibleAhora) {
            limpiarEscHud();
            limpiarEstadoHoverLogo();
            limpiarEntradaMenu(refsActuales);
        }
    }

    function engancharObservador(refs) {
        const cadena = obtenerCadenaAncestros(refs);
        const mismaCadena = cadena.length === nodosObservados.length &&
            cadena.every((el, i) => el === nodosObservados[i]);
        if (mismaCadena) return;

        if (observadorMenu) observadorMenu.disconnect();
        nodosObservados = cadena;
        observadorMenu = new MutationObserver(alCambiarVisibilidad);
        cadena.forEach((nodo) => {
            observadorMenu.observe(nodo, {
                attributes: true,
                attributeFilter: ['style', 'class', 'hidden', 'aria-hidden']
            });
        });
    }

    function asegurarIntegracion() {
        if (modalesRastreados.size > 0 || menuVisible) {
            actualizarEstadoModales(false);
        }

        if (refsActuales.cen && refsActuales.cen.isConnected) {
            const visibleAhora = estaMenuActivo();
            if (!visibleAhora) {
                if (menuVisible) {
                    menuVisible = false;
                    sincronizarAtributosRaiz();
                    limpiarEscHud();
                    limpiarEstadoHoverLogo();
                    limpiarEntradaMenu(refsActuales);
                }
                return;
            }

            if ((!refsActuales.izq || !refsActuales.der) && intentosExtras < 6) {
                intentosExtras++;
                const recheck = detectarPanelesMenu();
                if (recheck.izq && !refsActuales.izq) refsActuales.izq = recheck.izq;
                if (recheck.der && !refsActuales.der) refsActuales.der = recheck.der;
                if (recheck.raiz && refsActuales.raiz === refsActuales.cen && recheck.raiz !== recheck.cen) {
                    refsActuales.raiz = recheck.raiz;
                }
                engancharObservador(refsActuales);
                decorarElementos(refsActuales);
            }

            if (!menuVisible) {
                menuVisible = true;
                sincronizarAtributosRaiz();
            }
            asegurarToggleEnMenu(refsActuales.cen, refsActuales.btnPlay);
            return;
        }

        const detectados = detectarPanelesMenu();
        if (!detectados.cen) {
            intentosSinMenu++;
            if (intentosSinMenu === 5) {
                console.warn('[Warfre! UI v4.4] Aún no se detecta el botón Play/Spectate en el DOM.');
            }
            return;
        }

        refsActuales = detectados;
        decorarElementos(detectados);
        asegurarToggleEnMenu(detectados.cen, detectados.btnPlay);
        engancharObservador(detectados);

        const visibleAhora = estaMenuActivo();
        const cambioAVisible = visibleAhora && !menuVisible;
        menuVisible = visibleAhora;
        sincronizarAtributosRaiz();
        if (cambioAVisible && activo) {
            dispararEntradaMenu(detectados);
        }

        if (!logueadoIntegracion) {
            logueadoIntegracion = true;
            console.info('[Warfre! UI v4.4] Integrado:', {
                izq: Boolean(detectados.izq),
                cen: Boolean(detectados.cen),
                der: Boolean(detectados.der),
                raiz: detectados.raiz ? (detectados.raiz.id || detectados.raiz.tagName) : null
            });
        }
    }

    asegurarIntegracion();
    setInterval(asegurarIntegracion, 1500);

    window.addEventListener('storage', (e) => {
        if (e.key === CLAVE_GUARDADO) {
            activo = cargarEstado();
            sincronizarAtributosRaiz();
            actualizarBotonToggle(document.getElementById('wf-ui-toggle'));
            if (!activo) {
                limpiarEscHud();
                limpiarEstadoHoverLogo();
                limpiarEntradaMenu(refsActuales);
                modalesRastreados.forEach((m) => limpiarEntradaModal(m));
            }
        }
    });
})();
