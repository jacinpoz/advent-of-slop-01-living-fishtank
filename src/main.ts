// The page starts here: build the tank, stock it with a few starter fish,
// and wire up the UI for adding more from drawings.

import { Tank } from './tank';
import { starterSprites } from './sprites';
import { setupUi } from './ui';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const tank = new Tank(app);
for (const sprite of starterSprites()) tank.addFish(sprite);
setupUi(tank, app);
