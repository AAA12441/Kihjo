/** 小さなネットワークのシミュレータ。届かないときは「どこで・なぜ」止まったかを返す。 */
export interface NetNode { id: string; kind: 'pc' | 'server' | 'switch' | 'router' | 'dns'; name: string; x: number; y: number; ip?: string; mask?: number; gw?: string; dns?: string; host?: string; ports?: number[]; ifs?: { ip: string; mask: number; to: string }[]; allow?: number[] }
export interface Field { node: string; key: 'ip' | 'mask' | 'gw' | 'dns'; label: string; options: (string | number)[] }
export interface NetTest { from: string; to: string; port: number; label: string; want: boolean }
export interface NetLevel { title: string; story: string; nodes: NetNode[]; links: [string, string][]; free?: [string, string][]; needCables?: number; fields: Field[]; fw?: { node: string; ports: { p: number; label: string }[] }; tests: NetTest[]; hint: string[]; solution: { set: Record<string, string | number>; cables?: [string, string][]; allow?: number[] } }
export interface NetCfg { set: Record<string, string | number>; cables: [string, string][]; allow: number[] }
export interface Hop { at: string; msg: string }
export interface NetResult { ok: boolean; hops: Hop[]; stop?: string; reason?: string }

export const ip2n = (s: string) => s.split('.').reduce((n, x) => n * 256 + Number(x), 0) >>> 0;
export const same = (a: string, b: string, m: number) => { const k = m === 0 ? 0 : (0xffffffff << (32 - m)) >>> 0; return ((ip2n(a) & k) >>> 0) === ((ip2n(b) & k) >>> 0); };
const key = (a: string, b: string) => [a, b].sort().join('~');

export function build(l: NetLevel, c: NetCfg) {
  const nodes = l.nodes.map((n) => { const m: NetNode = { ...n }; for (const f of l.fields) if (f.node === n.id) { const v = c.set[`${n.id}.${f.key}`]; if (v !== undefined && v !== '') Object.assign(m, { [f.key]: v }); else delete m[f.key]; } if (l.fw?.node === n.id) m.allow = c.allow; return m; });
  const links = [...l.links, ...c.cables];
  const by = new Map(nodes.map((n) => [n.id, n]));
  /** スイッチだけを経由する同一LAN内の経路 */
  const l2 = (from: string, first: string | null, goal: (n: NetNode, prev: string) => boolean): string[] | null => {
    const q: string[][] = first ? [[from, first]] : links.filter((e) => e.includes(from)).map((e) => [from, e[0] === from ? e[1] : e[0]]);
    const seen = new Set([from]);
    while (q.length) { const p = q.shift()!, cur = p[p.length - 1], n = by.get(cur)!; if (goal(n, p[p.length - 2])) return p; if (seen.has(cur) || n.kind !== 'switch') continue; seen.add(cur); for (const e of links) if (e.includes(cur)) { const o = e[0] === cur ? e[1] : e[0]; if (!seen.has(o)) q.push([...p, o]); } }
    return null;
  };
  const hasLink = (a: string, b: string) => links.some((e) => key(...e) === key(a, b));
  const oneWay = (src: NetNode, dstIp: string, port: number | null): NetResult => {
    const hops: Hop[] = [{ at: src.id, msg: `${src.name}が ${dstIp} あてに送る` }];
    const fail = (stop: string, reason: string): NetResult => ({ ok: false, hops, stop, reason });
    if (!src.ip || !src.mask) return fail(src.id, `${src.name}にIPアドレスが設定されていません。`);
    if (!links.some((e) => e.includes(src.id))) return fail(src.id, `${src.name}にケーブルがつながっていません。`);
    if (same(src.ip, dstIp, src.mask)) {
      const p = l2(src.id, null, (n) => n.ip === dstIp);
      if (!p) return fail(src.id, `${src.name}は「同じネットワークの相手」と判断して直接探しましたが、${dstIp} は見つかりません。`);
      p.slice(1).forEach((id) => hops.push({ at: id, msg: by.get(id)!.kind === 'switch' ? 'スイッチがMACアドレスを見て中継' : `${by.get(id)!.name}に到着` }));
      return { ok: true, hops };
    }
    if (!src.gw) return fail(src.id, `${dstIp} は別のネットワークです。デフォルトゲートウェイがないので、出口が分かりません。`);
    if (!same(src.ip, src.gw, src.mask)) return fail(src.id, `ゲートウェイ ${src.gw} が、${src.name}と同じネットワークにありません。`);
    const p = l2(src.id, null, (n, prev) => n.kind === 'router' && !!n.ifs?.some((i) => i.ip === src.gw && i.to === prev));
    if (!p) return fail(src.id, `ゲートウェイ ${src.gw} が見つかりません。ルータのアドレスと合っているか確かめましょう。`);
    p.slice(1).forEach((id) => hops.push({ at: id, msg: by.get(id)!.kind === 'switch' ? 'スイッチが中継' : `${by.get(id)!.name}が受け取り、行き先を調べる` }));
    const r = by.get(p[p.length - 1])!;
    if (port !== null && r.allow && !r.allow.includes(port)) return fail(r.id, `${r.name}の規則で、ポート${port}の通信が止められました。`);
    const out = r.ifs!.find((i) => same(i.ip, dstIp, i.mask));
    if (!out) return fail(r.id, `${r.name}は、${dstIp} への道を知りません。`);
    if (!hasLink(r.id, out.to)) return fail(r.id, `${r.name}の先のケーブルがつながっていません。`);
    const p2 = l2(r.id, out.to, (n) => n.ip === dstIp);
    if (!p2) return fail(r.id, `${r.name}の先に、${dstIp} の機器が見つかりません。`);
    p2.slice(1).forEach((id) => hops.push({ at: id, msg: by.get(id)!.kind === 'switch' ? 'スイッチが中継' : `${by.get(id)!.name}に到着` }));
    return { ok: true, hops };
  };
  const roundTrip = (src: NetNode, dstIp: string, port: number): NetResult => {
    const go = oneWay(src, dstIp, port); if (!go.ok) return go;
    const dst = nodes.find((n) => n.ip === dstIp)!;
    if (dst.ports && !dst.ports.includes(port)) return { ...go, ok: false, stop: dst.id, reason: `${dst.name}は、ポート${port}で待ち受けていません。` };
    const back = oneWay(dst, src.ip!, null);
    if (!back.ok) return { ok: false, hops: go.hops, stop: back.stop, reason: `行きは届きましたが、返事が戻れません。${back.reason}` };
    return { ok: true, hops: [...go.hops, { at: dst.id, msg: `${dst.name}が返事を送る` }, ...back.hops.slice(1)] };
  };
  const send = (t: NetTest): NetResult => {
    const src = by.get(t.from)!; let ip = t.to; const pre: Hop[] = [];
    if (!/^\d+\./.test(t.to)) {
      if (!src.dns) return { ok: false, hops: [{ at: src.id, msg: `「${t.to}」のアドレスを調べたい` }], stop: src.id, reason: 'DNSサーバが設定されていないので、名前をIPアドレスに変えられません。' };
      const d = nodes.find((n) => n.ip === src.dns);
      const r = roundTrip(src, src.dns, 53);
      if (!r.ok) return { ...r, reason: `名前を調べる段階で失敗しました。${r.reason}` };
      if (d?.kind !== 'dns') return { ...r, ok: false, stop: d?.id, reason: `名前を調べる段階で失敗しました。${src.dns} はDNSサーバではありません。` };
      pre.push(...r.hops.map((h, i) => (i === 0 ? { ...h, msg: `DNSサーバに「${t.to}」を尋ねる` } : h)));
      ip = nodes.find((n) => n.host === t.to)?.ip ?? '';
      if (!ip) return { ok: false, hops: pre, stop: d.id, reason: 'その名前は登録されていません。' };
    }
    const r = roundTrip(src, ip, t.port);
    return { ...r, hops: [...pre, ...r.hops] };
  };
  return { nodes, links, send };
}
export const startCfg = (l: NetLevel): NetCfg => ({ set: Object.fromEntries(l.fields.map((f) => { const n = l.nodes.find((x) => x.id === f.node)!; return [`${f.node}.${f.key}`, (n[f.key] as string | number | undefined) ?? '']; })), cables: [], allow: l.fw ? [...(l.nodes.find((n) => n.id === l.fw!.node)!.allow ?? [])] : [] });
export const netSolved = (l: NetLevel, c: NetCfg) => { const b = build(l, c); return l.tests.every((t) => b.send(t).ok === t.want); };

export const NET_LEVELS: Record<number, NetLevel> = {
  1: { title: 'はじめての配達', story: '小屋Aから小屋Bへ手紙を送る。ケーブルをつなぎ、同じネットワークのIPアドレスを設定しよう。',
    nodes: [{ id: 'a', kind: 'pc', name: '小屋A', x: 15, y: 70, ip: '192.168.1.10', mask: 24 }, { id: 's', kind: 'switch', name: 'スイッチ', x: 50, y: 35 }, { id: 'b', kind: 'pc', name: '小屋B', x: 85, y: 70, ip: '192.168.9.20', mask: 24 }],
    links: [['a', 's']], free: [['s', 'b'], ['a', 'b']], needCables: 1, fields: [{ node: 'b', key: 'ip', label: 'IPアドレス', options: ['192.168.9.20', '192.168.1.20', '10.0.0.20', '192.168.1.10'] }],
    tests: [{ from: 'a', to: '192.168.1.20', port: 80, label: '小屋A → 192.168.1.20（小屋B）', want: true }],
    hint: ['小屋Bには、まだケーブルがつながっていません。', 'マスクが/24なので、先頭の3つの数がそろえば同じネットワークです。', '小屋Bは 192.168.1.20 にします。小屋Aと同じ番号は使えません。'], solution: { set: { 'b.ip': '192.168.1.20' }, cables: [['s', 'b']] } },
  3: { title: '港をこえて', story: '東の島のサーバに届かない。別の島へ出す便りは、港（ルータ）に預ける必要がある。',
    nodes: [{ id: 'a', kind: 'pc', name: '配達所', x: 12, y: 72, ip: '192.168.1.10', mask: 24 }, { id: 's1', kind: 'switch', name: '西スイッチ', x: 28, y: 35 }, { id: 'r', kind: 'router', name: '港ルータ', x: 50, y: 62, ifs: [{ ip: '192.168.1.1', mask: 24, to: 's1' }, { ip: '192.168.2.1', mask: 24, to: 's2' }] }, { id: 's2', kind: 'switch', name: '東スイッチ', x: 72, y: 35 }, { id: 'b', kind: 'server', name: '東サーバ', x: 88, y: 72, ip: '192.168.2.50', mask: 24, gw: '192.168.1.1', ports: [80] }],
    links: [['a', 's1'], ['s1', 'r'], ['r', 's2'], ['s2', 'b']], fields: [{ node: 'a', key: 'gw', label: 'デフォルトゲートウェイ', options: ['192.168.2.1', '192.168.1.1', '192.168.2.50'] }, { node: 'b', key: 'gw', label: 'デフォルトゲートウェイ', options: ['192.168.1.1', '192.168.2.1', '192.168.1.10'] }],
    tests: [{ from: 'a', to: '192.168.2.50', port: 80, label: '配達所 → 192.168.2.50（HTTP）', want: true }],
    hint: ['ゲートウェイは、自分と同じネットワークにある、ルータのアドレスです。', '配達所の出口は 192.168.1.1 です。', '行きだけでなく、返事の出口も必要です。東サーバの出口は 192.168.2.1 です。'], solution: { set: { 'a.gw': '192.168.1.1', 'b.gw': '192.168.2.1' } } },
  4: { title: '名前の灯台', story: '「IPアドレスなら届くのに、名前だと届かない」という報告。どの設定が原因だろう。',
    nodes: [{ id: 'a', kind: 'pc', name: '見張り台', x: 12, y: 72, ip: '10.0.1.10', mask: 24, gw: '10.0.1.1', dns: '10.0.2.80' }, { id: 's1', kind: 'switch', name: '島内スイッチ', x: 30, y: 35 }, { id: 'r', kind: 'router', name: '港ルータ', x: 50, y: 65, ifs: [{ ip: '10.0.1.1', mask: 24, to: 's1' }, { ip: '10.0.2.1', mask: 24, to: 's2' }] }, { id: 's2', kind: 'switch', name: '沖スイッチ', x: 68, y: 35 }, { id: 'd', kind: 'dns', name: '名前の灯台', x: 90, y: 22, ip: '10.0.2.53', mask: 24, gw: '10.0.2.1', ports: [53] }, { id: 'w', kind: 'server', name: '便りの館', x: 88, y: 75, ip: '10.0.2.80', mask: 24, gw: '10.0.2.1', host: 'tayori.example', ports: [80, 443] }],
    links: [['a', 's1'], ['s1', 'r'], ['r', 's2'], ['s2', 'd'], ['s2', 'w']], fields: [{ node: 'a', key: 'gw', label: 'デフォルトゲートウェイ', options: ['10.0.1.1', '10.0.2.1'] }, { node: 'a', key: 'dns', label: 'DNSサーバ', options: ['10.0.2.80', '10.0.1.1', '10.0.2.53'] }],
    tests: [{ from: 'a', to: '10.0.2.80', port: 443, label: '見張り台 → 10.0.2.80（HTTPS）', want: true }, { from: 'a', to: 'tayori.example', port: 443, label: '見張り台 → tayori.example（HTTPS）', want: true }],
    hint: ['IPアドレスで届くなら、道もサーバも正常です。', '名前を番号に変えるのはDNSです。見張り台のDNS設定を見ましょう。', '名前の灯台のアドレスは 10.0.2.53 です。'], solution: { set: { 'a.gw': '10.0.1.1', 'a.dns': '10.0.2.53' } } },
  5: { title: '総合復旧', story: '停止処理デーモンが設定を書き換えた。小さく区切られたネットワーク（/26）を、元どおりにつなぎ直す。',
    nodes: [{ id: 'a', kind: 'pc', name: '復旧端末', x: 12, y: 72, ip: '172.16.0.140', mask: 26, gw: '172.16.0.65', dns: '172.16.0.10' }, { id: 's1', kind: 'switch', name: '内側スイッチ', x: 30, y: 35 }, { id: 'r', kind: 'router', name: '中枢ルータ', x: 50, y: 65, ifs: [{ ip: '172.16.0.65', mask: 26, to: 's1' }, { ip: '172.16.0.1', mask: 26, to: 's2' }] }, { id: 's2', kind: 'switch', name: '中枢スイッチ', x: 68, y: 35 }, { id: 'd', kind: 'dns', name: 'DNS', x: 90, y: 22, ip: '172.16.0.10', mask: 26, gw: '172.16.0.1', ports: [53] }, { id: 'w', kind: 'server', name: '世界の核', x: 88, y: 75, ip: '172.16.0.20', mask: 26, gw: '172.16.0.65', host: 'core.world', ports: [443] }],
    links: [['a', 's1'], ['s1', 'r'], ['r', 's2'], ['s2', 'd'], ['s2', 'w']], fields: [{ node: 'a', key: 'ip', label: 'IPアドレス', options: ['172.16.0.140', '172.16.0.100', '172.16.0.30', '172.16.0.127'] }, { node: 'w', key: 'gw', label: 'デフォルトゲートウェイ', options: ['172.16.0.65', '172.16.0.1', '172.16.0.10'] }],
    tests: [{ from: 'a', to: 'core.world', port: 443, label: '復旧端末 → core.world（HTTPS）', want: true }],
    hint: ['/26は64個ごとの区切りです。0〜63、64〜127、128〜191…と分かれます。', '復旧端末の出口は 172.16.0.65。同じ区切り（65〜126）のアドレスが必要です。127はブロードキャストアドレスなので使えません。', '世界の核の出口は、同じ区切りにある 172.16.0.1 です。'], solution: { set: { 'a.ip': '172.16.0.100', 'w.gw': '172.16.0.1' } } },
  6: { title: '閉ざされた港', story: '港の門番（ファイアウォール）が全部止めている。名前の問い合わせと、暗号化されたWebだけを通そう。',
    nodes: [{ id: 'a', kind: 'pc', name: '船着き場', x: 12, y: 72, ip: '10.1.0.10', mask: 24, gw: '10.1.0.1', dns: '10.2.0.53' }, { id: 's1', kind: 'switch', name: '内海スイッチ', x: 30, y: 35 }, { id: 'r', kind: 'router', name: '門番', x: 50, y: 65, ifs: [{ ip: '10.1.0.1', mask: 24, to: 's1' }, { ip: '10.2.0.1', mask: 24, to: 's2' }], allow: [] }, { id: 's2', kind: 'switch', name: '外海スイッチ', x: 68, y: 35 }, { id: 'd', kind: 'dns', name: 'DNS', x: 90, y: 22, ip: '10.2.0.53', mask: 24, gw: '10.2.0.1', ports: [53] }, { id: 'w', kind: 'server', name: '交易所', x: 88, y: 75, ip: '10.2.0.80', mask: 24, gw: '10.2.0.1', host: 'koeki.example', ports: [80, 443, 22] }],
    links: [['a', 's1'], ['s1', 'r'], ['r', 's2'], ['s2', 'd'], ['s2', 'w']], fields: [], fw: { node: 'r', ports: [{ p: 22, label: 'TCP 22（SSH・遠隔操作）' }, { p: 53, label: 'UDP 53（DNS・名前の問い合わせ）' }, { p: 80, label: 'TCP 80（HTTP・暗号化なし）' }, { p: 443, label: 'TCP 443（HTTPS・暗号化あり）' }] },
    tests: [{ from: 'a', to: 'koeki.example', port: 443, label: 'koeki.example にHTTPSで届く', want: true }, { from: 'a', to: '10.2.0.80', port: 80, label: '暗号化なしのHTTPは止まる', want: false }, { from: 'a', to: '10.2.0.80', port: 22, label: '遠隔操作のSSHは止まる', want: false }],
    hint: ['名前で届けるには、先にDNSへの問い合わせが通る必要があります。', 'HTTPSは443番、DNSは53番です。', '必要なものだけを許可し、残りは止めたままにします。'], solution: { set: {}, allow: [53, 443] } },
};
