// Everything that update 2 adds to the screens, in one place, so that main.js only needs a few words: my gym, today's changes, a sore place, a plan made to measure, the short start, warm-up, first weights, the numbers.
import gym from './gym.js';
import adjust from './adjust.js';
import pain from './pain.js';
import weight from './weight.js';
import make from './make.js';
import warm from './warm.js';
import numbers from './numbers.js';
import planview from './planview.js';
import funview from './funview.js';
import about from './about.js';
export default X => {
  const T = {}; T.you = about(X, T); T.gym = gym(X, T); T.adjust = adjust(X, T); T.weight = weight(X, T); T.pain = pain(X, T); T.make = make(X, T); T.warm = warm(X, T); T.numbers = numbers(X, T); T.plan = planview(X, T); T.fun = funview(X, T);
  const P = [T.you, T.gym, T.adjust, T.pain, T.make, T.warm, T.numbers, T.plan, T.fun]; T.views = Object.assign({}, ...P.map(p => p.views)); T.acts = Object.assign({}, ...P.map(p => p.acts)); T.frame = () => T.pain.frame(); T.leave = r => T.warm.leave(r); return T;
};
