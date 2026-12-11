(function (root) {
    'use strict';
    let jobs = 0;
    let launcher;
    let readiness;
    let runtime = {};
    let label;
    let detail;
    let progress;
    function ensureLauncherStyles() {
        if (document.getElementById('jena-background-critical-style')) return;
        const style = document.createElement('style');
        style.id = 'jena-background-critical-style';
        style.textContent = `
          #jena-background-launcher{box-sizing:border-box;position:fixed;inset:auto 20px max(82px,calc(env(safe-area-inset-bottom) + 70px)) auto;margin:0;z-index:2147483646;width:auto;max-width:calc(100vw - 32px)!important;padding:13px 20px;border:1px solid #54dfcf;border-radius:24px;background:#153f46;color:#fff;font:600 14px/1.4 system-ui,sans-serif;text-align:center;cursor:pointer;overflow:visible;box-shadow:0 3px 14px #0004}
          #jena-background-launcher[hidden]{display:none}
          #jena-background-launcher.is-working{animation:jena-background-glow 1.6s ease-in-out infinite}
          #jena-background-launcher .jena-background-label{display:block}
          #jena-background-launcher .jena-background-detail{display:block;margin-top:4px;font-size:12px;font-weight:400;line-height:1.5;overflow-wrap:anywhere;max-width:360px}
          #jena-background-launcher .jena-background-progress{display:block;width:100%;height:8px;margin-top:7px;border:0;border-radius:5px;accent-color:#54dfcf}
          #jena-background-launcher :is(.jena-background-detail,.jena-background-progress)[hidden]{display:none}
          #jena-background-launcher::backdrop{background:transparent;pointer-events:none}
          @keyframes jena-background-glow{0%,100%{box-shadow:0 0 12px 3px #39dfba99,0 0 28px 5px #1ab9c050}50%{box-shadow:0 0 22px 7px #54ffd8cc,0 0 55px 14px #23d9c080}}
          @media(prefers-reduced-motion:reduce){#jena-background-launcher.is-working{animation:none;box-shadow:0 0 24px 7px #39dfbaaa}}
        `;
        document.head.appendChild(style);
    }
    function sync() {
        ensureLauncherStyles();
        if (!launcher) {
            launcher = document.createElement('button');
            launcher.id = 'jena-background-launcher';
            launcher.className = 'jena-background-launcher no-print';
            launcher.type = 'button';
            launcher.setAttribute('popover', 'manual');
            label = document.createElement('span');
            label.className = 'jena-background-label';
            detail = document.createElement('span');
            detail.className = 'jena-background-detail';
            progress = document.createElement('progress');
            progress.className = 'jena-background-progress';
            progress.max = 100;
            progress.setAttribute('aria-label', '모델 로딩 진행률');
            launcher.append(label, detail, progress);
            launcher.addEventListener('click', async function () {
                try {
                    await ready();
                    if (root.AIChat.isOpen()) root.AIChat.close();
                    else { root.AIChat.setHeaderUtilitiesVisible(true); root.AIChat.openFromMenu(); }
                    sync();
                }
                catch (error) { root.showToast?.(error.message); }
            });
            document.body.appendChild(launcher);
        }
        const busy = jobs > 0 || runtime.running || runtime.loading;
        if (!busy && typeof launcher.hidePopover === 'function' && launcher.matches(':popover-open')) {
            try { launcher.hidePopover(); } catch (_) {}
        }
        launcher.hidden = !busy;
        if (root.AIChat && typeof root.AIChat.syncLauncherVisibility === 'function') root.AIChat.syncLauncherVisibility();
        const lazyLauncher = document.getElementById('ai-chat-lazy-launcher');
        if (lazyLauncher) {
            let configured = false;
            try { configured = root.localStorage.getItem('ss_ai_chat_enabled') === '1'; } catch (_) {}
            lazyLauncher.style.setProperty('display', !busy && configured ? 'inline-flex' : 'none', 'important');
        }
        if (!launcher.isConnected) document.body.appendChild(launcher);
        if (!launcher.hidden && typeof launcher.showPopover === 'function' && !launcher.matches(':popover-open')) {
            try { launcher.showPopover(); } catch (_) { /* Fixed positioning remains the fallback. */ }
        }
        launcher.classList.toggle('is-working', !!busy);
        label.textContent = runtime.loading ? 'Lemonade 모델 로딩 중' : busy ? 'AI JENA 작성중입니다.' : 'AI JENA';
        const percent = Number.isFinite(runtime.progress) ? Math.max(0, Math.min(100, runtime.progress)) : null;
        detail.textContent = runtime.loading
            ? [runtime.model, runtime.stage, percent !== null ? Math.round(percent) + '%' + (runtime.progressEstimated ? ' (예상)' : '') : '진행률 확인 중'].filter(Boolean).join(' · ')
            : runtime.running ? (runtime.tps > 0 ? (runtime.tpsEstimated ? '≈ ' : '') + runtime.tps.toFixed(1) + ' tok/s' : '첫 토큰 대기') : '';
        detail.hidden = !detail.textContent;
        progress.hidden = !runtime.loading;
        if (runtime.loading && percent !== null) progress.value = percent;
        else progress.removeAttribute('value');
        progress.setAttribute('aria-valuetext', runtime.loading ? detail.textContent : '모델 로딩 없음');
        launcher.setAttribute('aria-busy', String(!!busy));
        launcher.setAttribute('aria-expanded', String(!!root.AIChat?.isOpen()));
        launcher.title = 'AI Jena 열기 / 닫기';
    }
    function report(value) { runtime = Object.assign({}, value || {}); sync(); }
    function begin() {
        if (jobs > 0) throw new Error('진행 중인 Jena 작업이 끝난 뒤 다시 실행하세요.');
        jobs += 1;
        sync();
        let finished = false;
        return function () { if (!finished) { finished = true; jobs = Math.max(0, jobs - 1); sync(); } };
    }
    async function ready() {
        if (!readiness) readiness = (async function () {
            await root.ensureAiChatLoaded();
            await root.AIChat.init();
        })().catch(function (error) { readiness = null; throw error; });
        return readiness;
    }
    async function connection() {
        await ready();
        const catalog = await root.AIChat.getTaskModels();
        const textModel = model => model && !/(?:image|tts|embedding|whisper|dall-e|flux|diffusion|sdxl|nano[-_ ]?banana)/i.test(model)
            && !root.AIChatBridge?.isLemonadeImageGenerationModel?.(model);
        const model = textModel(catalog.model) ? catalog.model : catalog.models.find(textModel);
        if (!model) throw new Error('Jena에서 텍스트 응답이 가능한 모델을 선택하세요.');
        return { provider: catalog.provider, model, openAICompatibleProvider: catalog.openAICompatibleProvider };
    }
    async function write(prompt) {
        if (!String(prompt || '').trim()) throw new Error('작성 요청을 입력하세요.');
        const source = root.getCurrentTocMarkdown();
        const owner = typeof getTocDocumentKey === 'function' ? getTocDocumentKey() : null;
        const finish = begin();
        try {
            await ready();
            await root.AIChat.writeInBackground(prompt, function () {
                return root.getCurrentTocMarkdown() === source && (owner === null || owner === getTocDocumentKey());
            });
        } finally { finish(); }
    }
    function openComposer() {
        const existing = document.getElementById('jena-request-dialog');
        if (existing) { existing.querySelector('textarea').focus(); return; }
        const dialog = document.createElement('dialog');
        dialog.id = 'jena-request-dialog';
        dialog.className = 'jena-request-dialog';
        dialog.setAttribute('aria-labelledby', 'jena-request-title');
        // Keep the request form usable even when an old/offline CSS cache lacks
        // the optional launcher stylesheet. Scope every rule to this dialog.
        const style = document.createElement('style');
        style.textContent = `
          #jena-request-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(480px,calc(100vw - 32px));max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);overflow:auto;padding:20px;border:1px solid #4f9993;border-radius:14px;background:#f8fafc;color:#142d36;box-shadow:0 18px 60px #0005;font:16px/1.5 system-ui,sans-serif;text-align:left;color-scheme:light}
          #jena-request-dialog::backdrop{background:#0f172a66}
          #jena-request-dialog form{display:flex;position:static;flex-direction:column;gap:14px;min-width:0;margin:0;padding:0}
          #jena-request-dialog label{display:block;position:static;margin:0;padding:0;font:600 17px/1.5 system-ui,sans-serif;color:inherit}
          #jena-request-dialog textarea{box-sizing:border-box;display:block;position:static;inset:auto;width:100%;min-width:0;min-height:136px;max-height:45dvh;margin:0;padding:12px;border:1px solid #76929d;border-radius:8px;background:#fff;color:#142d36;font:400 16px/1.6 system-ui,sans-serif;text-align:left;resize:vertical;white-space:pre-wrap}
          #jena-request-dialog textarea::placeholder{color:#627b86;opacity:1}
          #jena-request-dialog .jena-request-actions{display:flex;position:static;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin:0;padding:0}
          #jena-request-dialog button{box-sizing:border-box;position:static;min-height:42px;min-width:72px;margin:0;padding:8px 18px;border:1px solid #698792;border-radius:8px;background:#fff;color:#142d36;font:600 15px/1.5 system-ui,sans-serif;cursor:pointer}
          #jena-request-dialog button[type=submit]{background:#116b72;border-color:#116b72;color:#fff}
          #jena-request-dialog :is(textarea,button):focus-visible{outline:3px solid #099ca6;outline-offset:2px}
          @media(max-height:420px){#jena-request-dialog{padding:12px}#jena-request-dialog form{gap:8px}#jena-request-dialog textarea{min-height:80px}}
        `;
        dialog.appendChild(style);
        const form = document.createElement('form');
        const label = document.createElement('label');
        label.id = 'jena-request-title';
        label.htmlFor = 'jena-request-input';
        label.textContent = '@jena 작성 요청';
        const input = document.createElement('textarea');
        input.id = 'jena-request-input';
        input.required = true;
        input.rows = 4;
        input.placeholder = '문서에 작성할 내용을 입력하세요';
        const actions = document.createElement('div');
        actions.className = 'jena-request-actions';
        const submit = document.createElement('button');
        submit.type = 'submit'; submit.textContent = '작성';
        submit.title = '작성 (Ctrl+Enter)';
        submit.setAttribute('aria-keyshortcuts', 'Control+Enter');
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.textContent = '닫기'; cancel.onclick = () => dialog.close();
        actions.append(submit, cancel);
        form.append(label, input, actions); dialog.appendChild(form);
        input.addEventListener('keydown', function (event) {
            if (event.key !== 'Enter' || !event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat) form.requestSubmit(submit);
        });
        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            if (!input.value.trim()) return;
            const prompt = input.value;
            dialog.close();
            try { await write(prompt); }
            catch (error) { root.showToast?.(error.message); }
        });
        dialog.addEventListener('close', () => dialog.remove(), { once: true });
        document.body.appendChild(dialog); dialog.showModal(); input.focus();
    }
    root.JenaBackground = Object.freeze({ ready, connection, begin, write, openComposer, report, isBusy: function () { return !!(jobs > 0 || runtime.running || runtime.loading); } });
})(window);
