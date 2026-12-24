import { test } from 'vitest';
import { mornings } from './style-outils';
test('288 matins tirés au hasard, partie 2 sur 4', () => mornings(1), 60_000);
