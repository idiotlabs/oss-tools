// Fixed synthetic phrases. No user-provided strings are included in recordings.
export const LANGUAGES = Object.freeze(['ko', 'ja', 'zh']);
export const SCENARIOS = Object.freeze(['commit', 'cancel', 'title-change']);
export const PHRASES = Object.freeze({
  ko: Object.freeze({ initial: '첫 제목', target: '한글 입력' }),
  ja: Object.freeze({ initial: '最初の題名', target: '日本語入力' }),
  zh: Object.freeze({ initial: '初始标题', target: '中文输入' })
});

export function classifyValue(value, language, scenario) {
  if (!LANGUAGES.includes(language) || !SCENARIOS.includes(scenario)) {
    throw new TypeError('Unknown language or scenario');
  }
  if (value === '') return 'empty';
  if (value === PHRASES[language].target) return 'target';
  if (scenario === 'title-change' && value === PHRASES[language].initial) return 'initial';
  return 'other';
}

export function expectedValue(scenario) {
  if (!SCENARIOS.includes(scenario)) throw new TypeError('Unknown scenario');
  return scenario === 'cancel' ? 'empty' : 'target';
}
