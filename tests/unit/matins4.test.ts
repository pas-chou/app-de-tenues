import { test } from 'vitest';
import { mornings } from './style-outils';
test('288 matins tirés au hasard, partie 4 sur 4', () => mornings(3), 60_000);
