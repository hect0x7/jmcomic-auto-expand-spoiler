// ==UserScript==
// @name         18Comic / JMComic 自动展开剧透评论
// @namespace    https://github.com/hect0x7/jmcomic-auto-expand-spoiler
// @version      1.1.0
// @description  自动隐藏「此篇評論有劇透 / 我還是想看」遮罩并直接显示评论内容，同时添加「剧透」标签标识，支持翻页与加载更多评论
// @author       hect0x7
// @license      MIT
// @homepageURL  https://github.com/hect0x7/jmcomic-auto-expand-spoiler
// @supportURL   https://github.com/hect0x7/jmcomic-auto-expand-spoiler/issues
// @downloadURL  https://raw.githubusercontent.com/hect0x7/jmcomic-auto-expand-spoiler/main/jmcomic-auto-expand-spoiler.user.js
// @updateURL    https://raw.githubusercontent.com/hect0x7/jmcomic-auto-expand-spoiler/main/jmcomic-auto-expand-spoiler.user.js
// @match        *://18comic.ink/*
// @match        *://*.18comic.ink/*
// @match        *://18comic.vip/*
// @match        *://*.18comic.vip/*
// @match        *://18comic.org/*
// @match        *://*.18comic.org/*
// @match        *://jmcomic-zzz.one/*
// @match        *://*.jmcomic-zzz.one/*
// @match        *://jmcomic-zzz.org/*
// @match        *://*.jmcomic-zzz.org/*
// @match        *://jmcomic.me/*
// @match        *://*.jmcomic.me/*
// @include      /^https?:\/\/([^/]+\.)?(18comic|jmcomic|jm-comic)[^/]*\//
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const STYLE_ID = 'jm-auto-expand-spoiler-style';

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .disclose:has(~ .timeline-content),
            .disclose:has(~ .timeline-info) {
                display: none !important;
            }
            .disclose ~ .timeline-content,
            .disclose ~ .timeline-info {
                display: block !important;
            }
            .jm-spoiler-tag {
                display: inline-flex;
                align-items: center;
                align-self: center;
                flex-shrink: 0;
                margin-left: 6px;
                padding: 1px 6px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: 600;
                line-height: 1.4;
                color: #ffffff;
                background: #c94a1f;
                vertical-align: middle;
                user-select: none;
                white-space: nowrap;
            }
            .jm-spoiler-tag--block {
                margin-left: 0;
                margin-top: 6px;
                margin-bottom: -4px;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function addSpoilerTag(parent, firstContent) {
        if (parent.querySelector(':scope > .jm-spoiler-tag, :scope > .timeline-header > .jm-spoiler-tag')) {
            return;
        }
        const tag = document.createElement('span');
        tag.className = 'jm-spoiler-tag';
        tag.textContent = '剧透';
        tag.title = '该评论原本被标记为剧透，已自动展开';

        const header = parent.querySelector(':scope > .timeline-header');
        if (header) {
            header.appendChild(tag);
        } else if (firstContent) {
            tag.classList.add('jm-spoiler-tag--block');
            parent.insertBefore(tag, firstContent);
        }
    }

    function expandDisclose(discloseEl) {
        if (!(discloseEl instanceof Element) || discloseEl.dataset.spoilerExpanded === '1') {
            return;
        }
        const parent = discloseEl.parentElement;
        if (!parent) return;

        const targets = Array.from(parent.children).filter(
            (el) => el !== discloseEl && (el.classList.contains('timeline-content') || el.classList.contains('timeline-info'))
        );
        if (targets.length === 0) return;

        discloseEl.dataset.spoilerExpanded = '1';
        discloseEl.style.setProperty('display', 'none', 'important');

        const firstContent = targets.find((el) => el.classList.contains('timeline-content')) || targets[0];
        addSpoilerTag(parent, firstContent);

        for (const el of targets) {
            if (el.style.display === 'none') {
                el.style.removeProperty('display');
            }
            if (window.getComputedStyle(el).display === 'none') {
                el.style.display = 'block';
            }
        }
    }

    function scanRoot(root) {
        if (!(root instanceof Element || root instanceof Document)) return;
        if (root instanceof Element && root.classList.contains('disclose')) {
            expandDisclose(root);
        }
        root.querySelectorAll('.disclose').forEach(expandDisclose);
    }

    function startObserver() {
        scanRoot(document);
        if (!document.body) return;

        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        scanRoot(node);
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
    }

    injectStyle();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver, { once: true });
    } else {
        startObserver();
    }
})();
