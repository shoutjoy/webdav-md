/* Provider consoles and exact-model limits checked 2026-12-12. */
(function (root) {
    'use strict';
    const providers = {
        exaone: ['LG EXAONE', 'https://docs.exaone.ai/ko/docs/overview', 'https://docs.exaone.ai/ko/docs/models'],
        orcarouter: ['OrcaRouter', 'https://www.orcarouter.ai/console/token', 'https://www.orcarouter.ai/'],
        openrouter: ['OpenRouter', 'https://openrouter.ai/settings/keys', 'https://openrouter.ai/models'],
        groq: ['Groq', 'https://console.groq.com/keys', 'https://console.groq.com/docs/models'],
        together: ['Together AI', 'https://api.together.ai/settings/api-keys', 'https://docs.together.ai/docs/serverless/models'],
        mistral: ['Mistral AI', 'https://console.mistral.ai/api-keys', 'https://docs.mistral.ai/models'],
        xai: ['xAI', 'https://console.x.ai/', 'https://docs.x.ai/docs/models'],
        perplexity: ['Perplexity', 'https://console.perplexity.ai/', 'https://docs.perplexity.ai/'],
        cerebras: ['Cerebras', 'https://cloud.cerebras.ai/', 'https://inference-docs.cerebras.ai/models/overview'],
        fireworks: ['Fireworks AI', 'https://app.fireworks.ai/settings/users/api-keys', 'https://fireworks.ai/models'],
        openai: ['OpenAI', 'https://platform.openai.com/api-keys', 'https://platform.openai.com/docs/models'],
        aistudio: ['AI Studio (Gemini)', 'https://aistudio.google.com/apikey', 'https://ai.google.dev/gemini-api/docs/models'],
        deepseek: ['DeepSeek', 'https://platform.deepseek.com/api_keys', 'https://api-docs.deepseek.com/quick_start/pricing']
    };
    const positive = value => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : 0;
    function limits(context, metadata = {}) {
        const profile = context.profile || context.provider;
        // Do not apply a hosting provider's limits to a same-name model elsewhere.
        const groq = {
            'qwen/qwen3.8-27b':[131072,16384],
            'openai/gpt-oss-120b':[131072,65536],
            'openai/gpt-oss-20b':[131072,65536],
            'llama-3.3-70b-versatile':[131072,32768],
            'llama-3.1-8b-instant':[131072,131072]
        };
        const entry = profile === 'groq' && /^https:\/\/api\.groq\.com\/openai\/v1\/?$/.test(context.baseUrl || '') ? groq[context.model] : null;
        const official = entry ? {contextTokens:entry[0],outputTokens:entry[1],source:'Groq 공식 모델 사양 (2026-12-12)'} : {};
        const outputTokens = positive(metadata.max_completion_tokens) || positive(metadata.max_output_tokens)
            || positive(metadata.outputTokenLimit) || positive(metadata.top_provider?.max_completion_tokens)
            || positive(metadata.limits?.max_output_tokens) || official.outputTokens || 0;
        const contextTokens = positive(metadata.context_window) || positive(metadata.context_length)
            || positive(metadata.max_context_length) || positive(metadata.contextLength)
            || positive(metadata.inputTokenLimit) || positive(metadata.top_provider?.context_length)
            || positive(metadata.limits?.max_context_length) || official.contextTokens || 0;
        return {outputTokens, contextTokens, source: outputTokens && !positive(metadata.max_completion_tokens || metadata.max_output_tokens || metadata.outputTokenLimit || metadata.top_provider?.max_completion_tokens || metadata.limits?.max_output_tokens)
            ? official.source : outputTokens || contextTokens ? '모델 API 메타데이터' : '한도 미확인 · 권장값 (직접 조정 가능)'};
    }
    function refreshLinks() {
        const select = root.document?.getElementById('openai-compatible-provider');
        if (!select) return;
        let host = root.document.getElementById('cloud-provider-links');
        if (!host) {
            host = root.document.createElement('div'); host.id = 'cloud-provider-links';
            host.className = 'text-xs space-y-1 break-words'; host.setAttribute('aria-live', 'polite');
            select.parentElement.after(host);
        }
        host.replaceChildren();
        const info = providers[select.value];
        if (!info) {
            host.textContent = select.value === 'llamacpp' ? 'llama.cpp는 로컬 서버입니다. 서버 인증을 설정한 경우 해당 키를 입력하세요.' : '직접 설정한 서비스의 관리 콘솔에서 API Key와 모델 한도를 확인하세요.';
            return;
        }
        for (const [label, href] of [[info[0] + ' API Key 발급 ↗',info[1]],['모델·토큰 한도 안내 ↗',info[2]]]) {
            const link = root.document.createElement('a'); link.textContent = label; link.href = href;
            link.target = '_blank'; link.rel = 'noopener noreferrer';
            link.className = 'block text-sky-700 dark:text-sky-300 hover:underline'; host.append(link);
        }
    }
    function mount() {
        refreshLinks();
        root.document?.getElementById('openai-compatible-provider')?.addEventListener('change', refreshLinks);
    }
    root.CloudAIProviders = Object.freeze({providers, limits, refreshLinks});
    if (root.document) root.document.addEventListener('DOMContentLoaded', mount);
})(typeof window !== 'undefined' ? window : globalThis);
