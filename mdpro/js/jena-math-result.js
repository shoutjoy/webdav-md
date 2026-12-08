(function () {
    'use strict';
    let active = 'latex';
    let getLatex;
    let fallbackCopy;
    let converter;
    let revision = 0;
    let convertedSource = null;
    let bound = false;
    const byId = id => document.getElementById('img2math-' + id);
    const help = '한글 수식 편집기의 스크립트 칸에 붙여넣으세요. 직접 수정할 수 있으며 LaTeX를 변경하면 다시 변환합니다.';

    async function update(latex, forceHwp = false) {
        const output = byId('hwp-result');
        const copy = byId('copy-hwp');
        const status = byId('hwp-status');
        if (!output || !copy || !status) return;
        const ticket = ++revision;
        byId('copy-status').textContent = '';
        if (convertedSource !== latex) {
            output.value = '';
            convertedSource = null;
        }
        byId('copy-result').disabled = !latex;
        copy.disabled = convertedSource === latex ? !output.value : !latex;
        if (!latex) { status.textContent = help; return; }
        if ((!forceHwp && active !== 'hwp') || convertedSource === latex) return;
        status.textContent = 'HWP LaTeX 수식 텍스트로 변환 중…';
        try {
            // Reuse the native equation exporter; no extra AI request or new codec.
            if (!converter) converter = import('../rHwp/tex-equation.mjs?v=20261207-hwp-1').catch(error => { converter = null; throw error; });
            const { texToHwp } = await converter;
            if (ticket !== revision) return;
            const script = texToHwp(latex, true);
            output.value = script;
            convertedSource = latex;
            status.textContent = help;
            copy.disabled = !script;
        } catch (error) {
            if (ticket !== revision) return;
            output.value = '';
            copy.disabled = true;
            status.textContent = 'HWP LaTeX 변환 실패: ' + error.message + ' LaTeX 탭에서 원문을 확인해 주세요.';
        }
    }

    function select(format) {
        active = format;
        for (const name of ['latex', 'hwp']) {
            const selected = name === active;
            byId('tab-' + name).setAttribute('aria-selected', String(selected));
            byId('tab-' + name).tabIndex = selected ? 0 : -1;
            byId('panel-' + name).hidden = !selected;
        }
        update(getLatex());
    }

    async function copyResult(format) {
        const source = getLatex();
        if (format === 'hwp') await update(source, true);
        if (getLatex() !== source) return;
        const text = format === 'hwp' ? byId('hwp-result').value : source;
        if (!text || byId(format === 'hwp' ? 'copy-hwp' : 'copy-result').disabled) return;
        let copied = false;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                copied = true;
            }
        } catch (_) { /* Fall back to the app's existing plain-text copy helper. */ }
        if (!copied && fallbackCopy) copied = fallbackCopy(text);
        byId('copy-status').textContent = copied ? '수식 텍스트를 복사했습니다.' : '복사하지 못했습니다. 텍스트를 선택해 Ctrl+C로 복사해 주세요.';
    }

    function bind(options) {
        if (bound || !byId('result-tabs')) return;
        bound = true;
        getLatex = options.getLatex;
        fallbackCopy = options.fallbackCopy;
        for (const name of ['latex', 'hwp']) {
            const tab = byId('tab-' + name);
            tab.addEventListener('click', () => select(name));
            tab.addEventListener('keydown', event => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === 'Home' ? 'latex' : event.key === 'End' ? 'hwp' : name === 'latex' ? 'hwp' : 'latex';
                select(next);
                byId('tab-' + next).focus();
            });
        }
        byId('copy-result').addEventListener('click', () => copyResult('latex'));
        byId('copy-hwp').addEventListener('click', () => copyResult('hwp'));
        byId('hwp-result').addEventListener('input', () => {
            ++revision;
            convertedSource = getLatex();
            byId('copy-hwp').disabled = !byId('hwp-result').value;
            byId('copy-status').textContent = '';
            byId('hwp-status').textContent = 'HWP LaTeX 텍스트 수정 중입니다. LaTeX 원문은 유지되며, LaTeX를 변경하면 다시 변환합니다.';
        });
        select(active);
    }

    window.JenaMathResult = { bind, update };
}());
