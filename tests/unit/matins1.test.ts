import { test } from 'vitest';
import { mornings } from './style-outils';
test('288 matins tirés au hasard, partie 1 sur 4', () => mornings(0), 60_000);
