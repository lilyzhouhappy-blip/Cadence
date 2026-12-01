// A bundled starter course so the app is useful (and reviewable) before the
// first AI generation. Section 1 ships with a full script; later sections are
// generated on demand like any other course.

import type { Course, DialogueLine, Lang, QuizQuestion } from '../types';

interface SampleContent {
  topic: string;
  title: string;
  summary: string;
  sections: { title: string; goal: string; durationMin: number }[];
  dialogue: DialogueLine[];
  quiz: QuizQuestion[];
}

const EN: SampleContent = {
  topic: 'LinkedIn Ads for B2B',
  title: 'LinkedIn Ads, Plainly',
  summary:
    'Why LinkedIn ads cost more, who you actually reach, and how to build audiences that convert — explained as a conversation.',
  sections: [
    { title: 'Why LinkedIn Ads Play by Different Rules', goal: 'Understand the cost structure, who you reach, and the core targeting mindset.', durationMin: 3 },
    { title: 'Audience Targeting That Converts', goal: 'Build seed audiences, lookalikes and intent layers without wasting spend.', durationMin: 7 },
    { title: 'Creative That Stops the Scroll', goal: 'Write hooks and pick formats built for the LinkedIn feed.', durationMin: 7 },
    { title: 'Bidding, Budget and Measurement', goal: 'Choose bid strategies, pace budget and read the metrics that matter.', durationMin: 7 },
  ],
  dialogue: [
    { speaker: 'A', text: 'So, LinkedIn ads. Most people open the ads manager, see the cost per click, and immediately close the tab.' },
    { speaker: 'B', text: 'Guilty. I looked last week and it said something like five to eight dollars a click. That stings.' },
    { speaker: 'A', text: "It does sting, until you realize what you're buying. Industry benchmarks put LinkedIn's average cost per click at several times other social platforms. But for B2B, those clicks are decision makers, not idle scrollers." },
    { speaker: 'B', text: "Okay, but several times the price for a fancier job title? Where's the actual return?" },
    { speaker: 'A', text: 'Fair pushback. The return comes from precision. You can target by job title, company size, industry, even specific skills. That precision is why a software company happily pays eight dollars to put a demo in front of a head of engineering.' },
    { speaker: 'B', text: 'So the whole game is targeting, not the creative?' },
    { speaker: 'A', text: "Targeting is the leverage, but creative decides whether they stop. We'll get to that later. First, the concept that trips everyone up: seed audiences and lookalikes.", complex: true },
    { speaker: 'B', text: "Yeah, that's the part I never fully got. A seed audience is your customer list?" },
    { speaker: 'A', text: 'Exactly. You give LinkedIn a list of your best customers, the seed. LinkedIn then finds people who look like them. That is a lookalike audience. The catch: your seed needs at least a few hundred people to be meaningful, and garbage in means garbage out.', complex: true },
    { speaker: 'B', text: "So if my list is messy, I'm just scaling my mess." },
    { speaker: 'A', text: 'Precisely. Clean your seed before you ever touch lookalikes. That single habit beats half the advanced tactics out there.' },
    { speaker: 'B', text: "Alright, I'm recalibrating my whole approach. What's next?" },
    { speaker: 'A', text: 'Next section, we build your first audience the right way, including a targeting mistake that quietly doubles people’s spend.' },
  ],
  quiz: [
    { question: 'Why can a higher cost per click on LinkedIn still be worth it for B2B?', options: ['Clicks are refundable', 'You reach decision makers with precise targeting', 'The ads run longer', 'There is no competition'], correctIndex: 1, explanation: 'Precision targeting by title, company and skills puts you in front of buyers, which can justify the price.' },
    { question: 'What is a seed audience?', options: ['A random sample of LinkedIn users', 'Your list of best customers used to find similar people', 'People who clicked your last ad', 'A budget setting'], correctIndex: 1, explanation: 'LinkedIn uses your seed list to find lookalikes, so its quality determines the result.' },
    { question: 'What should you do before creating lookalikes?', options: ['Raise your bid', 'Clean your seed list', 'Change the ad color', 'Target everyone'], correctIndex: 1, explanation: 'Garbage in, garbage out: a messy seed list just scales the mess.' },
  ],
};

const ZH: SampleContent = {
  topic: 'B2B 领英广告投放',
  title: '领英广告，讲明白',
  summary: '为什么领英广告更贵、你到底触达了谁、怎样搭建真正能转化的受众——用一场对话讲清楚。',
  sections: [
    { title: '领英广告为什么规则不同', goal: '理解成本结构、触达人群，以及最核心的定向思路。', durationMin: 3 },
    { title: '真正能转化的受众定向', goal: '搭建种子受众、相似受众和意向分层，不浪费预算。', durationMin: 7 },
    { title: '让人停下滑动的创意', goal: '写出适合领英信息流的开头，选对广告形式。', durationMin: 7 },
    { title: '出价、预算与效果衡量', goal: '选择出价策略、控制预算节奏，看懂真正重要的指标。', durationMin: 7 },
  ],
  dialogue: [
    { speaker: 'A', text: '说到领英广告，很多人一打开广告后台，看到单次点击的价格，马上就把页面关了。' },
    { speaker: 'B', text: '说的就是我。上周我看了一眼，一次点击要好几十块钱，真的肉疼。' },
    { speaker: 'A', text: '确实肉疼，但前提是你没想清楚自己买到的是什么。行业数据显示，领英的平均点击成本是其他社交平台的好几倍。可是对 B2B 来说，点进来的是决策者，而不是随便刷刷的人。' },
    { speaker: 'B', text: '好吧，但花几倍的价钱，就为了对方的头衔好看一点？回报到底在哪？' },
    { speaker: 'A', text: '这个质疑很合理。回报来自精准。你可以按职位、公司规模、行业，甚至具体技能来定向。正因为这么精准，一家软件公司才愿意花几十块，把产品演示推到一位技术负责人面前。' },
    { speaker: 'B', text: '所以关键全在定向，创意不重要？' },
    { speaker: 'A', text: '定向是杠杆，但创意决定对方会不会停下来。这个我们后面讲。先说一个最容易把人绕晕的概念：种子受众和相似受众。', complex: true },
    { speaker: 'B', text: '对，这块我一直没彻底搞懂。种子受众就是我的客户名单？' },
    { speaker: 'A', text: '没错。你把最优质的客户名单交给领英，这就是种子。领英再去找和他们相似的人，这就是相似受众。关键在于：种子至少要有几百人才有意义，而且垃圾进，垃圾出。', complex: true },
    { speaker: 'B', text: '也就是说，如果我的名单本身很乱，我只是在放大这份混乱。' },
    { speaker: 'A', text: '完全正确。做相似受众之前，先把种子名单清洗干净。光这一个习惯，就胜过一半的高级技巧。' },
    { speaker: 'B', text: '好，我得重新调整思路了。下一步是什么？' },
    { speaker: 'A', text: '下一节，我们用正确的方法搭建你的第一个受众，还会讲一个会悄悄让花费翻倍的定向错误。' },
  ],
  quiz: [
    { question: '为什么领英点击成本更高，对 B2B 仍然可能划算？', options: ['点击可以退款', '能通过精准定向触达决策者', '广告投放时间更长', '没有竞争对手'], correctIndex: 1, explanation: '按职位、公司和技能精准定向，能直接触达买家，这足以支撑更高的价格。' },
    { question: '什么是种子受众？', options: ['随机抽取的领英用户', '用来寻找相似人群的优质客户名单', '点过你上一条广告的人', '一种预算设置'], correctIndex: 1, explanation: '领英会根据种子名单寻找相似受众，所以名单质量决定结果。' },
    { question: '创建相似受众之前应该先做什么？', options: ['提高出价', '清洗种子名单', '更换广告配色', '面向所有人投放'], correctIndex: 1, explanation: '垃圾进，垃圾出：名单混乱只会放大混乱。' },
  ],
};

export function buildSampleCourse(lang: Lang): Course {
  const content = lang === 'zh' ? ZH : EN;
  const courseLang: Lang = lang === 'zh' ? 'zh' : 'en';
  const now = new Date().toISOString();
  return {
    id: 'sample-linkedin',
    topic: content.topic,
    title: content.title,
    summary: content.summary,
    category: 'business',
    prefs: { length: 'short', style: 'casual', language: courseLang, level: 'aware', goal: 'quick' },
    sections: content.sections.map((s, i) => ({
      id: `sample-s${i + 1}`,
      title: s.title,
      goal: s.goal,
      durationMin: s.durationMin,
      dialogue: i === 0 ? content.dialogue : undefined,
      quiz: i === 0 ? content.quiz : undefined,
      position: 0,
      completed: false,
    })),
    currentSection: 0,
    createdAt: now,
    favorite: false,
    isSample: true,
  };
}
