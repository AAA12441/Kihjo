import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { guardSave } from './store/store';
import './styles/base.css';
import './styles/play.css';

guardSave();
createRoot(document.getElementById('root')!).render(<App />);
// 新しい版が見つかったら、遊んでいる途中で勝手に切り替えず、ボタンで更新してもらう
const update = registerSW({ onNeedRefresh: () => dispatchEvent(new CustomEvent('cq-update', { detail: () => void update(true) })) });
