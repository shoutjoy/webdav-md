(function (root) {
    'use strict';
    const defaults = {base_url:'https://api.groq.com/openai/v1', model_id:'qwen/qwen3.8-27b', api_key:''};
    const fields = {'base-url':'base_url', 'model-id':'model_id', 'api-key':'api_key'};
    root.loadGroqSettingsUI = function () {
        Object.entries(fields).forEach(([id, field]) => {
            const input = document.getElementById('groq-' + id);
            if (input) input.value = localStorage.getItem('ss_openai_compatible_' + field + '_groq')
                ?? (localStorage.getItem('ss_openai_compatible_provider') === 'groq' ? localStorage.getItem('ss_openai_compatible_' + field) : null)
                ?? defaults[field];
        });
    };
    root.saveGroqSettings = async function (testConnection) {
        const status = document.getElementById('groq-settings-status');
        try {
            // Reuse the ENV save path, profile storage and Jena synchronization.
            const base = normalizeOpenAICompatibleBaseUrl(document.getElementById('groq-base-url').value, 'groq');
            document.getElementById('openai-compatible-provider').value = 'groq';
            applyOpenAICompatibleProviderPreset();
            document.getElementById('openai-compatible-base-url').value = base;
            document.getElementById('openai-compatible-api-key').value = document.getElementById('groq-api-key').value.trim();
            document.getElementById('openai-compatible-model-id').value = document.getElementById('groq-model-id').value.trim() || defaults.model_id;
            const freeOnly = document.getElementById('openai-compatible-free-models-only');
            if (freeOnly) freeOnly.checked = false;
            applyOpenAICompatibleModelFilter();
            root.AIModelTokens?.refreshUI();
            await saveOpenAICompatibleSettings();
            status.textContent = '저장됨 · AI Jena: Groq / OpenAI 호환';
            if (testConnection) {
                await testOpenAICompatibleConnection();
                status.textContent = document.getElementById('openai-compatible-connection-status').textContent;
            }
        } catch (error) { status.textContent = 'Groq 설정 실패: ' + error.message; }
    };
})(window);
