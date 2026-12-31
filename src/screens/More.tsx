import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import { AREA, AREAS } from '../data/areas';
import { EXAM } from '../config/exam';
import { GAMES } from '../games';
import { newSeed } from '../engine/util';
import { SaveError, loadSave, type Save, type Settings as S } from '../store/schema';
import { areaOpen, skillPoints, trainMini, type Gain } from '../store/actions';
import { act, useGame } from '../store/store';
import { bgm, initAudio, se } from '../audio/audio';
import { levelFromXp } from '../config/balance';
import { Shell } from '../ui/Shell';
import { GainList } from '../ui/Fx';
import { Btn, Confirm, Icon, Sprite, useSave } from '../ui/bits';

export function Menu() {
  const s = useSave(), sp = skillPoints(s);
  const G: [string, [string, string, string, string][]][] = [['遊ぶ', [['/dive', 'dive', '深層ダイブ', '毎回変わる地形に挑む'], ['/training', 'wrench', '訓練場', 'ミニゲームを自由に遊ぶ'], ['/shop', 'shop', 'ショップ', 'コインを装備や道具に']]], ['育てる', [['/char', 'person', 'キャラクター', '装備・道具・仲間・称号'], ['/skills', 'skill', 'スキルツリー', sp ? `使えるポイントが${sp}あります` : '得意な戦い方を伸ばす'], ['/ach', 'trophy', '実績', `${s.achievements.length}個を達成`]]], ['学ぶ', [['/exam', 'exam', '模擬試験', '時間を計って腕試し'], ['/record', 'chart', '学習の記録', '得意・苦手と、次にすること']]], ['そのほか', [['/guide', 'hint', '遊び方', '戦い方と復習のしくみ'], ['/settings', 'gear', '設定', '音・表示・セーブデータ']]]];
  return <Shell title="メニュー" wide><div className="menugrid">{G.map(([h, l]) => <section key={h}><h2 className="muted">{h}</h2><nav className="list" aria-label={h}>{l.map(([to, ic, n, d]) => <Link key={to} to={to} className="item"><span style={{ fontSize: '1.6rem', display: 'flex', color: 'var(--cyan)' }}><Icon n={ic} /></span><span className="grow">{n}<br /><span className="small muted">{d}</span></span></Link>)}</nav></section>)}</div></Shell>;
}
export function Training() {
  const s = useSave(), go = useNavigate(); useEffect(() => { bgm('home'); }, []);
  return <Shell title="訓練場" back="/menu" wide><div className="stack"><p>ミニゲームを、好きなだけ遊べる場所です。エリアを開くと、そのエリアの装置が増えます。</p><div className="menugrid">{Object.entries(GAMES).map(([k, g]) => { const open = areaOpen(s, g.area); return <section key={k} className="stack tight" style={{ opacity: open ? 1 : 0.6, borderLeft: `5px solid ${AREA[g.area].color}`, paddingLeft: 12 }}><h2>{g.name}</h2><p className="small muted">{open ? g.about : `${AREA[g.area].name}に着くと遊べます`}</p>{open && <div className="palette">{g.levels.map(([n, t]) => <button key={n} type="button" className="chip" onClick={() => { se('tap'); go(`/training/${k}/${n}`); }}>{t}{s.claimed.includes(`train:${k}:${n}`) && <span aria-label="クリア済み"> ✓</span>}</button>)}</div>}</section>; })}</div></div></Shell>;
}
export function TrainPlay() { const { game = '', level = '' } = useParams(); return <TrainRun key={`${game}/${level}`} game={game} level={level} />; }
function TrainRun({ game, level }: { game: string; level: string }) {
  const g = GAMES[game], n = Number(level), s = useSave(), go = useNavigate(), [k, setK] = useState(0), seed = useMemo(() => newSeed() + k, [k]), t0 = useRef(performance.now()), [gains, setGains] = useState<Gain[] | null>(null);
  useEffect(() => { if (g) bgm(g.area); }, [g]);
  if (!g || !g.levels.some(([x]) => x === n) || !areaOpen(s, g.area)) return <Navigate to="/training" replace />;
  return <Shell title={`${g.name}：${g.levels.find(([x]) => x === n)![1]}`} back="/training" nav={false} scene={g.area}><div style={{ ['--area' as string]: AREA[g.area].color }}>{gains ? <div className="stack"><h2 className="gold">訓練おわり</h2><div className="panel"><GainList gains={gains} /></div><Btn kind="main" wide onClick={() => { t0.current = performance.now(); setK(k + 1); setGains(null); }}>もう一度やる</Btn><Btn wide onClick={() => go('/training')}>ほかの訓練を選ぶ</Btn></div> : <Suspense fallback={<p className="muted center">装置を起動しています…</p>}><g.C key={k} level={n} seed={seed} onSolve={() => { const o = act().run((x) => trainMini(x, g.area, performance.now() - t0.current, `train:${game}:${n}`)); setGains(o!.gains); }} /></Suspense>}</div></Shell>;
}
export function Guide() {
  return <Shell title="遊び方" back="/menu"><div className="stack" style={{ gap: 24 }}>
    <section className="stack tight"><h2>戦い方</h2><p>3枚のカードから1枚選び、問題に正解すると効果が出ます。むずかしい問題ほど、効果が大きくなります。</p><ul className="stack tight"><li><b>攻撃</b>　障害を直します。相手の弱点の分野なら1.4倍です。</li><li><b>ガード</b>　次の相手の行動を軽くします。</li><li><b>修復</b>　体力を戻します。余った分はガードになります。</li></ul><p>相手が次に何をするかは、いつも画面に出ています。大技の前にガードを重ねるのがコツです。</p></section>
    <section className="stack tight"><h2>まちがえたとき</h2><p>1回目のまちがいでは、答えを見せずにヒントを出します。2回目で正解しても、半分の効果があります。体力が0になっても、その場で再起動できます。</p></section>
    <section className="stack tight"><h2>EPとアビリティ</h2><p>正解するとEPが1たまります。エリアのボスを修復すると覚えるアビリティは、EPを使って出します。</p></section>
    <section className="stack tight"><h2>復習のしくみ</h2><p>解いた問題は、当日・1日・3日・7日・14日・30日と間隔をあけて「再発した障害」として戻ってきます。忘れかけたころに思い出すほど、長く覚えていられます。</p></section>
    <section className="stack tight"><h2>言葉の意味</h2><p>点線のついた言葉は、押すと意味が出ます。開いた用語は図鑑に集まります。</p></section>
    <section className="stack tight"><h2>キーボード</h2><p>1〜4：選択肢を選ぶ　／　h：ヒント　／　n：次へ　／　Esc：閉じる</p></section>
    <section className="stack tight"><h2>試験について</h2><p>{EXAM.notice}</p><p><a href={EXAM.officialUrl} target="_blank" rel="noreferrer">IPA 情報処理技術者試験（公式サイト）</a></p></section>
  </div></Shell>;
}
export function Settings() {
  const s = useSave(), exists = useGame((x) => x.exists), go = useNavigate(), v = s.settings, set = (p: Partial<S>) => act().settings(p), file = useRef<HTMLInputElement>(null), [imp, setImp] = useState<Save | null>(null), [err, setErr] = useState(''), [wipe, setWipe] = useState(0);
  const exp = () => { const u = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `code-quest-save-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); act().set((x) => ({ ...x, lastExport: Date.now() })); act().say('セーブデータを書き出しました。'); };
  const read = async (f?: File) => { setErr(''); if (!f) return; try { if (f.size > 8e6) throw new SaveError('ファイルが大きすぎます。CODE QUEST のセーブデータか確かめてください。'); let j: unknown; try { j = JSON.parse(await f.text()); } catch { throw new SaveError('ファイルを読み取れません。壊れているか、JSON形式ではありません。'); } setImp(loadSave(j)); } catch (e) { setErr(e instanceof SaveError ? e.message : '読み込めませんでした。'); } if (file.current) file.current.value = ''; };
  const Opt = <K extends keyof S>({ k, opts, label }: { k: K; opts: [S[K], string][]; label: string }) => <div className="stack tight"><span>{label}</span><div className="palette" role="group" aria-label={label}>{opts.map(([o, n]) => <button key={String(o)} type="button" className="chip" aria-pressed={v[k] === o} onClick={() => { set({ [k]: o } as Partial<S>); se('tap'); }}>{n}</button>)}</div></div>;
  return <Shell title="設定" back={exists ? '/menu' : '/'} nav={exists}><div className="stack" style={{ gap: 28 }}>
    <section className="stack"><h2>音</h2><Btn icon={v.mute ? 'mute' : 'sound'} on={!v.mute} aria-pressed={!v.mute} onClick={() => { initAudio(); set({ mute: !v.mute }); }}>{v.mute ? '音は消えています' : '音が鳴ります'}</Btn><label className="stack tight"><span>音楽の大きさ</span><input type="range" min={0} max={1} step={0.05} value={v.bgm} onChange={(e) => set({ bgm: Number(e.target.value) })} /></label><label className="stack tight"><span>効果音の大きさ</span><input type="range" min={0} max={1} step={0.05} value={v.se} onChange={(e) => set({ se: Number(e.target.value) })} onPointerUp={() => se('ok')} /></label></section>
    <section className="stack"><h2>表示</h2><Opt k="fontScale" label="文字の大きさ" opts={[[0.9375, '小さめ'], [1, '標準'], [1.125, '大きめ'], [1.25, '特大']]} /><Opt k="motion" label="動き" opts={[['auto', '端末に合わせる'], ['full', 'あり'], ['less', '控えめ']]} /><Opt k="sqlMode" label="SQLの書き方" opts={[['block', '札を並べる'], ['type', '自分で打つ']]} /></section>
    <section className="stack"><h2>学習</h2><Opt k="goalMin" label="1日の目標" opts={[[5, '5分'], [10, '10分'], [20, '20分'], [30, '30分'], [60, '60分']]} /><label className="stack tight"><span>試験日</span><input type="date" value={v.examDate} onChange={(e) => set({ examDate: e.target.value })} /></label></section>
    <section className="stack"><h2>セーブデータ</h2><p>進み具合は、このブラウザの中に自動で保存されます。ブラウザのデータを消したり、別の端末で開いたりすると、続きからは遊べません。ときどき書き出して保管してください。</p>{s.lastExport > 0 && <p className="small muted">最後に書き出した日：{new Date(s.lastExport).toLocaleDateString('ja-JP')}</p>}{exists && <Btn onClick={exp}>セーブデータを書き出す</Btn>}<input ref={file} type="file" accept="application/json,.json" className="sr" tabIndex={-1} aria-label="セーブデータのファイル" onChange={(e) => void read(e.target.files?.[0])} /><Btn onClick={() => file.current?.click()}>セーブデータを読み込む</Btn>{err && <p className="hint" role="alert" style={{ borderColor: 'var(--danger)', background: '#3d1e34' }}>{err}</p>}{exists && <Btn kind="warn" onClick={() => setWipe(1)}>すべて消してはじめに戻る</Btn>}</section>
    <section className="stack tight small muted"><h2>このゲームについて</h2><p>問題・物語・絵・音楽は、すべてこのゲームのために作ったものです。IPA（情報処理推進機構）とは関係のない、非公式の学習ゲームです。</p><p>書体：DotGothic16、BIZ UDPGothic（SIL Open Font License 1.1）。<a href="./licenses/DotGothic16-OFL.txt" target="_blank" rel="noreferrer">DotGothic16のライセンス</a>　<a href="./licenses/BIZUDPGothic-OFL.txt" target="_blank" rel="noreferrer">BIZ UDPGothicのライセンス</a></p></section></div>
    {imp && <Confirm title="このデータを読み込みますか？" body={`${imp.player.name}　レベル${levelFromXp(imp.player.xp).level}　復旧した場所 ${AREAS.filter((a) => imp.stages[`${a.id}-7`]?.clears).length}/12。${exists ? 'いまのセーブデータは置き換わります。' : ''}`} yes="読み込む" onNo={() => setImp(null)} onYes={() => { act().replace(imp); setImp(null); act().say('セーブデータを読み込みました。'); go('/home'); }} />}
    {wipe === 1 && <Confirm title="本当に消しますか？" body={`${s.player.name}（レベル${levelFromXp(s.player.xp).level}）の記録がすべて消えます。書き出していない場合、元には戻せません。`} yes="すべて消す" onNo={() => setWipe(0)} onYes={async () => { setWipe(0); await act().erase(); go('/'); }} />}
  </Shell>;
}
export function NotFound() { const go = useNavigate(); return <div className="fx" style={{ position: 'static', minHeight: '100dvh', background: 'none' }}><Sprite id="droppkt" h={110} /><h1>この道は途切れています</h1><Btn kind="main" onClick={() => go('/home')}>拠点に戻る</Btn></div>; }
