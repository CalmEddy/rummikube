// Pages uploads dist/ as one artifact. Keep Premium at the root.
import {cpSync} from 'node:fs';
cpSync('free/dist', 'dist/free', {recursive:true});
