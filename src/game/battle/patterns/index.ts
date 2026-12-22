// 패턴 id는 src/data/bosses.ts가 고른다.
import type { Pattern } from '../engine';
import { bitStream } from './bitStream';
import { graphSearch } from './graphSearch';
import { pipeline } from './pipeline';
import { semicolonRain } from './semicolonRain';
import { sortBars } from './sortBars';
import { stackQueue } from './stackQueue';
import * as final from './final';
import * as year3 from './year3';
import * as year4 from './year4';

export const PATTERNS: Record<string, Pattern> = { semicolonRain, bitStream, stackQueue, pipeline, sortBars, graphSearch, ...year3, ...year4, ...final };
