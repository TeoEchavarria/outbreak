import GameScreen from './components/GameScreen';
import { AboutScreen, DifficultyScreen, HowTo, LevelsScreen, MainMenu, NameScreen, PickScreen, PlayMenu, ProgressScreen, TypeScreen } from './screens/Menus';
import { useEffect } from 'react';
import * as audio from './game/audio';
import { useStore } from './store';
import Feedback from './components/Feedback';

function Screens() {
  useEffect(() => {
    const go = () => audio.unlock();
    window.addEventListener('pointerdown', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
    return () => { window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go); };
  }, []);
  const screen = useStore((s) => s.screen);
  const game = useStore((s) => s.game);
  switch (screen) {
    case 'menu': return <MainMenu />;
    case 'play': return <PlayMenu />;
    case 'levels': return <LevelsScreen />;
    case 'type': return <TypeScreen />;
    case 'difficulty': return <DifficultyScreen />;
    case 'name': return <NameScreen />;
    case 'pick': return <PickScreen />;
    case 'howto': return <HowTo />;
    case 'progress': return <ProgressScreen />;
    case 'about': return <AboutScreen />;
    case 'game': return game ? <GameScreen /> : <MainMenu />;
  }
}

export default function App() {
  return <><Screens /><Feedback /></>;
}
