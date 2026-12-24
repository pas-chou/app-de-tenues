import { test } from 'vitest';
import { mornings } from './style-outils';
test('288 matins tirés au hasard, partie 3 sur 4', () => mornings(2), 60_000);
