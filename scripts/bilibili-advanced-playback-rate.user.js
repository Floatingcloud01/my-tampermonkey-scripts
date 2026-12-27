// ==UserScript==
// @name            BiliBili 高级倍速功能 (优化版)
// @namespace       cec8225d12878f0fc33997eb79a69894
// @version         2.0.0
// @description     BiliBili倍速插件优化版：自定义倍速、记忆倍速、快捷键与长按调速、SPA切集自适应、倍速时间显示、双击复制字幕、独立弹窗设置。
// @author          TheBszk (Optimized)
// @match           https://www.bilibili.com/video/*
// @match           https://www.bilibili.com/list/*
// @match           https://www.bilibili.com/bangumi/play/*
// @match           https://www.bilibili.com/cheese/play/*
// @match           https://www.bilibili.com/festival/*
// @icon            https://www.bilibili.com/favicon.ico
// @license         AGPL-3.0-or-later
// @run-at          document-idle
// @grant           none
// @updateURL       https://raw.githubusercontent.com/Floatingcloud01/my-tampermonkey-scripts/main/scripts/bilibili-advanced-playback-rate.user.js
// @downloadURL     https://raw.githubusercontent.com/Floatingcloud01/my-tampermonkey-scripts/main/scripts/bilibili-advanced-playback-rate.user.js
// ==/UserScript==

(() => {
	"use strict";

	// =========================================================================
	// 常量与配置
	// =========================================================================

	const SUPPORTED_PATH_PREFIXES = [
		"/video/",
		"/list/",
		"/bangumi/play/",
		"/cheese/play/",
		"/festival/",
	];

	function isSupportedPath() {
		return SUPPORTED_PATH_PREFIXES.some((prefix) => window.location.pathname.startsWith(prefix));
	}

	if (!isSupportedPath()) {
		return;
	}

	const MIN_RATE = 0.0625;
	const MAX_RATE = 16;
	const EPSILON = 1e-4;

	const DEFAULT_RATES = [4, 3, 2.5, 2, 1.5, 1, 0.5];
	const DEFAULT_CONFIG = Object.freeze({
		rates: DEFAULT_RATES,
		rate: 1,
		showTimeState: false,
		arrowRightSpeed: "2x",
		arrowRightDelay: 350,
		switchCustomSpeed: false,
		defaultWideScreen: false,
		enableSubtitleKey: true,
		enableWebFullKey: true,
		enableWideKey: true,
		enableDblClickCopySubtitle: true,
	});

	// 兼容原版 v1.9 的 localStorage 键名，升级无缝继承旧配置
	const STORAGE_KEYS = Object.freeze({
		RATE_ARRAY: "custom_rate_array",
		RATE: "custom_rate",
		SHOW_TIME: "custom_showtimestate",
		ARROW_RIGHT_SPEED: "custom_arrowrightspeed",
		ARROW_RIGHT_DELAY: "custom_arrowrightdelay",
		SWITCH_CUSTOM_SPEED: "custom_switchcustomspeed",
		DEFAULT_WIDE_SCREEN: "custom_defaultwidescreen",
		ENABLE_SUBTITLE_KEY: "custom_enable_subtitle_key",
		ENABLE_WEBFULL_KEY: "custom_enable_webfull_key",
		ENABLE_WIDE_KEY: "custom_enable_wide_key",
		ENABLE_DBLCLICK_COPY_SUBTITLE: "custom_enable_dblclick_copy_subtitle",
	});

	const SELECTORS = Object.freeze({
		PLAYER_ROOT: "#bilibili-player",
		PLAYER_CONTAINER: ".bpx-player-container",
		VIDEO_WRAP: ".bpx-player-video-wrap",
		VIDEO_AREA: ".bpx-player-video-area",
		MEDIA: "video, bwp-video",
		RATE_MENU: ".bpx-player-ctrl-playbackrate-menu",
		RATE_RESULT: ".bpx-player-ctrl-playbackrate-result",
		CONTROL_ENTITY: ".bpx-player-control-entity",
		CONTROL_WRAP: ".bpx-player-control-wrap",
		WIDE_BTN: "#bilibili-player .bpx-player-ctrl-wide",
		WEB_FULL_BTN: "#bilibili-player .bpx-player-ctrl-web",
		SUBTITLE_CTRL: "#bilibili-player .bpx-player-ctrl-subtitle",
		SUBTITLE_CLOSE: ".bpx-player-ctrl-subtitle-close-switch",
		SUBTITLE_LANG_ITEMS: ".bpx-player-ctrl-subtitle-language-item",
		SUBTITLE_GROUP: ".bpx-player-subtitle-panel-major-group",
		SUBTITLE_TEXT: ".bpx-player-subtitle-panel-text",
	});

	const MENU_ITEM_CLASS = "bpx-player-ctrl-playbackrate-menu-item";
	const MENU_ACTIVE_CLASS = "bpx-state-active";
	const CUSTOM_MENU_MARKER = "data-bili-adv-rate";
	const PREFERRED_SUBTITLE_LANGS = [
		"zh-Hans",
		"zh-CN",
		"ai-zh",
		"zh-Hant",
		"zh-HK",
		"zh-TW",
		"en-US",
		"ai-en",
	];

	// =========================================================================
	// 纯工具函数（解析、格式化、存储、DOM 辅助）
	// =========================================================================

	function clampRate(value) {
		const num = typeof value === "number" ? value : Number.parseFloat(String(value).trim());
		if (!Number.isFinite(num) || num <= 0) {
			return 1;
		}
		const clamped = Math.min(MAX_RATE, Math.max(MIN_RATE, num));
		return Math.round(clamped * 1000) / 1000;
	}

	function formatRateLabel(rate) {
		const normalized = clampRate(rate);
		return Number.isInteger(normalized) ? `${normalized}.0x` : `${normalized}x`;
	}

	function parseRateList(raw) {
		if (typeof raw !== "string") {
			return { ok: false, error: "请输入有效的倍速列表。" };
		}
		// 兼容中文逗号、顿号、分号与空格
		const tokens = raw
			.replace(/[，、;；\s]+/g, ",")
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);

		if (tokens.length === 0) {
			return { ok: false, error: "倍速列表不能为空。" };
		}

		const parsed = [];
		for (const token of tokens) {
			if (!/^\d+(?:\.\d+)?$/.test(token)) {
				return { ok: false, error: `包含无效倍速值：“${token}”` };
			}
			const num = Number.parseFloat(token);
			if (!Number.isFinite(num) || num < MIN_RATE || num > MAX_RATE) {
				return {
					ok: false,
					error: `倍速值 “${token}” 超出范围（需在 ${MIN_RATE} ~ ${MAX_RATE} 之间）。`,
				};
			}
			parsed.push(Math.round(num * 1000) / 1000);
		}

		const uniqueSorted = [...new Set(parsed)].toSorted((a, b) => b - a);
		return { ok: true, rates: uniqueSorted };
	}

	function parseArrowRightSpec(raw) {
		const text = String(raw ?? "").trim();
		const match = /^(\d+(?:\.\d+)?)\s*(x)?$/i.exec(text);
		if (!match) {
			return {
				ok: false,
				error: "长按右方向键速度格式无效（示例：2.5 为固定倍速，1.5x 为相对当前倍速倍率）。",
			};
		}
		const value = Math.round(Number.parseFloat(match[1]) * 1000) / 1000;
		const isMultiplier = Boolean(match[2]);

		if (!Number.isFinite(value) || value <= 0) {
			return { ok: false, error: "长按右方向键速度必须大于 0。" };
		}
		if (!isMultiplier && (value < MIN_RATE || value > MAX_RATE)) {
			return {
				ok: false,
				error: `固定倍速需在 ${MIN_RATE} ~ ${MAX_RATE} 之间。`,
			};
		}
		if (isMultiplier && value > MAX_RATE) {
			return {
				ok: false,
				error: `相对倍率需在 0 ~ ${MAX_RATE}x 之间。`,
			};
		}

		return {
			ok: true,
			value,
			isMultiplier,
			normalized: isMultiplier ? `${value}x` : String(value),
		};
	}

	function parseDelay(raw) {
		const num = Number.parseInt(String(raw ?? "").trim(), 10);
		if (!Number.isFinite(num) || num < 150 || num > 2000) {
			return { ok: false, error: "长按触发延迟需在 150 ~ 2000 毫秒之间。" };
		}
		return { ok: true, delay: num };
	}

	function formatClockTime(seconds) {
		if (!Number.isFinite(seconds) || seconds < 0) {
			return "--:--";
		}
		const totalSeconds = Math.floor(seconds);
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const secs = totalSeconds % 60;
		const mm = String(minutes).padStart(2, "0");
		const ss = String(secs).padStart(2, "0");
		return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
	}

	function safeStorageGet(key) {
		try {
			return localStorage.getItem(key);
		} catch {
			return null;
		}
	}

	function safeStorageSet(key, value) {
		try {
			localStorage.setItem(key, String(value));
		} catch {
			// 无痕模式或存储配额满时静默降级
		}
	}

	function readBoolSetting(key, fallback) {
		const raw = safeStorageGet(key);
		if (raw === null) return fallback;
		return raw === "true";
	}

	function el(tag, props = {}, ...children) {
		const node = document.createElement(tag);
		for (const [key, val] of Object.entries(props)) {
			if (val === undefined || val === null || val === false) continue;
			if (key === "className") {
				node.className = val;
			} else if (key === "dataset") {
				for (const [dk, dv] of Object.entries(val)) {
					node.dataset[dk] = dv;
				}
			} else if (key === "style" && typeof val === "object") {
				Object.assign(node.style, val);
			} else if (key.startsWith("on") && typeof val === "function") {
				node.addEventListener(key.slice(2).toLowerCase(), val);
			} else if (key in node && key !== "list") {
				node[key] = val;
			} else {
				node.setAttribute(key, val === true ? "" : String(val));
			}
		}
		for (const child of children) {
			if (child === undefined || child === null || child === false) continue;
			node.append(typeof child === "string" ? document.createTextNode(child) : child);
		}
		return node;
	}

	async function copyTextToClipboard(text) {
		if (navigator.clipboard?.writeText) {
			try {
				await navigator.clipboard.writeText(text);
				return true;
			} catch {
				// 降级到旧式复制
			}
		}
		const textarea = document.createElement("textarea");
		textarea.value = text;
		textarea.setAttribute("readonly", "");
		Object.assign(textarea.style, {
			position: "fixed",
			top: "-9999px",
			left: "-9999px",
			opacity: "0",
		});
		document.body.appendChild(textarea);
		textarea.select();
		let copied = false;
		try {
			copied = document.execCommand("copy");
		} catch {
			copied = false;
		} finally {
			textarea.remove();
		}
		return copied;
	}

	// =========================================================================
	// 配置仓库
	// =========================================================================

	class ConfigStore {
		constructor() {
			this.state = { ...DEFAULT_CONFIG };
			this.reload();
		}

		reload() {
			const rawRates = safeStorageGet(STORAGE_KEYS.RATE_ARRAY);
			const parsedRates = rawRates ? parseRateList(rawRates) : { ok: false };
			if (parsedRates.ok) {
				this.state.rates = parsedRates.rates;
			} else {
				this.state.rates = [...DEFAULT_RATES];
				safeStorageSet(STORAGE_KEYS.RATE_ARRAY, this.state.rates.join(","));
			}

			const rawRate = safeStorageGet(STORAGE_KEYS.RATE);
			this.state.rate = rawRate !== null ? clampRate(rawRate) : DEFAULT_CONFIG.rate;

			const rawArrow = safeStorageGet(STORAGE_KEYS.ARROW_RIGHT_SPEED);
			const parsedArrow = rawArrow ? parseArrowRightSpec(rawArrow) : { ok: false };
			if (parsedArrow.ok) {
				this.state.arrowRightSpeed = parsedArrow.normalized;
			} else {
				this.state.arrowRightSpeed = DEFAULT_CONFIG.arrowRightSpeed;
				safeStorageSet(STORAGE_KEYS.ARROW_RIGHT_SPEED, this.state.arrowRightSpeed);
			}

			const rawDelay = safeStorageGet(STORAGE_KEYS.ARROW_RIGHT_DELAY);
			const parsedDelay = rawDelay ? parseDelay(rawDelay) : { ok: false };
			this.state.arrowRightDelay = parsedDelay.ok ? parsedDelay.delay : DEFAULT_CONFIG.arrowRightDelay;

			this.state.showTimeState = readBoolSetting(STORAGE_KEYS.SHOW_TIME, DEFAULT_CONFIG.showTimeState);
			this.state.switchCustomSpeed = readBoolSetting(
				STORAGE_KEYS.SWITCH_CUSTOM_SPEED,
				DEFAULT_CONFIG.switchCustomSpeed,
			);
			this.state.defaultWideScreen = readBoolSetting(
				STORAGE_KEYS.DEFAULT_WIDE_SCREEN,
				DEFAULT_CONFIG.defaultWideScreen,
			);
			this.state.enableSubtitleKey = readBoolSetting(
				STORAGE_KEYS.ENABLE_SUBTITLE_KEY,
				DEFAULT_CONFIG.enableSubtitleKey,
			);
			this.state.enableWebFullKey = readBoolSetting(
				STORAGE_KEYS.ENABLE_WEBFULL_KEY,
				DEFAULT_CONFIG.enableWebFullKey,
			);
			this.state.enableWideKey = readBoolSetting(
				STORAGE_KEYS.ENABLE_WIDE_KEY,
				DEFAULT_CONFIG.enableWideKey,
			);
			this.state.enableDblClickCopySubtitle = readBoolSetting(
				STORAGE_KEYS.ENABLE_DBLCLICK_COPY_SUBTITLE,
				DEFAULT_CONFIG.enableDblClickCopySubtitle,
			);
		}

		setRate(rate) {
			const normalized = clampRate(rate);
			this.state.rate = normalized;
			safeStorageSet(STORAGE_KEYS.RATE, normalized);
			return normalized;
		}

		setShowTimeState(enabled) {
			this.state.showTimeState = Boolean(enabled);
			safeStorageSet(STORAGE_KEYS.SHOW_TIME, this.state.showTimeState);
			return this.state.showTimeState;
		}

		saveSettings(next) {
			this.state.rates = [...next.rates];
			this.state.arrowRightSpeed = next.arrowRightSpeed;
			this.state.arrowRightDelay = next.arrowRightDelay;
			this.state.switchCustomSpeed = Boolean(next.switchCustomSpeed);
			this.state.defaultWideScreen = Boolean(next.defaultWideScreen);
			this.state.showTimeState = Boolean(next.showTimeState);
			this.state.enableSubtitleKey = Boolean(next.enableSubtitleKey);
			this.state.enableWebFullKey = Boolean(next.enableWebFullKey);
			this.state.enableWideKey = Boolean(next.enableWideKey);
			this.state.enableDblClickCopySubtitle = Boolean(next.enableDblClickCopySubtitle);

			safeStorageSet(STORAGE_KEYS.RATE_ARRAY, this.state.rates.join(","));
			safeStorageSet(STORAGE_KEYS.ARROW_RIGHT_SPEED, this.state.arrowRightSpeed);
			safeStorageSet(STORAGE_KEYS.ARROW_RIGHT_DELAY, this.state.arrowRightDelay);
			safeStorageSet(STORAGE_KEYS.SWITCH_CUSTOM_SPEED, this.state.switchCustomSpeed);
			safeStorageSet(STORAGE_KEYS.DEFAULT_WIDE_SCREEN, this.state.defaultWideScreen);
			safeStorageSet(STORAGE_KEYS.SHOW_TIME, this.state.showTimeState);
			safeStorageSet(STORAGE_KEYS.ENABLE_SUBTITLE_KEY, this.state.enableSubtitleKey);
			safeStorageSet(STORAGE_KEYS.ENABLE_WEBFULL_KEY, this.state.enableWebFullKey);
			safeStorageSet(STORAGE_KEYS.ENABLE_WIDE_KEY, this.state.enableWideKey);
			safeStorageSet(
				STORAGE_KEYS.ENABLE_DBLCLICK_COPY_SUBTITLE,
				this.state.enableDblClickCopySubtitle,
			);
		}

		computeArrowRightRate(baseRate) {
			const spec = parseArrowRightSpec(this.state.arrowRightSpeed);
			if (!spec.ok) {
				return clampRate(baseRate * 2);
			}
			return clampRate(spec.isMultiplier ? baseRate * spec.value : spec.value);
		}
	}

	// =========================================================================
	// 播放器浮层提示（倍速提示 + 倍速时间显示）
	// =========================================================================

	class PlayerOverlay {
		constructor() {
			this.hideTimer = null;
			this.lastTimeText = "";

			this.tipEl = this.#createBadge({
				right: "20px",
				bottom: "64px",
				fontSize: "18px",
				fontWeight: "600",
			});

			this.timeEl = this.#createBadge({
				top: "18px",
				right: "18px",
				fontSize: "16px",
				fontWeight: "500",
				fontVariantNumeric: "tabular-nums",
			});
		}

		#createBadge(extraStyle) {
			return el("div", {
				style: {
					display: "none",
					position: "absolute",
					zIndex: "1000",
					padding: "6px 12px",
					borderRadius: "6px",
					backgroundColor: "rgba(0, 0, 0, 0.65)",
					backdropFilter: "blur(4px)",
					color: "#ffffff",
					textShadow: "0 1px 2px rgba(0, 0, 0, 0.6)",
					lineHeight: "1.3",
					pointerEvents: "none",
					userSelect: "none",
					webkitUserSelect: "none",
					...extraStyle,
				},
			});
		}

		mount(container) {
			if (!container) return;
			if (this.tipEl.parentElement !== container) {
				container.appendChild(this.tipEl);
			}
			if (this.timeEl.parentElement !== container) {
				container.appendChild(this.timeEl);
			}
		}

		showTip(message, durationMs = 1200) {
			const controlEntity = document.querySelector(SELECTORS.CONTROL_ENTITY);
			const controlWrap = document.querySelector(SELECTORS.CONTROL_WRAP);
			const isControlHidden = controlEntity?.getAttribute("data-shadow-show") === "true";
			const bottomOffset = isControlHidden ? 0 : (controlWrap?.clientHeight || 0);

			this.tipEl.style.bottom = `${bottomOffset + 20}px`;
			this.tipEl.textContent = message;
			this.tipEl.style.display = "block";

			if (this.hideTimer !== null) {
				clearTimeout(this.hideTimer);
			}
			this.hideTimer = window.setTimeout(() => {
				this.tipEl.style.display = "none";
				this.hideTimer = null;
			}, durationMs);
		}

		showRate(rate, prefix = "速度") {
			this.showTip(`${prefix}: ${formatRateLabel(rate)}`, 1200);
		}

		setTimeVisible(visible) {
			this.timeEl.style.display = visible ? "block" : "none";
			if (!visible) {
				this.lastTimeText = "";
			}
		}

		updateTime(currentTime, duration, playbackRate) {
			if (this.timeEl.style.display === "none") return;
			const safeRate = playbackRate > 0 ? playbackRate : 1;
			const text = `${formatClockTime(currentTime / safeRate)} / ${formatClockTime(duration / safeRate)}`;
			if (text !== this.lastTimeText) {
				this.lastTimeText = text;
				this.timeEl.textContent = text;
			}
		}
	}

	// =========================================================================
	// 独立 Shadow DOM 设置弹窗（基于原生 <dialog> + Pointer Capture 拖拽）
	// =========================================================================

	class SettingsDialog {
		constructor(configStore, onSave) {
			this.configStore = configStore;
			this.onSave = onSave;
			this.host = null;
			this.shadow = null;
			this.dialog = null;
			this.form = null;
			this.errorEl = null;
			this.inputs = {};
			this.hasDragged = false;
			this.dragOffsetX = 0;
			this.dragOffsetY = 0;
		}

		isOpen() {
			return Boolean(this.dialog?.open);
		}

		#ensureMounted() {
			const targetRoot = document.fullscreenElement || document.body;
			if (!this.host) {
				this.host = document.createElement("div");
				this.host.id = "bili-adv-rate-settings-host";
				this.shadow = this.host.attachShadow({ mode: "open" });
				this.#buildShadowDom();
			}
			if (this.host.parentElement !== targetRoot) {
				targetRoot.appendChild(this.host);
			}
		}

		#buildShadowDom() {
			const style = document.createElement("style");
			style.textContent = `
				:host {
					all: initial;
					font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
				}
				* {
					box-sizing: border-box;
				}
				dialog {
					margin: auto;
					padding: 0;
					width: min(400px, calc(100vw - 24px));
					max-height: calc(100vh - 24px);
					border: 1px solid var(--brs-border);
					border-radius: 12px;
					background: var(--brs-bg);
					color: var(--brs-text);
					box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
					overflow: hidden;
					--brs-bg: #ffffff;
					--brs-surface: #f6f7f8;
					--brs-border: #e3e5e7;
					--brs-text: #18191c;
					--brs-muted: #61666d;
					--brs-accent: #00aeec;
					--brs-accent-hover: #009cd6;
					--brs-danger: #f85a54;
				}
				@media (prefers-color-scheme: dark) {
					dialog {
						--brs-bg: #1e2024;
						--brs-surface: #272a30;
						--brs-border: #3a3f47;
						--brs-text: #eef0f4;
						--brs-muted: #9da4b0;
					}
				}
				dialog:modal {
					overscroll-behavior: contain;
				}
				dialog::backdrop {
					overflow: hidden;
					overscroll-behavior: contain;
					background: rgba(0, 0, 0, 0.45);
					backdrop-filter: blur(2px);
				}
				.header {
					display: flex;
					align-items: center;
					justify-content: space-between;
					padding: 12px 16px;
					background: var(--brs-accent);
					color: #ffffff;
					cursor: grab;
					touch-action: none;
					-webkit-user-select: none;
					user-select: none;
				}
				.header.dragging {
					cursor: grabbing;
				}
				.title {
					margin: 0;
					font-size: 15px;
					font-weight: 600;
					letter-spacing: 0.2px;
				}
				.close-btn {
					appearance: none;
					border: none;
					background: transparent;
					color: #ffffff;
					width: 28px;
					height: 28px;
					border-radius: 6px;
					font-size: 20px;
					line-height: 1;
					cursor: pointer;
					display: grid;
					place-items: center;
					transition: background-color 0.15s ease;
				}
				.close-btn:hover {
					background: rgba(255, 255, 255, 0.2);
				}
				.body {
					padding: 16px;
					overflow-y: auto;
					max-height: calc(100vh - 150px);
					display: flex;
					flex-direction: column;
					gap: 12px;
				}
				.field {
					display: flex;
					flex-direction: column;
					gap: 5px;
				}
				.field label {
					font-size: 13px;
					font-weight: 600;
					color: var(--brs-text);
				}
				.field .hint {
					font-size: 12px;
					color: var(--brs-muted);
				}
				.field input[type="text"],
				.field input[type="number"] {
					width: 100%;
					padding: 8px 10px;
					border-radius: 6px;
					border: 1px solid var(--brs-border);
					background: var(--brs-surface);
					color: var(--brs-text);
					font-size: 13px;
					outline: none;
					transition: border-color 0.15s ease, box-shadow 0.15s ease;
				}
				.field input:focus {
					border-color: var(--brs-accent);
					box-shadow: 0 0 0 2px rgba(0, 174, 236, 0.2);
				}
				.row-2 {
					display: grid;
					grid-template-columns: 1fr 130px;
					gap: 10px;
				}
				.section-title {
					margin: 4px 0 0;
					font-size: 12px;
					font-weight: 600;
					color: var(--brs-muted);
					text-transform: uppercase;
					letter-spacing: 0.4px;
				}
				.checks {
					display: flex;
					flex-direction: column;
					gap: 8px;
					padding: 10px 12px;
					border-radius: 8px;
					background: var(--brs-surface);
					border: 1px solid var(--brs-border);
				}
				.check-item {
					display: flex;
					align-items: center;
					gap: 8px;
					font-size: 13px;
					cursor: pointer;
					color: var(--brs-text);
				}
				.check-item input[type="checkbox"] {
					width: 15px;
					height: 15px;
					margin: 0;
					accent-color: var(--brs-accent);
					cursor: pointer;
				}
				.error-box {
					display: none;
					padding: 8px 10px;
					border-radius: 6px;
					background: rgba(248, 90, 84, 0.12);
					border: 1px solid rgba(248, 90, 84, 0.4);
					color: var(--brs-danger);
					font-size: 12px;
					line-height: 1.4;
				}
				.error-box.visible {
					display: block;
				}
				.footer {
					display: flex;
					align-items: center;
					justify-content: space-between;
					gap: 8px;
					padding: 12px 16px;
					border-top: 1px solid var(--brs-border);
					background: var(--brs-surface);
				}
				.footer-actions {
					display: flex;
					gap: 8px;
				}
				.btn {
					appearance: none;
					border: 1px solid var(--brs-border);
					background: var(--brs-bg);
					color: var(--brs-text);
					padding: 7px 14px;
					border-radius: 6px;
					font-size: 13px;
					font-weight: 500;
					cursor: pointer;
					transition: background-color 0.15s ease, border-color 0.15s ease;
				}
				.btn:hover {
					border-color: var(--brs-accent);
				}
				.btn-primary {
					border-color: var(--brs-accent);
					background: var(--brs-accent);
					color: #ffffff;
				}
				.btn-primary:hover {
					background: var(--brs-accent-hover);
					border-color: var(--brs-accent-hover);
				}
				.btn-ghost {
					border-color: transparent;
					background: transparent;
					color: var(--brs-muted);
					padding-left: 6px;
					padding-right: 6px;
				}
				.btn-ghost:hover {
					color: var(--brs-text);
					border-color: transparent;
				}
				.kbd-note {
					font-size: 11px;
					color: var(--brs-muted);
					line-height: 1.5;
				}
			`;

			const makeCheck = (id, labelText, title) => {
				const input = el("input", { type: "checkbox", id });
				this.inputs[id] = input;
				return el("label", { className: "check-item", title }, input, el("span", {}, labelText));
			};

			this.inputs.speedList = el("input", {
				type: "text",
				id: "brs-speed-list",
				placeholder: "例如：0.5, 1, 1.5, 2, 2.5, 3, 4",
				autofocus: true,
			});
			this.inputs.arrowRightSpeed = el("input", {
				type: "text",
				id: "brs-arrow-speed",
				placeholder: "例如：2x 或 3",
			});
			this.inputs.arrowRightDelay = el("input", {
				type: "number",
				id: "brs-arrow-delay",
				min: 150,
				max: 2000,
				step: 50,
			});

			this.errorEl = el("div", { className: "error-box", role: "alert" });

			const closeBtn = el(
				"button",
				{
					type: "button",
					className: "close-btn",
					"aria-label": "关闭设置",
					onClick: () => this.dialog.close("cancel"),
				},
				"×",
			);

			const header = el(
				"div",
				{ className: "header" },
				el("h1", { id: "brs-title", className: "title" }, "BiliBili 高级倍速设置"),
				closeBtn,
			);

			this.#attachDrag(header);

			const body = el(
				"div",
				{ className: "body" },
				el(
					"div",
					{ className: "field" },
					el("label", { htmlFor: "brs-speed-list" }, "自定义倍速列表"),
					this.inputs.speedList,
					el("span", { className: "hint" }, "以逗号隔开（支持小数与中英文逗号），范围 0.0625 ~ 16"),
				),
				el(
					"div",
					{ className: "row-2" },
					el(
						"div",
						{ className: "field" },
						el("label", { htmlFor: "brs-arrow-speed" }, "长按 → 键倍速"),
						this.inputs.arrowRightSpeed,
						el("span", { className: "hint" }, "如 2.5 固定 / 1.5x 相对"),
					),
					el(
						"div",
						{ className: "field" },
						el("label", { htmlFor: "brs-arrow-delay" }, "长按延迟 (ms)"),
						this.inputs.arrowRightDelay,
						el("span", { className: "hint" }, "150 ~ 2000"),
					),
				),
				el("p", { className: "section-title" }, "播放与快捷键选项"),
				el(
					"div",
					{ className: "checks" },
					makeCheck(
						"switchCustomSpeed",
						"0~9 / Ctrl+0~9 按自定义列表档位切速",
						"关闭时按 0=0.5x，1~9 对应 1x~9x；开启时 1~9 对应自定义列表从低到高档位",
					),
					makeCheck("defaultWideScreen", "进入视频默认切换宽屏模式", "仅在普通模式下自动切换，不影响已宽屏/全屏"),
					makeCheck("showTimeState", "显示倍速换算时间（也可按 F2 切换）", "右上角显示按当前倍速换算后的已播/总时长"),
					makeCheck("enableSubtitleKey", "快捷键：字幕切换 (Z)", "自动开关或优先启用中文字幕"),
					makeCheck("enableWebFullKey", "快捷键：网页全屏 (G)", "按 G 键切换网页全屏"),
					makeCheck("enableWideKey", "快捷键：宽屏模式 (H)", "按 H 键切换宽屏模式"),
					makeCheck("enableDblClickCopySubtitle", "双击字幕复制文本", "自动去除歌词 ♪ 符号并显示复制提示"),
				),
				el(
					"div",
					{ className: "kbd-note" },
					"常用快捷键：Ctrl+↑/↓ 切换档位 · 长按 0~9 临时倍速 · Ctrl+0~9 固定倍速 · 长按 → 临时加速 · F2 时间显示",
				),
				this.errorEl,
			);

			const resetBtn = el(
				"button",
				{
					type: "button",
					className: "btn btn-ghost",
					onClick: () => this.#fillForm(DEFAULT_CONFIG),
				},
				"恢复默认",
			);

			const cancelBtn = el(
				"button",
				{
					type: "button",
					className: "btn",
					onClick: () => this.dialog.close("cancel"),
				},
				"取消",
			);

			const saveBtn = el(
				"button",
				{
					type: "submit",
					className: "btn btn-primary",
					value: "save",
				},
				"保存设置",
			);

			const footer = el(
				"div",
				{ className: "footer" },
				resetBtn,
				el("div", { className: "footer-actions" }, cancelBtn, saveBtn),
			);

			this.form = el("form", { method: "dialog", onSubmit: (e) => this.#handleSubmit(e) }, header, body, footer);

			this.dialog = el(
				"dialog",
				{
					closedby: "any",
					"aria-labelledby": "brs-title",
				},
				this.form,
			);

			// 兼容尚不支持 closedby="any" 的浏览器（如 Safari）
			if (!("closedBy" in HTMLDialogElement.prototype)) {
				let pressedOutside = false;
				const isOutside = (e) => {
					const r = this.dialog.getBoundingClientRect();
					return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
				};
				this.dialog.addEventListener("pointerdown", (e) => {
					pressedOutside = isOutside(e);
				});
				this.dialog.addEventListener("pointerup", (e) => {
					if (pressedOutside && isOutside(e)) {
						this.dialog.close("cancel");
					}
					pressedOutside = false;
				});
			}

			this.dialog.addEventListener("close", () => {
				this.dialog.returnValue = "";
				this.#clearError();
			});

			// 阻止弹窗内输入按键冒泡穿透到 B 站外层播放器快捷键
			for (const evtName of ["keydown", "keyup", "keypress"]) {
				this.dialog.addEventListener(evtName, (e) => {
					e.stopPropagation();
				});
			}

			window.addEventListener("resize", () => {
				if (this.isOpen() && this.hasDragged) {
					const rect = this.dialog.getBoundingClientRect();
					this.#moveTo(rect.left, rect.top);
				}
			});

			this.shadow.append(style, this.dialog);
		}

		#attachDrag(handle) {
			handle.addEventListener("pointerdown", (e) => {
				if (e.button !== 0 || e.target.closest("button")) return;
				const rect = this.dialog.getBoundingClientRect();
				this.dragOffsetX = e.clientX - rect.left;
				this.dragOffsetY = e.clientY - rect.top;
				if (!this.hasDragged) {
					this.hasDragged = true;
					this.dialog.style.margin = "0";
					this.dialog.style.right = "auto";
					this.dialog.style.bottom = "auto";
					this.#moveTo(rect.left, rect.top);
				}
				handle.setPointerCapture(e.pointerId);
				handle.classList.add("dragging");
			});

			handle.addEventListener("pointermove", (e) => {
				if (!handle.hasPointerCapture(e.pointerId)) return;
				this.#moveTo(e.clientX - this.dragOffsetX, e.clientY - this.dragOffsetY);
			});

			handle.addEventListener("lostpointercapture", () => {
				handle.classList.remove("dragging");
			});
		}

		#moveTo(left, top) {
			const maxLeft = Math.max(0, window.innerWidth - this.dialog.offsetWidth);
			const maxTop = Math.max(0, window.innerHeight - this.dialog.offsetHeight);
			this.dialog.style.left = `${Math.max(0, Math.min(left, maxLeft))}px`;
			this.dialog.style.top = `${Math.max(0, Math.min(top, maxTop))}px`;
		}

		#fillForm(cfg) {
			this.inputs.speedList.value = cfg.rates.join(", ");
			this.inputs.arrowRightSpeed.value = cfg.arrowRightSpeed;
			this.inputs.arrowRightDelay.value = String(cfg.arrowRightDelay);
			this.inputs.switchCustomSpeed.checked = Boolean(cfg.switchCustomSpeed);
			this.inputs.defaultWideScreen.checked = Boolean(cfg.defaultWideScreen);
			this.inputs.showTimeState.checked = Boolean(cfg.showTimeState);
			this.inputs.enableSubtitleKey.checked = Boolean(cfg.enableSubtitleKey);
			this.inputs.enableWebFullKey.checked = Boolean(cfg.enableWebFullKey);
			this.inputs.enableWideKey.checked = Boolean(cfg.enableWideKey);
			this.inputs.enableDblClickCopySubtitle.checked = Boolean(cfg.enableDblClickCopySubtitle);
			this.#clearError();
		}

		#showError(message) {
			this.errorEl.textContent = message;
			this.errorEl.classList.add("visible");
		}

		#clearError() {
			this.errorEl.textContent = "";
			this.errorEl.classList.remove("visible");
		}

		#handleSubmit(e) {
			const parsedRates = parseRateList(this.inputs.speedList.value);
			if (!parsedRates.ok) {
				e.preventDefault();
				this.#showError(parsedRates.error);
				this.inputs.speedList.focus();
				return;
			}

			const parsedArrow = parseArrowRightSpec(this.inputs.arrowRightSpeed.value);
			if (!parsedArrow.ok) {
				e.preventDefault();
				this.#showError(parsedArrow.error);
				this.inputs.arrowRightSpeed.focus();
				return;
			}

			const parsedDelay = parseDelay(this.inputs.arrowRightDelay.value);
			if (!parsedDelay.ok) {
				e.preventDefault();
				this.#showError(parsedDelay.error);
				this.inputs.arrowRightDelay.focus();
				return;
			}

			this.#clearError();
			const nextSettings = {
				rates: parsedRates.rates,
				arrowRightSpeed: parsedArrow.normalized,
				arrowRightDelay: parsedDelay.delay,
				switchCustomSpeed: this.inputs.switchCustomSpeed.checked,
				defaultWideScreen: this.inputs.defaultWideScreen.checked,
				showTimeState: this.inputs.showTimeState.checked,
				enableSubtitleKey: this.inputs.enableSubtitleKey.checked,
				enableWebFullKey: this.inputs.enableWebFullKey.checked,
				enableWideKey: this.inputs.enableWideKey.checked,
				enableDblClickCopySubtitle: this.inputs.enableDblClickCopySubtitle.checked,
			};

			this.configStore.saveSettings(nextSettings);
			this.onSave(nextSettings);
		}

		open() {
			this.#ensureMounted();
			this.configStore.reload();
			this.#fillForm(this.configStore.state);
			this.hasDragged = false;
			this.dialog.style.margin = "";
			this.dialog.style.left = "";
			this.dialog.style.top = "";
			this.dialog.style.right = "";
			this.dialog.style.bottom = "";
			if (!this.dialog.open) {
				this.dialog.showModal();
			}
		}
	}

	// =========================================================================
	// 播放器倍速控制器
	// =========================================================================

	class PlayerController {
		constructor(configStore, overlay, openSettings) {
			this.configStore = configStore;
			this.overlay = overlay;
			this.openSettings = openSettings;

			this.menuEl = null;
			this.mediaEl = null;
			this.videoWrapEl = null;
			this.videoAreaEl = null;

			this.mediaAbort = null;
			this.areaAbort = null;
			this.menuObserver = null;
			this.wrapObserver = null;

			this.appliedWideForUrl = null;
			this.lastTimeUpdateMs = 0;

			// 临时倍速会话（长按右方向键 / 按住数字键）
			this.tempSession = null;
			this.arrowHoldTimer = null;
			this.arrowHoldBaseRate = null;
		}

		isReady() {
			return Boolean(this.mediaEl?.isConnected && this.menuEl?.isConnected);
		}

		tryAttach() {
			if (!isSupportedPath()) {
				return false;
			}
			const playerRoot = document.querySelector(`${SELECTORS.PLAYER_ROOT}, ${SELECTORS.PLAYER_CONTAINER}`) || document;
			const menuEl = playerRoot.querySelector(SELECTORS.RATE_MENU);
			const videoWrapEl = playerRoot.querySelector(SELECTORS.VIDEO_WRAP);
			const mediaEl = videoWrapEl?.querySelector(SELECTORS.MEDIA) || playerRoot.querySelector(SELECTORS.MEDIA);
			const videoAreaEl = playerRoot.querySelector(SELECTORS.VIDEO_AREA) || videoWrapEl;

			if (!menuEl || !mediaEl || !videoWrapEl) {
				return false;
			}

			const menuChanged = this.menuEl !== menuEl;
			const mediaChanged = this.mediaEl !== mediaEl;
			const wrapChanged = this.videoWrapEl !== videoWrapEl;
			const areaChanged = this.videoAreaEl !== videoAreaEl;

			if (mediaChanged) {
				this.#bindMedia(mediaEl);
			}
			if (wrapChanged) {
				this.#bindVideoWrap(videoWrapEl);
			}
			if (areaChanged) {
				this.#bindVideoArea(videoAreaEl);
			}
			if (menuChanged) {
				this.#bindMenu(menuEl);
			} else if (!menuEl.querySelector(`[${CUSTOM_MENU_MARKER}]`)) {
				this.renderMenu();
			}

			this.overlay.mount(videoWrapEl);
			this.syncTimeDisplayState();

			if (mediaChanged || menuChanged) {
				this.applyRate(this.configStore.state.rate, { persist: false });
			}
			this.maybeApplyDefaultWideScreen();

			return true;
		}

		#bindMedia(mediaEl) {
			this.mediaAbort?.abort();
			this.mediaAbort = new AbortController();
			this.mediaEl = mediaEl;
			const { signal } = this.mediaAbort;

			// 切集 / 切换画质 / 切分P 时重新应用记忆倍速
			const reapplySavedRate = () => {
				if (this.tempSession) return;
				const saved = this.configStore.state.rate;
				if (Math.abs((this.mediaEl.playbackRate || 1) - saved) > EPSILON) {
					this.applyRate(saved, { persist: false });
				}
				this.refreshTimeDisplay(true);
			};

			mediaEl.addEventListener("loadedmetadata", reapplySavedRate, { signal });
			mediaEl.addEventListener("loadeddata", reapplySavedRate, { signal });

			// 临时倍速期间防止 B 站原生右方向键长按抢占播放速度
			mediaEl.addEventListener(
				"ratechange",
				() => {
					if (this.tempSession && Math.abs(mediaEl.playbackRate - this.tempSession.tempRate) > EPSILON) {
						mediaEl.playbackRate = this.tempSession.tempRate;
					}
					this.refreshTimeDisplay(true);
				},
				{ signal },
			);

			mediaEl.addEventListener(
				"timeupdate",
				() => {
					if (!this.configStore.state.showTimeState || document.hidden) return;
					const now = performance.now();
					if (now - this.lastTimeUpdateMs >= 250) {
						this.lastTimeUpdateMs = now;
						this.refreshTimeDisplay(false);
					}
				},
				{ signal },
			);
		}

		#bindMenu(menuEl) {
			this.menuObserver?.disconnect();
			this.menuEl = menuEl;
			this.renderMenu();

			// B 站某些场景会重建倍速菜单子项，监听并自动恢复自定义列表
			this.menuObserver = new MutationObserver(() => {
				if (!this.menuEl?.isConnected) return;
				if (!this.menuEl.querySelector(`[${CUSTOM_MENU_MARKER}]`)) {
					this.renderMenu();
					this.syncMenuVisuals(this.getEffectiveRate());
				}
			});
			this.menuObserver.observe(menuEl, { childList: true });
		}

		#bindVideoWrap(videoWrapEl) {
			this.wrapObserver?.disconnect();
			this.videoWrapEl = videoWrapEl;

			// 仅监听直接子节点，避免高频弹幕变动造成性能损耗
			this.wrapObserver = new MutationObserver(() => {
				if (!this.videoWrapEl?.isConnected) return;
				const currentMedia = this.videoWrapEl.querySelector(SELECTORS.MEDIA);
				if (currentMedia && currentMedia !== this.mediaEl) {
					this.#bindMedia(currentMedia);
					this.applyRate(this.configStore.state.rate, { persist: false });
				}
				this.overlay.mount(this.videoWrapEl);
			});
			this.wrapObserver.observe(videoWrapEl, { childList: true });
		}

		#bindVideoArea(videoAreaEl) {
			this.areaAbort?.abort();
			this.areaAbort = new AbortController();
			this.videoAreaEl = videoAreaEl;
			const { signal } = this.areaAbort;

			// 事件委托处理双击字幕复制，支持动态开关与字幕节点重建
			videoAreaEl.addEventListener(
				"dblclick",
				async (e) => {
					if (!this.configStore.state.enableDblClickCopySubtitle) return;
					const subtitleGroup = e.target?.closest?.(SELECTORS.SUBTITLE_GROUP);
					if (!subtitleGroup) return;

					const textNodes = subtitleGroup.querySelectorAll(`${SELECTORS.SUBTITLE_TEXT}, span`);
					const lines = [];
					const seen = new Set();
					for (const node of textNodes) {
						if (node.children.length > 0) continue;
						const raw = node.textContent?.trim();
						if (!raw || seen.has(raw)) continue;
						seen.add(raw);
						lines.push(raw);
					}

					const fallbackText = lines.length > 0 ? lines.join("\n") : (subtitleGroup.textContent?.trim() || "");
					const cleaned = fallbackText.replace(/^♪+|♪+$/g, "").trim();
					if (!cleaned) return;

					// 阻止冒泡触发播放器双击全屏
					e.stopPropagation();
					e.preventDefault();

					const ok = await copyTextToClipboard(cleaned);
					this.overlay.showTip(ok ? "已复制字幕" : "复制字幕失败", 1200);
				},
				{ capture: true, signal },
			);
		}

		renderMenu() {
			if (!this.menuEl) return;
			const rates = this.configStore.state.rates.toSorted((a, b) => b - a);
			const items = rates.map((rate) => {
				const li = el(
					"li",
					{
						className: MENU_ITEM_CLASS,
						dataset: { value: String(rate) },
						[CUSTOM_MENU_MARKER]: "rate",
						onClick: (e) => {
							e.stopPropagation();
							this.cancelTempSpeed(false);
							const applied = this.applyRate(rate, { persist: true });
							this.overlay.showRate(applied);
						},
					},
					formatRateLabel(rate),
				);
				return li;
			});

			const settingsItem = el(
				"li",
				{
					className: MENU_ITEM_CLASS,
					dataset: { value: "0" },
					[CUSTOM_MENU_MARKER]: "settings",
					onClick: (e) => {
						e.stopPropagation();
						this.openSettings();
					},
				},
				"设置",
			);

			items.push(settingsItem);
			this.menuEl.replaceChildren(...items);
			this.syncMenuVisuals(this.getEffectiveRate());
		}

		getEffectiveRate() {
			if (this.tempSession) {
				return this.tempSession.tempRate;
			}
			if (this.mediaEl?.isConnected && Number.isFinite(this.mediaEl.playbackRate) && this.mediaEl.playbackRate > 0) {
				return clampRate(this.mediaEl.playbackRate);
			}
			return this.configStore.state.rate;
		}

		applyRate(rate, { persist = true, updateMenu = true } = {}) {
			const normalized = clampRate(rate);
			if (this.mediaEl?.isConnected) {
				this.mediaEl.playbackRate = normalized;
			}
			if (persist) {
				this.configStore.setRate(normalized);
			}
			if (updateMenu) {
				this.syncMenuVisuals(normalized);
			}
			this.refreshTimeDisplay(true);
			return normalized;
		}

		syncMenuVisuals(rate) {
			if (this.menuEl?.isConnected) {
				const items = this.menuEl.querySelectorAll(`.${MENU_ITEM_CLASS}`);
				for (const item of items) {
					const val = Number.parseFloat(item.getAttribute("data-value") || "");
					const isMatch = Number.isFinite(val) && val > 0 && Math.abs(val - rate) < EPSILON;
					item.classList.toggle(MENU_ACTIVE_CLASS, isMatch);
				}
			}

			const resultEl = document.querySelector(SELECTORS.RATE_RESULT);
			if (resultEl) {
				resultEl.textContent = Math.abs(rate - 1) < EPSILON ? "倍速" : formatRateLabel(rate);
			}
		}

		stepRate(faster) {
			this.cancelTempSpeed(false);
			const rates = this.configStore.state.rates.toSorted((a, b) => b - a);
			if (rates.length === 0) return this.configStore.state.rate;

			const current = this.getEffectiveRate();
			let nextRate;
			if (faster) {
				// rates 降序排列，findLast 取最接近且大于 current 的档位
				nextRate = rates.findLast((r) => r > current + EPSILON) ?? Math.max(current, rates[0]);
			} else {
				// find 取最接近且小于 current 的档位
				nextRate = rates.find((r) => r < current - EPSILON) ?? Math.min(current, rates.at(-1));
			}

			return this.applyRate(nextRate, { persist: true });
		}

		startArrowRightHold() {
			if (this.arrowHoldTimer !== null || this.tempSession?.source === "arrowRight") return;
			this.arrowHoldBaseRate = this.tempSession ? this.tempSession.originalRate : this.getEffectiveRate();
			this.arrowHoldTimer = window.setTimeout(() => {
				this.arrowHoldTimer = null;
				const baseRate = this.arrowHoldBaseRate ?? this.configStore.state.rate;
				const targetRate = this.configStore.computeArrowRightRate(baseRate);
				this.beginTempSpeed("arrowRight", "ArrowRight", targetRate, baseRate);
			}, this.configStore.state.arrowRightDelay);
		}

		endArrowRightHold() {
			const hadPendingTimer = this.arrowHoldTimer !== null;
			if (hadPendingTimer) {
				clearTimeout(this.arrowHoldTimer);
				this.arrowHoldTimer = null;
				this.arrowHoldBaseRate = null;
			}
			if (this.tempSession?.source === "arrowRight") {
				this.cancelTempSpeed(true);
				return true;
			}
			return false;
		}

		beginTempSpeed(source, triggerKey, tempRate, explicitOriginalRate) {
			const originalRate = explicitOriginalRate ?? this.tempSession?.originalRate ?? this.getEffectiveRate();
			const clamped = clampRate(tempRate);
			this.tempSession = { source, triggerKey, originalRate, tempRate: clamped };
			this.applyRate(clamped, { persist: false, updateMenu: false });
			this.overlay.showRate(clamped, "临时速度");
		}

		cancelTempSpeed(showTip = true) {
			if (this.arrowHoldTimer !== null) {
				clearTimeout(this.arrowHoldTimer);
				this.arrowHoldTimer = null;
				this.arrowHoldBaseRate = null;
			}
			if (!this.tempSession) return false;

			const restoreRate = this.tempSession.originalRate;
			this.tempSession = null;
			this.applyRate(restoreRate, { persist: false, updateMenu: true });

			// 防止 B 站原生 keyup 回调把倍速改回错误值，稍后二次确认
			window.setTimeout(() => {
				if (!this.tempSession && this.mediaEl?.isConnected) {
					if (Math.abs(this.mediaEl.playbackRate - restoreRate) > EPSILON) {
						this.applyRate(restoreRate, { persist: false, updateMenu: true });
					}
				}
			}, 60);

			if (showTip) {
				this.overlay.showRate(restoreRate);
			}
			return true;
		}

		syncTimeDisplayState() {
			const enabled = this.configStore.state.showTimeState;
			this.overlay.setTimeVisible(enabled);
			if (enabled) {
				this.refreshTimeDisplay(true);
			}
		}

		refreshTimeDisplay(force = false) {
			if (!this.configStore.state.showTimeState || !this.mediaEl?.isConnected) return;
			if (force) {
				this.lastTimeUpdateMs = performance.now();
			}
			this.overlay.updateTime(
				this.mediaEl.currentTime,
				this.mediaEl.duration,
				this.mediaEl.playbackRate || this.configStore.state.rate,
			);
		}

		maybeApplyDefaultWideScreen() {
			if (!this.configStore.state.defaultWideScreen) return;
			const currentUrl = window.location.pathname + window.location.search;
			if (this.appliedWideForUrl === currentUrl) return;

			const container = document.querySelector(SELECTORS.PLAYER_CONTAINER);
			const screenMode = container?.getAttribute("data-screen");
			const wideBtn = document.querySelector(SELECTORS.WIDE_BTN);

			if (!wideBtn) return;
			this.appliedWideForUrl = currentUrl;

			// 仅在普通模式下自动切换，防止把已经宽屏/全屏的播放器点回普通模式
			const isAlreadyWideOrFull =
				(screenMode && screenMode !== "normal") || wideBtn.classList.contains("bpx-state-entered");
			if (!isAlreadyWideOrFull) {
				(wideBtn.querySelector("span") || wideBtn).click();
			}
		}

		toggleSubtitle() {
			const ctrl = document.querySelector(SELECTORS.SUBTITLE_CTRL);
			if (!ctrl) {
				this.overlay.showTip("当前视频无字幕", 1000);
				return;
			}

			const closeBtn = document.querySelector(SELECTORS.SUBTITLE_CLOSE);
			if (closeBtn) {
				if (!closeBtn.classList.contains(MENU_ACTIVE_CLASS)) {
					closeBtn.click();
					this.overlay.showTip("字幕: 已关闭", 1000);
					return;
				}
				const langItems = [...document.querySelectorAll(SELECTORS.SUBTITLE_LANG_ITEMS)];
				if (langItems.length > 0) {
					let target = null;
					for (const lang of PREFERRED_SUBTITLE_LANGS) {
						target = langItems.find((btn) => btn.dataset.lan === lang);
						if (target) break;
					}
					target = target || langItems[0];
					target.click();
					const label = target.textContent?.trim();
					this.overlay.showTip(label ? `字幕: ${label}` : "字幕: 已开启", 1000);
					return;
				}
			}

			// 兜底：若字幕菜单尚未渲染，直接触发字幕图标点击切换
			const icon = ctrl.querySelector(".bpx-player-ctrl-btn-icon") || ctrl;
			icon.click();
		}

		toggleWebFullscreen() {
			const btn = document.querySelector(SELECTORS.WEB_FULL_BTN);
			(btn?.querySelector("span") || btn)?.click();
		}

		toggleWideScreen() {
			const btn = document.querySelector(SELECTORS.WIDE_BTN);
			(btn?.querySelector("span") || btn)?.click();
		}

		onSettingsSaved() {
			this.renderMenu();
			this.syncTimeDisplayState();
			const current = this.configStore.state.rate;
			this.applyRate(current, { persist: false, updateMenu: true });
			this.overlay.showTip("设置已保存", 1200);
		}
	}

	// =========================================================================
	// 快捷键与输入焦点判定
	// =========================================================================

	function isEditableTarget(event, settingsDialog) {
		if (event.isComposing || settingsDialog.isOpen()) {
			return true;
		}
		const path = typeof event.composedPath === "function" ? event.composedPath() : [event.target];
		for (const node of path) {
			if (!(node instanceof HTMLElement)) continue;
			const tag = node.tagName;
			if (tag === "TEXTAREA" || tag === "SELECT") {
				return true;
			}
			if (tag === "INPUT") {
				const type = (node.type || "text").toLowerCase();
				if (type !== "button" && type !== "submit" && type !== "reset") {
					return true;
				}
			}
			if (node.isContentEditable || node.getAttribute("role") === "textbox") {
				return true;
			}
		}
		return false;
	}

	// =========================================================================
	// 主流程初始化 & SPA 监听
	// =========================================================================

	const configStore = new ConfigStore();
	const overlay = new PlayerOverlay();
	let controller = null;

	const settingsDialog = new SettingsDialog(configStore, () => {
		controller?.onSettingsSaved();
	});

	controller = new PlayerController(configStore, overlay, () => settingsDialog.open());

	// 延迟挂载：使用轻量 MutationObserver + 退避检查，避免死循环 setInterval
	let attachScheduled = false;
	let bodyObserver = null;

	function scheduleAttach() {
		if (attachScheduled) return;
		attachScheduled = true;
		window.requestAnimationFrame(() => {
			attachScheduled = false;
			if (controller.tryAttach() && bodyObserver) {
				bodyObserver.disconnect();
				bodyObserver = null;
			}
		});
	}

	function startWatchingMount() {
		if (controller.tryAttach()) return;
		if (!bodyObserver && document.body) {
			bodyObserver = new MutationObserver(scheduleAttach);
			bodyObserver.observe(document.body, { childList: true, subtree: true });
		}
	}

	startWatchingMount();

	// 兜底监听 SPA 路由切换（合集切集 / 番剧选集 / 推荐视频跳转）
	let lastHref = window.location.href;
	function handleSpaNavigation() {
		if (window.location.href === lastHref) return;
		lastHref = window.location.href;
		controller.cancelTempSpeed(false);
		controller.appliedWideForUrl = null;
		if (!isSupportedPath()) {
			bodyObserver?.disconnect();
			bodyObserver = null;
			return;
		}
		startWatchingMount();
		window.setTimeout(() => controller.tryAttach(), 500);
		window.setTimeout(() => controller.tryAttach(), 1500);
	}

	for (const method of ["pushState", "replaceState"]) {
		const original = history[method];
		if (typeof original === "function") {
			history[method] = function (...args) {
				const ret = original.apply(this, args);
				handleSpaNavigation();
				return ret;
			};
		}
	}
	window.addEventListener("popstate", handleSpaNavigation);

	// 键盘快捷键（捕获阶段优先响应，同时精确规避可编辑输入框和 Shadow DOM 评论框）
	document.addEventListener(
		"keydown",
		(e) => {
			if (isEditableTarget(e, settingsDialog) || !controller.isReady()) {
				return;
			}

			const cfg = configStore.state;
			const noMod = !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey;
			const onlyCtrl = e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey;

			// Ctrl + ↑ / ↓ 切换自定义倍速档位
			if (onlyCtrl && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
				e.preventDefault();
				e.stopImmediatePropagation();
				const nextRate = controller.stepRate(e.code === "ArrowUp");
				overlay.showRate(nextRate);
				return;
			}

			// 长按右方向键临时加速（短按保留 B 站原生 +5s 快进）
			if (noMod && e.code === "ArrowRight") {
				if (!e.repeat) {
					controller.startArrowRightHold();
				}
				return;
			}

			// 数字键 0~9（按住临时倍速）与 Ctrl+0~9（永久切换倍速）
			if (/^[0-9]$/.test(e.key) && (noMod || onlyCtrl)) {
				const num = Number(e.key);
				let targetRate = null;

				if (cfg.switchCustomSpeed) {
					const sortedDesc = cfg.rates.toSorted((a, b) => b - a);
					if (num < 1 || num > sortedDesc.length) {
						return;
					}
					targetRate = sortedDesc[sortedDesc.length - num];
				} else {
					targetRate = num === 0 ? 0.5 : num;
				}

				e.preventDefault();
				e.stopImmediatePropagation();

				if (e.repeat) return;

				if (onlyCtrl) {
					controller.cancelTempSpeed(false);
					const applied = controller.applyRate(targetRate, { persist: true });
					overlay.showRate(applied);
				} else {
					controller.beginTempSpeed("digit", e.key, targetRate);
				}
				return;
			}

			// 其余单键快捷键不响应连发
			if (!noMod || e.repeat) return;

			if (e.code === "KeyZ" && cfg.enableSubtitleKey) {
				e.preventDefault();
				e.stopImmediatePropagation();
				controller.toggleSubtitle();
			} else if (e.code === "KeyG" && cfg.enableWebFullKey) {
				e.preventDefault();
				e.stopImmediatePropagation();
				controller.toggleWebFullscreen();
			} else if (e.code === "KeyH" && cfg.enableWideKey) {
				e.preventDefault();
				e.stopImmediatePropagation();
				controller.toggleWideScreen();
			} else if (e.code === "F2") {
				e.preventDefault();
				e.stopImmediatePropagation();
				const nextVisible = configStore.setShowTimeState(!cfg.showTimeState);
				controller.syncTimeDisplayState();
				overlay.showTip(nextVisible ? "倍速时间显示: 开" : "倍速时间显示: 关", 1000);
			}
		},
		true,
	);

	document.addEventListener(
		"keyup",
		(e) => {
			if (e.code === "ArrowRight") {
				// 不阻断 keyup 冒泡，确保 B 站播放器能同步清理自身长按状态与提示
				controller.endArrowRightHold();
				return;
			}

			if (/^[0-9]$/.test(e.key) && controller.tempSession?.source === "digit" && controller.tempSession.triggerKey === e.key) {
				controller.cancelTempSpeed(true);
				e.preventDefault();
				e.stopImmediatePropagation();
			}
		},
		true,
	);

	// 窗口失焦或切换标签页时，自动结束临时倍速，避免倍速卡死
	window.addEventListener("blur", () => {
		controller.cancelTempSpeed(false);
	});

	document.addEventListener("visibilitychange", () => {
		if (document.hidden) {
			controller.cancelTempSpeed(false);
		} else if (controller.isReady()) {
			configStore.reload();
			const saved = configStore.state.rate;
			if (!controller.tempSession && Math.abs(controller.getEffectiveRate() - saved) > EPSILON) {
				controller.applyRate(saved, { persist: false });
			}
			controller.syncTimeDisplayState();
		}
	});

	// 跨标签页配置实时同步（替代原版 focus 暴力点击 DOM）
	window.addEventListener("storage", (e) => {
		if (!e.key || !Object.values(STORAGE_KEYS).includes(e.key)) return;
		configStore.reload();
		if (!controller.isReady()) return;

		if (e.key === STORAGE_KEYS.RATE_ARRAY) {
			controller.renderMenu();
		}
		if (e.key === STORAGE_KEYS.RATE && !controller.tempSession) {
			controller.applyRate(configStore.state.rate, { persist: false });
		}
		if (e.key === STORAGE_KEYS.SHOW_TIME) {
			controller.syncTimeDisplayState();
		}
	});
})();
