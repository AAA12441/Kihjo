import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AREAS } from '../data/areas';
import { AVATARS } from '../art/sprites';
import { levelFromXp } from '../config/balance';
import { clearedAreas } from '../store/actions';
import { act, useGame } from '../store/store';
import { bgm, se } from '../audio/audio';
import { Btn, Confirm, Sprite } from '../ui/bits';
import { Scene } from '../ui/Scene';

export function Title() {
  const { exists, save } = useGame(), go = useNavigate(), [ask, setAsk] = useState(false), done = exists ? clearedAreas(save) : 0, a = AREAS[Math.min(11, done)];
  useEffect(() => { bgm('home'); }, []);
  return <div className="talk" style={{ cursor: 'default', ['--area' as string]: a.color }}><Scene area={a.id} lit={exists ? 0.8 : 0.3} />
    <div style={{ position: 'relative', flex: 1, display: 'grid', placeContent: 'center', textAlign: 'center', gap: 10, padding: '40px 16px 0' }}><h1 className="logo">CODE<br />QUEST</h1><p className="dot" style={{ fontSize: '1.15rem' }}>失われた電脳世界</p></div>
    <div className="who" style={{ justifyContent: 'center', gap: 24 }}><Sprite id={AVATARS[save.player.avatar]} /><Sprite id="bot_pico" /></div>
    <div className="box"><div className="stack" style={{ gap: 10 }}>
      <p className="center" style={{ minHeight: 0 }}>{exists ? `${save.player.name}　レベル${levelFromXp(save.player.xp).level}　復旧した場所 ${done}/12` : '壊れた世界を、基本情報技術者の知識で直していくRPG。'}</p>
      {exists ? <><Btn kind="main" wide icon="play" autoFocus onClick={() => go('/home')}>つづきから</Btn><Btn kind="ghost" onClick={() => setAsk(true)}>はじめから遊ぶ</Btn></> : <><Btn kind="main" wide icon="play" onClick={() => go('/create')}>冒険をはじめる</Btn><Btn kind="ghost" onClick={() => go('/settings')}>セーブデータを読み込む</Btn></>}
    </div></div>
    {ask && <Confirm title="はじめから遊びますか？" body="いまのセーブデータは消えます。残したい場合は、先に設定の「セーブデータを書き出す」で保存してください。" yes="消してはじめる" onNo={() => setAsk(false)} onYes={async () => { await act().erase(); go('/create'); }} />}
  </div>;
}
const LOOK = ['茶髪', '紺髪', '金髪', '紫髪', '銀髪', '黒髪'];
export function Create() {
  const go = useNavigate(), exists = useGame((s) => s.exists), [name, setName] = useState('アサヒ'), [av, setAv] = useState(0), [ask, setAsk] = useState(false);
  const start = () => { act().begin(name.trim() || 'アサヒ', av); go('/stage/binary-1', { replace: true }); };
  return <main className="main stack" style={{ minHeight: '100dvh', alignContent: 'center' }}>
    <h1>あなたはだれ？</h1><p className="muted">あとから、いつでも変えられます。そのまま始めても大丈夫です。</p>
    <div role="radiogroup" aria-label="見た目" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>{AVATARS.map((x, i) => <button key={x} type="button" role="radio" aria-checked={av === i} aria-label={LOOK[i]} className="panel" style={{ border: 0, display: 'grid', placeItems: 'center', padding: 10, ['--bd' as string]: av === i ? 'var(--cyan)' : undefined, background: av === i ? 'var(--raise)' : undefined }} onClick={() => { se('tap'); setAv(i); }}><Sprite id={x} h={92} /></button>)}</div>
    <label className="stack tight"><span>名前（12文字まで）</span><input type="text" maxLength={12} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) (exists ? setAsk(true) : start()); }} /></label>
    <Btn kind="main" wide icon="play" onClick={() => (exists ? setAsk(true) : start())}>この姿で出発する</Btn>
    <Btn kind="ghost" onClick={() => go('/')}>タイトルに戻る</Btn>
    {ask && <Confirm title="新しく始めますか？" body="いまのセーブデータは上書きされます。" yes="新しく始める" onNo={() => setAsk(false)} onYes={start} />}
  </main>;
}
