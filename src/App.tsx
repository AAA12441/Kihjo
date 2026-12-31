import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { act, useGame } from './store/store';
import { rollDay } from './store/actions';
import { initAudio } from './audio/audio';
import { Overlays } from './ui/Fx';
import { MemoLayer } from './ui/Memo';
import { Btn } from './ui/bits';
import { Create, Title } from './screens/Start';
import Home from './screens/Home';
import Stage from './screens/Stage';

const w = lazy(() => import('./screens/World').then((m) => ({ default: m.WorldMap }))), Area = lazy(() => import('./screens/World').then((m) => ({ default: m.AreaScreen })));
const Dive = lazy(() => import('./screens/Dive')), Review = lazy(() => import('./screens/Review')), Codex = lazy(() => import('./screens/Codex')), Record = lazy(() => import('./screens/Record'));
const H = () => import('./screens/Hero'), Char = lazy(() => H().then((m) => ({ default: m.Character }))), Skills = lazy(() => H().then((m) => ({ default: m.Skills }))), Shop = lazy(() => H().then((m) => ({ default: m.Shop }))), Ach = lazy(() => H().then((m) => ({ default: m.Achievements })));
const E = () => import('./screens/Exam'), ExamTop = lazy(() => E().then((m) => ({ default: m.ExamTop }))), ExamRun = lazy(() => E().then((m) => ({ default: m.ExamRunScreen }))), ExamResult = lazy(() => E().then((m) => ({ default: m.ExamResult })));
const M = () => import('./screens/More'), Menu = lazy(() => M().then((m) => ({ default: m.Menu }))), Training = lazy(() => M().then((m) => ({ default: m.Training }))), TrainPlay = lazy(() => M().then((m) => ({ default: m.TrainPlay }))), Guide = lazy(() => M().then((m) => ({ default: m.Guide }))), Settings = lazy(() => M().then((m) => ({ default: m.Settings }))), NotFound = lazy(() => M().then((m) => ({ default: m.NotFound })));
const World = w;

class Guard extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() { return this.state.err ? <main className="main stack" role="alert" style={{ paddingTop: 60 }}><h1>画面の表示で問題が起きました</h1><p>進み具合は保存されています。読み込み直すと、続きから遊べます。</p><Btn kind="main" onClick={() => { location.hash = '#/'; location.reload(); }}>読み込み直す</Btn><details className="small muted"><summary>くわしい情報</summary>{this.state.err.message}</details></main> : this.props.children; }
}
function NeedSave() { return useGame((s) => s.exists) ? <Outlet /> : <Navigate to="/" replace />; }
function Top() { const { pathname } = useLocation(); useEffect(() => { scrollTo(0, 0); }, [pathname]); return null; }
export function App() {
  const { ready, recovered, save } = useGame(), [upd, setUpd] = useState<(() => void) | null>(null), m = save.settings.motion, f = save.settings.fontScale;
  useEffect(() => { void act().load(); const a = () => initAudio(); addEventListener('pointerdown', a); addEventListener('keydown', a); const u = (e: Event) => setUpd(() => (e as CustomEvent<() => void>).detail); addEventListener('cq-update', u); const v = () => { if (!document.hidden && act().exists) act().set((s) => { const n = rollDay(s); return n === s ? null : n; }); }; document.addEventListener('visibilitychange', v); return () => { removeEventListener('pointerdown', a); removeEventListener('keydown', a); removeEventListener('cq-update', u); document.removeEventListener('visibilitychange', v); }; }, []);
  useEffect(() => { document.documentElement.dataset.motion = m; document.documentElement.style.setProperty('--fs', String(f)); }, [m, f]);
  useEffect(() => { if (recovered) act().say('セーブデータが壊れていたため、控えから復元しました。'); }, [recovered]);
  if (!ready) return <p className="center dot" style={{ paddingTop: '40vh' }}>起動しています…</p>;
  return <Guard><HashRouter><Top /><Suspense fallback={<p className="center dot" style={{ paddingTop: '40vh' }}>読み込んでいます…</p>}><Routes>
    <Route path="/" element={<Title />} /><Route path="/create" element={<Create />} /><Route path="/settings" element={<Settings />} />
    <Route element={<NeedSave />}><Route path="/home" element={<Home />} /><Route path="/map" element={<World />} /><Route path="/area/:id" element={<Area />} /><Route path="/stage/:id" element={<Stage />} /><Route path="/dive" element={<Dive />} /><Route path="/training" element={<Training />} /><Route path="/training/:game/:level" element={<TrainPlay />} /><Route path="/review" element={<Review />} /><Route path="/codex" element={<Codex />} /><Route path="/char" element={<Char />} /><Route path="/skills" element={<Skills />} /><Route path="/shop" element={<Shop />} /><Route path="/ach" element={<Ach />} /><Route path="/record" element={<Record />} /><Route path="/exam" element={<ExamTop />} /><Route path="/exam/run" element={<ExamRun />} /><Route path="/exam/result/:id" element={<ExamResult />} /><Route path="/menu" element={<Menu />} /><Route path="/guide" element={<Guide />} /></Route>
    <Route path="*" element={<NotFound />} /></Routes></Suspense><Overlays /><MemoLayer /></HashRouter>
    {upd && <div className="toast row" role="status">新しい版があります。<Btn sm onClick={upd}>更新する</Btn></div>}</Guard>;
}
