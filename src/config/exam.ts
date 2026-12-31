/**
 * 試験制度の設定。制度改定時はこのファイルだけを直す。
 * verified=false の値は、IPA公式ページの原文で確認できていないことを示し、画面にも注意書きを出す。
 */
export interface ExamSection { id: 'A' | 'B'; name: string; count: number; minutes: number; desc: string }
export interface ExamMode { id: string; name: string; note: string; sections: ExamSection[] }

export const EXAM = {
  officialUrl: 'https://www.ipa.go.jp/shiken/',
  syllabusUrl: 'https://www.ipa.go.jp/shiken/syllabus/gaiyou.html',
  changeUrl: 'https://www.ipa.go.jp/shiken/syllabus/henkou/2026/20261222.html',
  checkedAt: '2026-12-31',
  verified: false,
  passScore: 600,
  maxScore: 1000,
  /** 科目Bの分野比率（アルゴリズム : セキュリティ） */
  sectionBRatio: { algo: 16, security: 4 },
  /** 科目Aの分野比率（テクノロジ / マネジメント / ストラテジ） */
  sectionARatio: { tech: 41, management: 7, strategy: 12 },
  notice:
    '2027年度から試験制度の見直しが予定されています。出題数や時間、出題範囲は変わる可能性があるため、申し込みの前に必ずIPAの公式サイトで確認してください。',
} as const;

const A: ExamSection = { id: 'A', name: '科目A', count: 60, minutes: 90, desc: '知識を問う小問。1問あたり90秒が目安です。' };
const B: ExamSection = { id: 'B', name: '科目B', count: 20, minutes: 100, desc: '擬似言語のアルゴリズムと情報セキュリティ。1問あたり5分が目安です。' };

export const EXAM_MODES: ExamMode[] = [
  { id: 'a-short', name: '科目A ショート', note: '通勤中の1本に', sections: [{ ...A, count: 10, minutes: 15 }] },
  { id: 'b-short', name: '科目B ショート', note: '擬似言語の読み慣れに', sections: [{ ...B, count: 4, minutes: 20 }] },
  { id: 'a-full', name: '科目A 本番形式', note: '長い時間に慣れる', sections: [A] },
  { id: 'b-full', name: '科目B 本番形式', note: '時間配分の練習に', sections: [B] },
  { id: 'full', name: '通し模試', note: '2つの科目を続けて', sections: [A, B] },
];
