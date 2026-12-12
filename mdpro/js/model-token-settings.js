/* Per-endpoint/model output budgets; credentials are never stored here. */
(function (root) {
    'use strict';
    const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Math.floor(Number(value)) : 0;
    const key = c => 'ss_ai_model_tokens_v1:' + JSON.stringify([c.provider, c.profile || '', c.baseUrl || '', c.model || c.modelId || '']);
    function read(c) { try { return JSON.parse(root.localStorage.getItem(key(c)) || '{}'); } catch (_) { return {}; } }
    function save(c, values) { root.localStorage.setItem(key(c), JSON.stringify(values)); }
    function context(provider, model) {
        const profile = provider === 'openai-compatible' ? root.localStorage.getItem('ss_openai_compatible_provider') || 'orcarouter' : '';
        return { provider, profile, model, baseUrl: profile ? root.localStorage.getItem('ss_openai_compatible_base_url_' + profile) || root.localStorage.getItem('ss_openai_compatible_base_url') || '' : '' };
    }
    function describe(c, metadata) {
        const saved = read(c), m = Object.assign({}, saved.metadata, root.getAIModelTokenMetadata?.(c), metadata);
        const inferred = root.CloudAIProviders?.limits(c, m) || {};
        const output = positive(inferred.outputTokens || m.max_completion_tokens || m.max_output_tokens || m.outputTokenLimit || m.top_provider?.max_completion_tokens);
        const knownContext = positive(inferred.contextTokens || m.context_window || m.context_length || m.max_context_length || m.contextLength);
        const automatic = saved.automatic !== false && !(!('automatic' in saved) && positive(saved.maxTokens));
        const fallback = c.provider === 'deepseek' ? positive(root.localStorage.getItem('ss_deepseek_max_tokens')) || 8192 : c.profile === 'exaone' ? positive(root.localStorage.getItem('ss_openai_compatible_max_output_tokens_exaone')) || 524288 : 8192;
        const maximum = output || fallback;
        const contextTokens = Math.min((!automatic && positive(saved.contextTokens)) || knownContext || 0, knownContext || Infinity);
        const maxTokens = Math.min((!automatic && positive(saved.maxTokens)) || maximum, output || Infinity, contextTokens ? Math.max(1,contextTokens - 256) : Infinity);
        const mode = name => Math.min(maxTokens, (!automatic && positive(saved[name])) || maxTokens);
        return { automatic, fastMaxTokens:mode('fastMaxTokens'), quickMaxTokens:mode('quickMaxTokens'),
            reasoningMaxTokens:mode('reasoningMaxTokens'), fastTimeoutMs:positive(saved.fastTimeoutMs), maxTokens, contextTokens,
            accountOutputTokens:positive(saved.accountOutputTokens), knownMaximum:output,
            source:(automatic ? '자동 · ' : '사용자 설정 · ') + (inferred.source || (output ? '모델 API 한도' : '한도 미확인 · 권장값 (직접 조정 가능)')) };
    }
    function rememberModels(connection, models) {
        for (const model of models) {
            const c = {provider:'openai-compatible',profile:connection.provider,baseUrl:connection.baseUrl,model:model.id};
            const saved = read(c);
            // Cache only token metadata, never API keys, credentials or account details.
            const metadata = {};
            for (const field of ['max_completion_tokens','max_output_tokens','outputTokenLimit','context_window','context_length','max_context_length','contextLength','inputTokenLimit']) {
                if (positive(model[field])) metadata[field] = positive(model[field]);
            }
            if (model.top_provider) metadata.top_provider = {max_completion_tokens:positive(model.top_provider.max_completion_tokens), context_length:positive(model.top_provider.context_length)};
            save(c, Object.assign({}, saved, {metadata, automatic:saved.automatic ?? !positive(saved.maxTokens)}));
        }
    }
    function budget(c, body, metadata, estimate) {
        const spec = describe(c, metadata);
        let limit = Math.min(positive(body.max_tokens) || spec.maxTokens, spec.maxTokens);
        if (spec.accountOutputTokens) limit = Math.min(limit, spec.accountOutputTokens);
        if (spec.contextTokens) {
            const input = estimate(JSON.stringify(body.messages)) + 128;
            if (input >= spec.contextTokens) throw new Error('입력과 이어쓰기 문맥이 모델 컨텍스트 한도를 초과했습니다. 문서를 나누거나 컨텍스트 설정을 확인하세요.');
            limit = Math.min(limit, spec.contextTokens - input);
        }
        body.max_tokens = Math.max(1, Math.floor(limit));
        return body;
    }
    function wait(ms, signal) {
        return new Promise((resolve, reject) => {
            let timer;
            const abort = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); reject(signal.reason || new DOMException('중지되었습니다.', 'AbortError')); };
            if (signal?.aborted) return abort();
            timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, ms);
            signal?.addEventListener('abort', abort, { once: true });
        });
    }
    async function fetchChat(c, url, options, onRetry) {
        let body = JSON.parse(options.body);
        const tokenBody = options.tokenBody;
        options = Object.assign({}, options); delete options.tokenBody;
        for (let attempt = 0; ; attempt++) {
            options.signal?.throwIfAborted();
            const response = await root.fetch(url, Object.assign({}, options, { body: JSON.stringify(body) }));
            if (response.ok || attempt >= 2 || ![400, 413, 429].includes(response.status)) return response;
            const detail = await response.clone().text();
            // Learn only explicit output limits. Combined TPM/ITPM cannot safely be treated as output capacity.
            const limit = /output tokens per minute \(OTPM\).*?Limit[: ]+([\d,]+)/i.exec(detail);
            const tooLarge = /request too large|expected output tokens exceed/i.test(detail);
            let delayMs = 0, adjusted = false;
            if (limit) {
                const capacity = positive(limit[1].replace(/,/g, ''));
                if (capacity) { save(c, Object.assign({}, read(c), { accountOutputTokens: capacity }));
                    if (tooLarge && capacity < body.max_tokens) { body.max_tokens = capacity; adjusted = true; } }
            }
            if (!adjusted && response.status === 429 && /tokens per minute|rate limit/i.test(detail)) {
                const seconds = /try again in ([\d.]+)(ms|s)/i.exec(detail);
                const header = response.headers.get('retry-after');
                delayMs = header != null ? Number(header) * 1000 : seconds ? Number(seconds[1]) * (seconds[2] === 'ms' ? 1 : 1000) + 100 : 0;
                if (!(delayMs > 0 && delayMs <= 60000)) return response;
            } else if (!adjusted) return response;
            if (tokenBody) tokenBody.max_tokens = body.max_tokens;
            await response.body?.cancel();
            onRetry?.({ type: 'transport.retry', provider: 'openai-compatible', attempt: attempt + 1, maxRetries: 2, delayMs, max_output_tokens: body.max_tokens });
            await wait(delayMs, options.signal);
        }
    }
    function uiContext() {
        return { provider: 'openai-compatible', profile: document.getElementById('openai-compatible-provider')?.value || 'orcarouter',
            baseUrl: document.getElementById('openai-compatible-base-url')?.value.trim().replace(/\/+$/, '') || '',
            model: document.getElementById('openai-compatible-model-id')?.value.trim() || '' };
    }
    function refreshUI(metadata) {
        const c = uiContext();
        if (metadata) rememberModels({provider:c.profile,baseUrl:c.baseUrl}, [Object.assign({}, metadata, {id:c.model})]);
        const spec = describe(c, metadata);
        root.CloudAIProviders?.refreshLinks();
        const host = document.getElementById('openai-compatible-token-settings');
        if (!host) return;
        host.dataset.tokenContext = key(c);
        host.querySelector('[data-token="maxTokens"]').value = spec.maxTokens;
        host.querySelector('[data-auto-max]').checked = spec.automatic;
        host.querySelector('[data-token="contextTokens"]').value = spec.contextTokens || '';
        host.querySelector('[data-token="accountOutputTokens"]').value = spec.accountOutputTokens || '';
        for (const name of ['fastMaxTokens','quickMaxTokens','reasoningMaxTokens']) host.querySelector('[data-token="' + name + '"]').value = spec[name];
        host.querySelector('[role="status"]').textContent = spec.source + ' · MAX는 출력 상한이며 계정 분당 한도는 별도로 적용됩니다.';
    }
    function saveUI() {
        const host = document.getElementById('openai-compatible-token-settings');
        if (!host) return;
        const c = uiContext();
        if (host.dataset.tokenContext !== key(c)) refreshUI();
        const previous = read(c);
        const values = {};
        host.querySelectorAll('[data-token]').forEach(input => {
            if (input.value && (!Number.isSafeInteger(Number(input.value)) || Number(input.value) < 1)) throw new Error('토큰은 1 이상의 정수로 입력하세요.');
            values[input.dataset.token] = positive(input.value);
        });
        values.automatic = host.querySelector('[data-auto-max]').checked;
        if (values.automatic) values.maxTokens = 0;
        save(uiContext(), Object.assign({}, read(uiContext()), values));
    }
    function mount() {
        const input = document.getElementById('openai-compatible-model-id');
        if (!input || document.getElementById('openai-compatible-token-settings')) return;
        const host = document.createElement('div'); host.id = 'openai-compatible-token-settings'; host.className = 'space-y-2 text-xs';
        for (const [name, label, required] of [['maxTokens','최대 출력 토큰 (MAX)',true],['contextTokens','컨텍스트 토큰 (입력 + 출력)',false],['fastMaxTokens','FAST 응답 토큰',true],['quickMaxTokens','즉시 응답 토큰',true],['reasoningMaxTokens','추론 응답 토큰',true],['accountOutputTokens','계정 출력 토큰/분 (미입력: 자동 학습)',false]]) {
            const row = document.createElement('label'); row.className = 'block'; row.textContent = label;
            const field = document.createElement('input'); field.type = 'number'; field.min = '1'; field.step = '1'; field.required = required;
            field.dataset.token = name; field.className = 'block w-full rounded border p-2 text-slate-900 bg-white'; row.append(field); host.append(row);
        }
        const autoLabel = document.createElement('label'); autoLabel.className = 'block';
        const auto = document.createElement('input'); auto.type = 'checkbox'; auto.dataset.autoMax = '';
        autoLabel.append(auto, ' 모델별 토큰 자동 설정');
        auto.addEventListener('change', () => {
            if (auto.checked) { const c = uiContext(); save(c, Object.assign({}, read(c), {automatic:true})); refreshUI(); }
        }); host.prepend(autoLabel);
        host.querySelectorAll('[data-token]').forEach(input => {
            if (input.dataset.token !== 'accountOutputTokens') input.addEventListener('input', () => { auto.checked = false; });
        });
        const help = document.createElement('p');
        help.textContent = '자동: 모델 API 한도 → 확인된 공식 사양 → 미확인 권장값 순서로 적용합니다. 컨텍스트는 입력과 출력의 합계이며, MAX는 추론을 포함한 출력 상한입니다. FAST·즉시·추론은 MAX 이내로 적용됩니다. 계정 분당 한도는 모델 한도와 별개입니다. 값을 바꾸고 API 설정 저장을 누르면 이 주소·모델에만 저장됩니다.';
        host.append(help);
        const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '모델별 자동 토큰 설정 적용';
        reset.className = 'rounded border px-3 py-2 text-xs';
        reset.addEventListener('click', () => {
            const c = uiContext(); save(c, Object.assign({}, read(c), {automatic:true})); refreshUI();
            root.AIChat?.syncSettings();
        }); host.append(reset);
        const status = document.createElement('p'); status.setAttribute('role','status'); host.append(status);
        input.parentElement.after(host);
        for (const id of ['openai-compatible-provider','openai-compatible-base-url','openai-compatible-model-id']) document.getElementById(id)?.addEventListener('change', () => refreshUI());
        refreshUI();
    }
    root.AIModelTokens = { context, read, save, describe, budget, fetchChat, refreshUI, saveUI, mount, rememberModels };
    if (root.document) root.document.addEventListener('DOMContentLoaded', mount);
})(typeof window !== 'undefined' ? window : globalThis);
