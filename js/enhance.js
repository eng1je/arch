/* ==========================================================
   تحسينات الواجهة
   الوضع الليلي · المفضلة · المشاركة · تثبيت التطبيق (PWA)
   ========================================================== */
(function () {
    'use strict';

    var THEME_KEY = 'eh-theme';
    var SAVED_KEY = 'eh-saved-v1';
    var INSTALL_KEY = 'eh-install-dismissed';

    function $(selector, root) {
        return (root || document).querySelector(selector);
    }

    function esc(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function toast(message, type, duration) {
        if (typeof showToast === 'function') {
            showToast(message, type || 'success', duration || 2000);
        }
    }

    /* ====================================================
       1) الوضع الليلي
       ==================================================== */
    function currentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function applyTheme(theme, persist) {
        var dark = theme === 'dark';

        if (dark) {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }

        Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
            btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
            btn.setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي');
            btn.setAttribute('title', dark ? 'الوضع النهاري' : 'الوضع الليلي');
            var icon = btn.querySelector('i');
            if (icon) icon.className = dark ? 'fas fa-sun' : 'fas fa-moon';
        });

        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', dark ? '#0a1322' : '#0b1830');

        if (persist) {
            try { localStorage.setItem(THEME_KEY, theme); } catch (e) { }
        }
    }

    /* ====================================================
       2) المفضلة
       ==================================================== */
    function getSaved() {
        try {
            var raw = localStorage.getItem(SAVED_KEY);
            var list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function setSaved(list) {
        try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch (e) { }
        refreshSavedUI();
    }

    function dataFromCard(card) {
        return {
            id: card.dataset.examId || '',
            name: card.dataset.examName || 'امتحان',
            year: card.dataset.examYear || '',
            semester: card.dataset.examSemester || '',
            url: card.dataset.examUrl || '',
            subject: card.dataset.examSubject || '',
            savedAt: Date.now()
        };
    }

    function toggleSaved(card) {
        if (!card) return;
        var data = dataFromCard(card);
        if (!data.id) return;

        var list = getSaved();
        var index = -1;
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === data.id) { index = i; break; }
        }

        if (index >= 0) {
            list.splice(index, 1);
            toast('أُزيل من المفضلة', 'info', 1800);
        } else {
            list.unshift(data);
            toast('أُضيف إلى المفضلة', 'success', 1800);
        }
        setSaved(list);
    }

    function refreshSavedUI() {
        var list = getSaved();

        Array.prototype.forEach.call(document.querySelectorAll('[data-save-exam]'), function (btn) {
            var card = btn.closest('.exam-item');
            if (!card) return;
            var saved = list.some(function (item) { return item.id === card.dataset.examId; });
            btn.classList.toggle('is-saved', saved);
            btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
            var icon = btn.querySelector('i');
            if (icon) icon.className = saved ? 'fas fa-star' : 'far fa-star';
        });

        var chip = document.getElementById('savedOpen');
        var counter = document.getElementById('savedCount');
        if (counter) counter.textContent = String(list.length);
        if (chip) chip.hidden = list.length === 0;

        renderSavedList();
    }

    function renderSavedList() {
        var listEl = document.getElementById('savedList');
        var emptyEl = document.getElementById('savedEmpty');
        if (!listEl) return;

        var list = getSaved();

        if (!list.length) {
            listEl.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'flex';
            return;
        }

        if (emptyEl) emptyEl.style.display = 'none';

        listEl.innerHTML = list.map(function (item, index) {
            var meta = [item.subject, item.year, item.semester]
                .filter(Boolean)
                .map(esc)
                .join(' · ');

            return '<article class="saved-item" data-saved-index="' + index + '">' +
                '<div class="saved-info">' +
                    '<h4 class="saved-name">' + esc(item.name) + '</h4>' +
                    '<p class="saved-meta">' + meta + '</p>' +
                '</div>' +
                '<div class="saved-actions">' +
                    '<button type="button" class="btn btn-info btn-sm" data-saved-preview>' +
                        '<i class="fas fa-eye"></i> معاينة' +
                    '</button>' +
                    '<a class="btn btn-primary btn-sm" href="' + esc(item.url) + '" target="_blank" rel="noopener" download>' +
                        '<i class="fas fa-download"></i> تحميل' +
                    '</a>' +
                    '<button type="button" class="saved-remove" data-saved-remove aria-label="إزالة من المفضلة" title="إزالة">' +
                        '<i class="fas fa-trash"></i>' +
                    '</button>' +
                '</div>' +
            '</article>';
        }).join('');
    }

    function openSaved() {
        refreshSavedUI();
        var modal = document.getElementById('savedModal');
        if (!modal) return;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    function closeSaved() {
        var modal = document.getElementById('savedModal');
        if (modal) modal.style.display = 'none';
        document.body.style.overflow = '';
    }

    function shareExam(card) {
        if (!card) return;

        var name = card.dataset.examName || 'امتحان';
        var subject = card.dataset.examSubject || '';
        var url = card.dataset.examUrl || location.href;
        var text = name + (subject ? ' — ' + subject : '');

        if (navigator.share) {
            navigator.share({ title: name, text: text, url: url }).catch(function () { });
            return;
        }

        function done() { toast('تم نسخ رابط الامتحان', 'success', 2200); }
        function fallback() {
            var area = document.createElement('textarea');
            area.value = url;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            try { document.execCommand('copy'); done(); } catch (e) { }
            document.body.removeChild(area);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text + '\n' + url).then(done).catch(fallback);
        } else {
            fallback();
        }
    }

    /* ====================================================
       3) تثبيت التطبيق (PWA)
       ==================================================== */
    var deferredPrompt = null;

    function buildInstallBanner() {
        if (document.getElementById('installBanner')) return;

        var banner = document.createElement('div');
        banner.id = 'installBanner';
        banner.className = 'install-banner';
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-label', 'تثبيت التطبيق');
        banner.innerHTML =
            '<span class="install-icon"><i class="fas fa-mobile-screen-button" aria-hidden="true"></i></span>' +
            '<span class="install-text">' +
                '<strong>ثبّت التطبيق</strong>' +
                '<small>وصول أسرع من شاشة هاتفك</small>' +
            '</span>' +
            '<button type="button" class="install-go">تثبيت</button>' +
            '<button type="button" class="install-x" aria-label="إغلاق"><i class="fas fa-xmark"></i></button>';

        document.body.appendChild(banner);

        banner.querySelector('.install-go').addEventListener('click', function () {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then(function () {
                deferredPrompt = null;
                banner.remove();
            });
        });

        banner.querySelector('.install-x').addEventListener('click', function () {
            banner.remove();
            try { sessionStorage.setItem(INSTALL_KEY, '1'); } catch (e) { }
        });
    }

    window.addEventListener('beforeinstallprompt', function (event) {
        event.preventDefault();
        deferredPrompt = event;

        var dismissed = false;
        try { dismissed = sessionStorage.getItem(INSTALL_KEY) === '1'; } catch (e) { }
        if (!dismissed) buildInstallBanner();
    });

    window.addEventListener('appinstalled', function () {
        var banner = document.getElementById('installBanner');
        if (banner) banner.remove();
        toast('تم تثبيت التطبيق بنجاح', 'success', 2500);
    });

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        if (location.protocol === 'file:') return;

        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function () { });
        });
    }

    /* ====================================================
       4) ربط الأحداث
       ==================================================== */
    document.addEventListener('click', function (event) {
        var target = event.target;

        var themeBtn = target.closest('[data-theme-toggle]');
        if (themeBtn) {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            applyTheme(next, true);
            toast(next === 'dark' ? 'تم تفعيل الوضع الليلي' : 'تم تفعيل الوضع النهاري', 'info', 1600);
            return;
        }

        var saveBtn = target.closest('[data-save-exam]');
        if (saveBtn) {
            toggleSaved(saveBtn.closest('.exam-item'));
            return;
        }

        var shareBtn = target.closest('[data-share-exam]');
        if (shareBtn) {
            shareExam(shareBtn.closest('.exam-item'));
            return;
        }

        if (target.closest('[data-saved-open]')) {
            event.preventDefault();
            openSaved();
            return;
        }

        if (target.closest('#savedModalClose') || target.id === 'savedModal') {
            closeSaved();
            return;
        }

        var removeBtn = target.closest('[data-saved-remove]');
        if (removeBtn) {
            var row = removeBtn.closest('[data-saved-index]');
            var list = getSaved();
            var index = parseInt(row ? row.getAttribute('data-saved-index') : '-1', 10);
            if (index >= 0) {
                list.splice(index, 1);
                setSaved(list);
                toast('أُزيل من المفضلة', 'info', 1800);
            }
            return;
        }

        var previewBtn = target.closest('[data-saved-preview]');
        if (previewBtn && typeof window.previewPDF === 'function') {
            var prow = previewBtn.closest('[data-saved-index]');
            var saved = getSaved();
            var pindex = parseInt(prow ? prow.getAttribute('data-saved-index') : '-1', 10);
            var item = saved[pindex];
            if (item) window.previewPDF(item.url, item.name);
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            var modal = document.getElementById('savedModal');
            if (modal && modal.style.display === 'flex') closeSaved();
        }
    });

    /* تحديث النجمة تلقائياً عند إعادة رسم الامتحانات */
    function watchExamList() {
        var examsList = document.getElementById('examsList');
        if (!examsList || !('MutationObserver' in window)) return;

        new MutationObserver(function () {
            refreshSavedUI();
        }).observe(examsList, { childList: true });
    }

    function init() {
        applyTheme(currentTheme(), false);
        refreshSavedUI();
        watchExamList();
        registerServiceWorker();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
