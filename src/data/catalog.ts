import type { IconName } from '../components/Icon';
import type { Lang, NoteColor } from '../types';

export type CategoryId =
  | 'tech'
  | 'business'
  | 'science'
  | 'humanities'
  | 'life'
  | 'language'
  | 'arts'
  | 'other';

export const CATEGORIES: Record<CategoryId, { color: string; icon: IconName }> = {
  tech: { color: '#B5A2FF', icon: 'layers' },
  business: { color: '#FFC98B', icon: 'sparkle' },
  science: { color: '#C7FA9A', icon: 'source' },
  humanities: { color: '#FD7DD4', icon: 'globe' },
  life: { color: '#9FE3F5', icon: 'headphones' },
  language: { color: '#FFE38A', icon: 'ask' },
  arts: { color: '#FFB3B3', icon: 'mic' },
  other: { color: '#D9DEFF', icon: 'sparkle' },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];

export function categoryOf(id: string): { id: CategoryId; color: string; icon: IconName } {
  const key: CategoryId = id in CATEGORIES ? (id as CategoryId) : 'other';
  return { id: key, ...CATEGORIES[key] };
}

/** Topic ideas shown on Home. Just suggestions — tapping one pre-fills the builder. */
export const TOPIC_IDEAS: Record<Lang, { topic: string; category: CategoryId }[]> = {
  zh: [
    { topic: '量子计算入门', category: 'science' },
    { topic: '行为经济学：人为什么不理性', category: 'business' },
    { topic: '大语言模型是怎么工作的', category: 'tech' },
    { topic: '如何高效谈判', category: 'business' },
    { topic: '一小时读懂宋朝', category: 'humanities' },
    { topic: '睡眠科学与作息管理', category: 'life' },
    { topic: '统计学直觉：不用公式也能懂', category: 'science' },
    { topic: '电影叙事与镜头语言', category: 'arts' },
  ],
  en: [
    { topic: 'Quantum computing for beginners', category: 'science' },
    { topic: 'Behavioral economics: why we are irrational', category: 'business' },
    { topic: 'How large language models work', category: 'tech' },
    { topic: 'Negotiation that actually works', category: 'business' },
    { topic: 'The fall of the Roman Republic', category: 'humanities' },
    { topic: 'The science of sleep', category: 'life' },
    { topic: 'Statistics without the math headache', category: 'science' },
    { topic: 'How great films tell stories', category: 'arts' },
  ],
  ja: [
    { topic: '量子コンピュータ入門', category: 'science' },
    { topic: '行動経済学：人はなぜ非合理なのか', category: 'business' },
    { topic: '大規模言語モデルの仕組み', category: 'tech' },
    { topic: '実践的な交渉術', category: 'business' },
    { topic: '江戸時代の暮らし', category: 'humanities' },
    { topic: '睡眠の科学', category: 'life' },
    { topic: '数式なしでわかる統計学', category: 'science' },
    { topic: '映画の物語とカメラワーク', category: 'arts' },
  ],
  ko: [
    { topic: '양자 컴퓨팅 입문', category: 'science' },
    { topic: '행동경제학: 사람은 왜 비합리적일까', category: 'business' },
    { topic: '대규모 언어 모델의 작동 원리', category: 'tech' },
    { topic: '실전 협상 기술', category: 'business' },
    { topic: '조선 시대 한눈에 보기', category: 'humanities' },
    { topic: '수면 과학', category: 'life' },
    { topic: '수식 없이 이해하는 통계', category: 'science' },
    { topic: '영화의 서사와 연출', category: 'arts' },
  ],
  es: [
    { topic: 'Computación cuántica para principiantes', category: 'science' },
    { topic: 'Economía conductual: por qué no somos racionales', category: 'business' },
    { topic: 'Cómo funcionan los modelos de lenguaje', category: 'tech' },
    { topic: 'Negociación que funciona', category: 'business' },
    { topic: 'La caída de la República romana', category: 'humanities' },
    { topic: 'La ciencia del sueño', category: 'life' },
    { topic: 'Estadística sin dolor de cabeza', category: 'science' },
    { topic: 'Cómo cuentan historias las grandes películas', category: 'arts' },
  ],
};

export const NOTE_COLORS: Record<NoteColor, { bg: string; border: string }> = {
  yellow: { bg: '#FFF8E1', border: '#FFD54F' },
  pink: { bg: '#FCE4EC', border: '#FD7DD4' },
  blue: { bg: '#E3F2FD', border: '#2847FF' },
  green: { bg: '#E8FCDA', border: '#7BCB4A' },
};

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

/** Minutes; -1 = end of section. */
export const SLEEP_OPTIONS = [0, 15, 30, 45, -1] as const;

export const SECTION_COUNT = { short: 3, medium: 5, long: 7 } as const;
