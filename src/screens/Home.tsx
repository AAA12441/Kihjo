import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AREA, AREAS, KIND_NAMES, STAGE } from '../data/areas';
import { BANK } from '../data/bank';
import { ITEMS } from '../data/items';
import { AVATARS } from '../art/sprites';
import { COMPANION_BY } from '../data/items';
import { levelFromXp } from '../config/balance';
import { advise, dueIds, mastery, pickQuestions } from '../engine/learning';
import { WEEKLY, dailyQuests, progress, type Quest } from '../engine/quests';
import { dayDiff, dayKey, hash, rng } from '../engine/util';
import { areaLit, areaOpen, claimQuest, clearedAreas, nextStage, rollDay, skillPoints, visitor } from '../store/actions';
import { act } from '../store/store';
import { bgm, se } from '../audio/audio';
import { Shell } from '../ui/Shell';
import { Btn, Icon, Meter, Sheet, Sprite, useSave } from '../ui/bits';
import { Scene } from '../ui/Scene';
import { QuestionPanel } from '../ui/Question';
import type { QArea } from '../data/types';

export const masteries = (s: Parameters<typeof mastery>[0]) => Object.fromEntries(AREAS.filter((a) => a.id !== 'final').map((a) => [a.id, mastery(s, a.id as QArea, BANK)])) as Record<QArea, number>;
export default function Home() {
  const s = useSave(), go = useNavigate(), today = dayKey(), lv = levelFromXp(s.player.xp), nxId = nextStage(s), nx = STAGE[nxId], a = AREA[nx.area], due = dueIds(s).length, d = s.days[today] ?? [0, 0, 0];
  const all = clearedAreas(s) === 12, began = s.stages['binary-1'], adv = useMemo(() => advise(s, masteries(s), Object.fromEntries(AREAS.map((x) => [x.id, x.name])))[0], [s]), sp = skillPoints(s), left = s.settings.examDate ? dayDiff(today, s.settings.examDate) : null;
  useEffect(() => { bgm('home'); act().set((x) => { const n = rollDay(x); return n === x ? null : n; }); }, []);
  const min = Math.floor(d[2] / 60000);
  return <Shell title={s.player.title || '復旧隊の拠点'} bare><div style={{ ['--area' as string]: a.color }}>
    <section className="banner homebanner"><Scene area={nx.area} lit={all ? 1 : 0.35 + areaLit(s, nx.area) * 0.65} home />
      <div className="homehero"><Sprite id={AVATARS[s.player.avatar]} /><Sprite id={COMPANION_BY[s.player.companion]?.sprite ?? 'bot_pico'} /></div>
      <div className="homecta"><Btn kind="main" wide icon="play" onClick={() => go(all ? '/map' : `/stage/${nxId}`)}>{began ? '冒険を続ける' : '最初の扉を開ける'}</Btn><p className="small">{all ? '世界は復旧しました。隠しステージや深層ダイブが待っています。' : <>前回の続き：<b>{a.name}「{nx.name}」</b>（{KIND_NAMES[nx.kind]}）</>}</p></div>
    </section>
    <div className="main wide"><div className="two">
      <div className="stack">
        <section className="row" style={{ gap: 14 }}><div className="grow"><div className="row between"><span className="dot">{s.player.name}　レベル{lv.level}</span><span className="small muted num">次まで {lv.need - lv.into}</span></div><Meter v={lv.into} max={lv.need} color="var(--gold)" label="経験値" /></div>{sp > 0 && <Link to="/skills" className="btn sm">スキル {sp}pt</Link>}</section>
        <section><div className="row between"><h2>今日のクエスト</h2><span className="small muted">0時に入れ替わります</span></div><ul className="list">{dailyQuests(today, s).map((q) => <QuestRow key={q.id} q={q} kind="daily" />)}</ul></section>
        <Visitor />
        <section><h2>今週のクエスト</h2><ul className="list">{WEEKLY.map((q) => <QuestRow key={q.id} q={q} kind="weekly" />)}</ul></section>
      </div>
      <div className="stack">
        <Link to="/review" className="panel" style={{ textDecoration: 'none', color: 'inherit', display: 'block', ['--bd' as string]: due ? 'var(--gold)' : undefined }}><div className="row"><Sprite id={due ? 'bitbug' : 'bot_pico'} h={50} /><div className="grow"><h2>{due ? `再発した障害 ${due}件` : '再発した障害はありません'}</h2><p className="small muted">{due ? `忘れかけたころの復習がいちばん効きます。10問で約${Math.max(2, Math.ceil(Math.min(10, due) * 0.6))}分。` : '次の復習の時期が来たら、ここに出ます。'}</p></div></div></Link>
        <section className="stack tight"><div className="row between"><h2>今日の学習</h2><span className="num small">{min}/{s.settings.goalMin}分　{d[0]}問</span></div><Meter v={d[2] / 60000} max={s.settings.goalMin} color="var(--emerald)" label="今日の学習時間" /><p className="small muted">{s.streak.cur > 0 ? `${s.streak.cur}日続けて遊んでいます。` : '1問でも解くと、記録が始まります。'}{left !== null && left >= 0 && `　試験日まで${left}日。`}</p></section>
        <section className="stack tight"><h2>次の目標</h2><p>{adv.reason}</p><div><Btn sm onClick={() => go(adv.to)}>{adv.action}</Btn></div></section>
        <section className="stack tight"><div className="row between"><h2>世界の復旧</h2><span className="num small">{clearedAreas(s)}/12</span></div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(12,1fr)', gap: 3 }}>{AREAS.map((x) => <Link key={x.id} to={areaOpen(s, x.id) ? `/area/${x.id}` : '/map'} aria-label={`${x.name} 復旧度${Math.round(areaLit(s, x.id) * 100)}%`} style={{ height: 30, background: `linear-gradient(0deg, ${x.color} ${areaLit(s, x.id) * 100}%, var(--panel) 0)` }} />)}</div></section>
        <section className="row wrap" style={{ gap: 4 }}><Btn sm icon="dive" onClick={() => go('/dive')}>{s.dive ? '深層ダイブの続き' : '深層ダイブ'}</Btn><Btn sm icon="exam" onClick={() => go('/exam')}>{s.examRun ? '模試の続き' : '模擬試験'}</Btn><Btn sm icon="wrench" onClick={() => go('/training')}>訓練場</Btn><Btn sm icon="person" onClick={() => go('/char')}>装備</Btn></section>
        {s.stats.answered >= 30 && Date.now() - (s.lastExport || s.createdAt) > 14 * 86400000 && <p className="hint small">セーブデータはこのブラウザの中だけにあります。ときどき<Link to="/settings">書き出して保管</Link>しておくと安心です。</p>}
      </div>
    </div></div></div></Shell>;
}
function QuestRow({ q, kind }: { q: Quest; kind: 'daily' | 'weekly' }) {
  const s = useSave(), go = useNavigate(), st = s[kind], v = progress(q, s, st.base, dayKey()), got = st.claimed.includes(q.id), full = v >= q.goal;
  return <li className="item"><div className="grow"><p className={got ? 'muted' : ''}>{q.text}</p><Meter v={v} max={q.goal} color={full ? 'var(--gold)' : 'var(--cyan)'} label={q.text} /></div><span className="small num">{v}/{q.goal}</span>{got ? <span className="small muted row" style={{ gap: 4 }}><Icon n="check" />受取済</span> : full ? <Btn sm onClick={() => { const o = act().run((x) => claimQuest(x, q, kind)); if (o) { se('coin'); act().say(`${o.gains.map((g) => g.name).join('、')}を受け取った。`); } }}>受け取る</Btn> : <Btn sm kind="ghost" onClick={() => go(q.to)}>行く</Btn>}</li>;
}
const LINES = ['「ちょっと知恵を貸してくれないか。お礼はするよ」', '「直し方で迷っていてね。1問だけ付き合って」', '「旅の途中で、こんな問題を拾ったんだ」'];
/** 日替わりの来訪者（ランダムイベント） */
function Visitor() {
  const s = useSave(), today = dayKey(), r = rng(hash('v' + today)), opened = AREAS.filter((x) => x.id !== 'final' && areaOpen(s, x.id)), who = opened[Math.floor(r() * opened.length)], it = ITEMS[Math.floor(r() * 3)], done = s.claimed.includes(`visit:${today}`), [q, setQ] = useState<ReturnType<typeof pickQuestions>[number] | null>(null);
  if (!s.stages['binary-1']) return null;
  return <section className="row" style={{ alignItems: 'flex-end' }}><Sprite id={who.npcSprite} h={86} /><div className="panel grow stack" style={{ gap: 6 }}><p>{done ? `${who.npc}「助かったよ。また明日、だれかが来ると思う」` : `${who.npc}${LINES[Math.floor(r() * 3)]}`}</p>{!done && <div><Btn sm onClick={() => setQ(pickQuestions(BANK, s, 1, { areas: [who.id as QArea], max: 3, r: Math.random })[0])}>話を聞く（{it.name}）</Btn></div>}</div>
    {q && <Sheet title={`${who.npc}の相談`} onClose={() => setQ(null)}><QuestionPanel q={q} mode="battle" nextLabel="話を終える" onNext={(x) => { setQ(null); if (x.ok) { act().run((y) => visitor(y, it.id)); act().say(`${it.name}をもらった。`); } else act().say('いっしょに考えてくれてありがとう。もう一度たずねてみよう。'); }} /></Sheet>}</section>;
}
