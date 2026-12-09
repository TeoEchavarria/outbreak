import { play } from './bots';
const [level, mode, kill, seed, start] = [Number(process.argv[2] ?? 10), (process.argv[3] ?? 'genes') as 'sin' | 'genes' | 'full', Number(process.argv[4] ?? 0.6), Number(process.argv[5] ?? 1), process.argv[6] ?? 'COL'];
console.log(JSON.stringify(play(level, seed, start, mode, kill, 60)));
