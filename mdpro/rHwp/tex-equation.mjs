import katex from './vendor/katex/katex.mjs';

const symbols = {'−':'-','×':'times','·':'cdot','±':'+-','∓':'-+','≠':'neq','≤':'leq','≥':'geq','∑':'sum','∏':'prod','∫':'int','∮':'oint','∞':'inf','→':'rightarrow','←':'leftarrow','↔':'leftrightarrow','⇒':'Rightarrow','⇐':'Leftarrow','⇔':'Leftrightarrow','⋯':'cdots','…':'ldots','⋮':'vdots','⋱':'ddots','∈':'in','∉':'notin','∂':'partial','∇':'nabla','α':'alpha','β':'beta','γ':'gamma','δ':'delta','θ':'theta','λ':'lambda','μ':'mu','π':'pi','σ':'sigma','φ':'phi','ω':'omega','Γ':'Gamma','Δ':'Delta','Σ':'Sigma','Ω':'Omega'};
const group = value => `{${value}}`;
// HWP equation script, not TeX with backslashes removed. Command spellings follow
// Hancom's equation help. This product references Hancom's public HWP format.
Object.assign(symbols, {
    '±':'plusminus','∓':'minusplus','÷':'div',
    '→':'rarrow','←':'larrow','↔':'lrarrow','⇒':'RARROW','⇐':'LARROW','⇔':'LRARROW',
    '↑':'uparrow','↓':'downarrow','↕':'udarrow','⇑':'UPARROW','⇓':'DOWNARROW','⇕':'UDARROW',
    '↗':'nearrow','↘':'searrow','↙':'swarrow','↖':'nwarrow','↪':'hookright','↩':'hookleft','↦':'mapsto',
    '∪':'smallunion','∩':'smallinter','⋃':'union','⋂':'inter',
    '∬':'dint','∭':'tint','∯':'odint','∰':'otint',
    'ε':'epsilon','ζ':'zeta','η':'eta','ι':'iota','κ':'kappa','ν':'nu','ξ':'xi',
    'ο':'omicron','ρ':'rho','τ':'tau','υ':'upsilon','χ':'chi','ψ':'psi',
    'Θ':'Theta','Λ':'Lambda','Ξ':'Xi','Π':'Pi','Υ':'Upsilon','Φ':'Phi','Ψ':'Psi',
    '∀':'forall','∃':'exist','∅':'emptyset','∝':'propto','≈':'approx',
    '∋':'owns','¬':'lnot','∼':'sim','≃':'simeq','≅':'cong','≍':'asymp','≐':'doteq',
    '⊕':'oplus','⊗':'otimes','⊙':'odot','⊖':'ominus','⊘':'oslash','∨':'vee','∧':'wedge',
    '∘':'circ','∙':'bullet','∗':'ast','⋆':'star','⊤':'top','⊢':'vdash','⊨':'models',
    'ℏ':'HBAR','ℓ':'ELL','℘':'WP','ℵ':'ALEPH','ı':'IMATH','ȷ':'JMATH',
    '≡':'equiv','⊂':'subset','⊃':'supset','⊆':'subseteq','⊇':'supseteq',
    '⊥':'bot','∠':'angle','∴':'therefore','∵':'because',
    '⁡':'','⁢':'','⁣':''
});
const accents = {'\u20d7':'vec','→':'vec','↔':'dyad','^':'hat','ˆ':'hat','ˇ':'check','ˊ':'acute','´':'acute','ˋ':'grave','`':'grave','¯':'bar','ˉ':'bar','‾':'bar','\u0304':'bar','\u0305':'bar','˙':'dot','¨':'ddot','~':'tilde','˜':'tilde','⏜':'arch'};
const limitBase = value => /^(sum|prod|int|oint|dint|tint|odint|otint|lim|Lim|union|inter)$/.test(value) ? value : group(value);
function styled(value, variant) {
    const style = {normal:'rm',bold:'rmbold','bold-italic':'bold',italic:'it'}[variant];
    if (!variant) return value;
    if (!style) throw new Error('지원하지 않는 HWP 수식 글꼴: ' + variant);
    return group(style + ' ' + value);
}
function tableRows(node) {
    return [...node.children].map(row => [...row.children].map(convert).join(' & ')).join(' # ');
}
function convert(node) {
    const children = [...node.children];
    const at = i => convert(children[i]);
    const join = () => children.map(convert).filter(value => value !== '').join(' ');
    switch (node.localName) {
        case 'math': case 'semantics': return convert(children[0]);
        case 'annotation': return '';
        case 'mrow': {
            if (children[0]?.localName === 'mo' && children[0].textContent === '{' && children.length === 2 && children[1].localName === 'mtable') {
                return `cases {${tableRows(children[1])}}`;
            }
            const value=join();
            const startsFence = children[0]?.localName === 'mo' && children[0].getAttribute('fence') === 'true';
            const endsFence = children.at(-1)?.localName === 'mo' && children.at(-1).getAttribute('fence') === 'true';
            // KaTeX omits invisible left./right. fences from MathML entirely.
            if (startsFence && !endsFence) return value + ' right .';
            if (!startsFence && endsFence) return 'left . ' + value;
            return value;
        }
        case 'mi': case 'mn': return styled(symbols[node.textContent] ?? node.textContent, node.getAttribute('mathvariant'));
        case 'mo': {
            const text = node.textContent;
            if (node.getAttribute('fence') === 'true' || node.getAttribute('stretchy') === 'true' && '()[]{}|'.includes(text)) {
                const left = (text.length > 0 && '([{'.includes(text)) || node.previousElementSibling === null;
                return `${left ? 'left' : 'right'} ${text || '.'}`;
            }
            return [...text].map(c => symbols[c] ?? ('&{}#_^~'.includes(c) ? '"' + c + '"' : c)).filter(Boolean).join(' ');
        }
        case 'mtext': {
            if (/^[\s\u2063]+$/.test(node.textContent) && node.textContent.includes('\u2063')) throw new Error('음수 수식 간격은 HWP에서 정확히 보존할 수 없습니다.');
            if (/^[\u2009\u200a]+$/.test(node.textContent)) return '`'.repeat(node.textContent.length);
            if(node.textContent.includes('"'))throw new Error('따옴표가 포함된 수식 텍스트는 아직 지원하지 않습니다.');
            return '"' + node.textContent.replace(/\u00a0/g, ' ') + '"';
        }
        case 'mspace': {
            const width = node.getAttribute('width') || '0em';
            if (!/^-?\d*\.?\d+em$/.test(width)) throw new Error('지원하지 않는 수식 간격: ' + width);
            const em = Number.parseFloat(width);
            if (em < 0) throw new Error('음수 수식 간격은 HWP에서 정확히 보존할 수 없습니다.');
            return em === 0 ? '' : em < .3 ? '`' : '~'.repeat(Math.max(1, Math.round(em / .5)));
        }
        case 'mfrac': return `${group(at(0))} ${/^0(?:px|em|pt)?$/.test(node.getAttribute('linethickness') || '') ? 'atop' : 'over'} ${group(at(1))}`;
        case 'msqrt': return `sqrt ${group(join())}`;
        case 'mroot': return `root ${group(at(1))} of ${group(at(0))}`;
        case 'msub': return `${limitBase(at(0))}_${group(at(1))}`;
        case 'msup': return `${group(at(0))}^${group(at(1))}`;
        case 'msubsup': case 'munderover': {
            const base = at(0);
            if (node.localName === 'munderover' && /^(rarrow|larrow|lrarrow|RARROW|LARROW|LRARROW)$/.test(base)) return `rel ${base} ${group(at(2))} ${group(at(1))}`;
            return `${limitBase(base)}_${group(at(1))}^${group(at(2))}`;
        }
        case 'munder': {
            const accent = children[1].textContent;
            if (accent === '⏟') throw new Error('underbrace는 아직 HWP로 정확히 변환할 수 없습니다.');
            if (node.getAttribute('accentunder') === 'true') {
                if (!['¯','ˉ','‾','\u0304','\u0305','_'].includes(accent)) throw new Error('지원하지 않는 수식 밑 장식: ' + accent);
                return `under ${group(at(0))}`;
            }
            const base = at(0);
            if (/^(rarrow|larrow|lrarrow)$/.test(base)) return `rel ${base} {} ${group(at(1))}`;
            return `${limitBase(base)}_${group(at(1))}`;
        }
        case 'mover': {
            const accent = children[1].textContent;
            if (accent === '⏞') throw new Error('overbrace는 아직 HWP로 정확히 변환할 수 없습니다.');
            if (node.getAttribute('accent') === 'true') {
                // KaTeX emits U+02C9 for \bar and U+203E for \overline.
                const command = accents[accent];
                if (!command) throw new Error('지원하지 않는 수식 강조 기호: ' + accent);
                return `${command} ${group(at(0))}`;
            }
            const base = at(0);
            if (/^(rarrow|larrow|lrarrow)$/.test(base)) return `buildrel ${base} ${group(at(1))}`;
            return `${limitBase(base)}^${group(at(1))}`;
        }
        case 'mtable': {
            const alignment = node.getAttribute('columnalign') || '';
            const aligned = /^0em(?: |$)/.test(node.getAttribute('columnspacing') || '') && /^right left/.test(alignment);
            if (!aligned && /(?:left|right)/.test(alignment)) throw new Error('일반 배열의 좌/우 열 맞춤은 HWP에서 아직 정확히 보존할 수 없습니다.');
            return `${aligned ? 'eqalign' : 'matrix'} {${tableRows(node)}}`;
        }
        case 'mtd': case 'mtr': return join();
        case 'mpadded': {
            if (!['mover','munder','munderover'].includes(node.parentElement?.localName)) throw new Error('지원하지 않는 수식 위치/크기 조절입니다.');
            return join();
        }
        case 'mstyle': {
            if (node.hasAttribute('mathsize')) throw new Error('개별 수식 글자 크기는 HWP에서 아직 정확히 보존할 수 없습니다.');
            const color = node.getAttribute('mathcolor');
            if (!color) return styled(join(), node.getAttribute('mathvariant'));
            const named = {red:'255,0,0',blue:'0,0,255',purple:'128,0,128',black:'0,0,0',green:'0,128,0'};
            const rgb = named[color.toLowerCase()] || (/^#[0-9a-f]{6}$/i.test(color) ? [1,3,5].map(i => parseInt(color.slice(i,i+2),16)).join(',') : null);
            if (!rgb) throw new Error('지원하지 않는 수식 색상: '+color);
            return `color {${rgb}} ${group(join())}`;
        }
        default: throw new Error('지원하지 않는 수식 구조: '+node.localName);
    }
}
export function texToHwp(tex, display = false) {
    const markup = katex.renderToString(tex, {output:'mathml',displayMode:display,throwOnError:true,strict:'ignore',trust:false,maxExpand:1000});
    const parsed = new DOMParser().parseFromString(markup,'text/html');
    return convert(parsed.querySelector('math'));
}

export async function protectEquations(content) {
    if (!globalThis.MathRender) await import('../js/math_render/math_render.js');
    const prepared = globalThis.MathRender.protectMathSegments(content,{preserveStructuralRows:true});
    const equations = [];
    const text = prepared.text.replace(/@@MATHSEG_(\d+)@@/g, token => {
        const escaped = prepared.restoreHtml(token);
        const element = document.createElement('textarea'); element.innerHTML = escaped;
        const source = element.value;
        const display = source.startsWith('$$') || source.startsWith('\\[');
        const delimiter = source.startsWith('$') ? (display ? 2 : 1) : 2;
        const tex = source.slice(delimiter,-delimiter);
        if(equations.length>=2000)throw new Error('한 문서에서 수식은 2000개까지 지원합니다.');
        // Short private-use markers avoid inflating table row heights during
        // the native importer's initial text measurement. Check collisions.
        let marker='\uE000'+String.fromCharCode(0xe100+equations.length)+'\uE001';
        while(content.includes(marker))marker+='\uE002';
        equations.push({marker,tex,display,script:texToHwp(tex,display)});
        return marker;
    });
    return {text,equations};
}
