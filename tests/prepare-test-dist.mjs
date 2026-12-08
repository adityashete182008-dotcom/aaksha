import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('.test-dist');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2));
