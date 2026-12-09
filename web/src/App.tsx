import GameScreen from './components/GameScreen';
import { AboutScreen, DifficultyScreen, HowTo, LevelsScreen, MainMenu, NameScreen, PickScreen, PlayMenu, ProgressScreen, TypeScreen } from './screens/Menus';
import { useStore } from './store';

export default function App() {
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
