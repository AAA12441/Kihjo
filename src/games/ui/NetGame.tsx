import { useMemo, useState } from 'react';
import { NET_LEVELS, build, startCfg, type NetCfg, type NetResult } from '../logic/net';
import { se } from '../../audio/audio';
import { Btn, Icon, motionOff } from '../../ui/bits';
import { MiniFrame, useMini, useTicker, type MiniProps } from './mini';

const IC = { pc: 'memo', server: 'gear', switch: 'repair', router: 'compass', dns: 'lantern', dhcp: 'key' } as const;
const KN = { pc: '端末', server: 'サーバ', switch: 'スイッチ', router: 'ルータ', dns: 'DNSサーバ', dhcp: 'DHCPサーバ' };
export default function NetGame({ level, onSolve }: MiniProps) {
  const L = NET_LEVELS[level], m = useMini(), [cfg, setCfg] = useState<NetCfg>(() => startCfg(L)), net = useMemo(() => build(L, cfg), [L, cfg]);
  const [sel, setSel] = useState(L.fields[0]?.node ?? L.fw?.node ?? L.nodes[0].id), [run, setRun] = useState<{ i: number; rs: NetResult[]; h: number } | null>(null), [res, setRes] = useState<(NetResult | null)[]>([]);
  const node = net.nodes.find((n) => n.id === sel)!, pos = (id: string) => L.nodes.find((n) => n.id === id)!, r = run?.rs[run.i], shownStop = run && r && !r.ok && run.h >= r.hops.length - 1 ? r.stop : undefined;
  const upd = (c: NetCfg) => { setCfg(c); setRun(null); setRes([]); m.clear(); se('toggle'); };
  const good = (i: number, x: NetResult) => x.ok === L.tests[i].want;
  const send = () => { m.clear(); setRes([]); setRun({ i: 0, rs: L.tests.map((t) => net.send(t)), h: 0 }); };
  const done = (rs: NetResult[]) => { const b = rs.findIndex((x, i) => !good(i, x)); if (b < 0) m.win(level === 1 ? '同じネットワークの中では、スイッチがMACアドレスを見て届けます。ネットワーク部が同じかどうかは、マスクで決まります。' : level === 2 ? 'DHCPは、IPアドレス、マスク、出口、DNSの設定をまとめて貸し出します。手で決めるときに起こる、番号の重なりを防げます。' : level === 3 ? '別のネットワークへは、デフォルトゲートウェイ（ルータ）に預けます。返事の道も必要です。' : level === 4 ? '「IPアドレスなら届くが、名前だと届かない」なら、疑うのはDNSです。切り分けの基本です。' : level === 6 ? '必要な通信だけを許可し、残りは止める。これがファイアウォールの基本方針です。' : '/26では、アドレスが64個ずつに区切られます。区切りをまたぐときは、ルータが必要です。'); else m.fail(L.tests[b].want ? `「${L.tests[b].label}」が届きません。${rs[b].reason}` : `「${L.tests[b].label}」はずが、通ってしまいました。許可する通信を減らしましょう。`); };
  const step = () => { if (!run || !r) return; if (run.h < r.hops.length - 1) { setRun({ ...run, h: run.h + 1 }); return; } const n = [...res]; n[run.i] = r; setRes(n); if (!good(run.i, r) || run.i === run.rs.length - 1) { const rs = run.rs; setRun({ ...run, h: 99 }); setPlaying(false); done(rs); } else setRun({ ...run, i: run.i + 1, h: 0 }); };
  const [playing, setPlaying] = useState(false); useTicker(playing, motionOff() ? 60 : 480, step);
  const hop = r?.hops[Math.min(run!.h, r.hops.length - 1)], pk = hop && pos(hop.at);
  return <MiniFrame m={m} story={L.story} hint={L.hint} onSolve={onSolve}>
    <div className="net"><svg className="w" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{net.links.map(([a, b]) => <line key={a + b} x1={pos(a).x} y1={pos(a).y} x2={pos(b).x} y2={pos(b).y} stroke="#4f93cf" strokeWidth="4" vectorEffect="non-scaling-stroke" />)}{(L.free ?? []).filter((f) => !cfg.cables.some((c) => c.join() === f.join())).map(([a, b]) => <line key={a + b} x1={pos(a).x} y1={pos(a).y} x2={pos(b).x} y2={pos(b).y} stroke="#4a5d96" strokeWidth="2" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />)}</svg>
      {net.nodes.map((n) => <button key={n.id} type="button" className={`nd ${sel === n.id ? 'sel' : ''} ${shownStop === n.id ? 'stop' : ''}`} style={{ left: `${Math.min(87, Math.max(13, n.x))}%`, top: `${n.y}%` }} onClick={() => { se('tap'); setSel(n.id); }}><Icon n={IC[n.kind]} />{n.name}{shownStop === n.id && <span>ここで停止</span>}</button>)}
      {pk && playing && <span className="pkt" style={{ left: `${Math.min(87, Math.max(13, pk.x))}%`, top: `${pk.y}%` }} />}</div>
    {run && hop && <p className="hint" style={{ borderColor: 'var(--cyan)', background: '#12305a' }} role="status">{hop.msg}{shownStop && r!.reason && <><br /><b>{r!.reason}</b></>}</p>}
    <div className="panel stack" style={{ gap: 10 }}><h3>{node.name}<span className="small muted">　{KN[node.kind]}</span></h3>
      <dl className="kv num">{node.ip && <><dt>IPアドレス</dt><dd>{node.ip}{node.mask ? ` /${node.mask}` : ''}</dd></>}{node.gw && <><dt>ゲートウェイ</dt><dd>{node.gw}</dd></>}{node.dns && <><dt>DNSサーバ</dt><dd>{node.dns}</dd></>}{node.host && <><dt>名前</dt><dd>{node.host}</dd></>}{node.ifs?.map((f) => <div key={f.ip} style={{ display: 'contents' }}><dt>{pos(f.to).name}側</dt><dd>{f.ip} /{f.mask}</dd></div>)}{node.kind === 'switch' && <><dt>役割</dt><dd>同じネットワークの中で中継する</dd></>}</dl>
      {L.fields.filter((f) => f.node === sel).map((f) => <div key={f.key} className="stack tight"><span className="small">{f.label}を選ぶ</span><div className="palette">{f.options.map((o) => <button key={o} type="button" className="chip num" aria-pressed={cfg.set[`${f.node}.${f.key}`] === o} onClick={() => upd({ ...cfg, set: { ...cfg.set, [`${f.node}.${f.key}`]: o } })}>{o}</button>)}</div></div>)}
      {L.fw && L.fw.node === sel && <div className="stack tight"><span className="small">通してよい通信</span>{L.fw.ports.map((p) => { const on = cfg.allow.includes(p.p); return <button key={p.p} type="button" className="chip" style={{ textAlign: 'left' }} aria-pressed={on} onClick={() => upd({ ...cfg, allow: on ? cfg.allow.filter((x) => x !== p.p) : [...cfg.allow, p.p] })}>{on ? '許可' : '拒否'}　{p.label}</button>; })}</div>}
      {!L.fields.some((f) => f.node === sel) && L.fw?.node !== sel && <p className="small muted">この機器は変更できません。{L.fields.length > 0 && `変更できるのは：${[...new Set(L.fields.map((f) => pos(f.node).name))].join('、')}`}</p>}</div>
    {L.free && <div className="stack tight"><span className="small">ケーブル（{L.needCables}本使えます）</span><div className="palette">{L.free.map((f) => { const on = cfg.cables.some((c) => c.join() === f.join()); return <button key={f.join()} type="button" className="chip" aria-pressed={on} onClick={() => upd({ ...cfg, cables: on ? cfg.cables.filter((c) => c.join() !== f.join()) : [f, ...cfg.cables].slice(0, L.needCables) })}>{pos(f[0]).name} ― {pos(f[1]).name}</button>; })}</div></div>}
    <ul className="stack tight">{L.tests.map((t, i) => <li key={i} className="row"><span className="tag" style={{ background: res[i] ? (good(i, res[i]!) ? 'var(--emerald)' : 'var(--danger)') : undefined, color: res[i] ? '#06231d' : undefined }}>{res[i] ? (good(i, res[i]!) ? '確認' : '要調査') : '未確認'}</span><span className="small">{t.label}</span></li>)}</ul>
    {!m.won && <Btn kind="main" wide icon="play" disabled={playing} onClick={() => { send(); setPlaying(true); }}>送ってみる</Btn>}
  </MiniFrame>;
}
