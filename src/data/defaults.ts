import type { Data, Settings } from '../types';
import { mondayOf } from '../logic/dates';

export function defaultSettings(today: string): Settings {
  return {
    onboarded: false, onboardingStep: 0, styles: [], neverColors: [], neverTypes: [],
    houseNames: { a: 'Maison 1', b: 'Maison 2' }, calendar: null, calendarStart: mondayOf(today), overrides: {},
    currentHouse: 'a', bag: [], city: null, manualWeather: null, weatherCache: null,
    lastBackupAt: null, firstUseAt: Date.now(), backupSnoozedAt: null, photoTipSeen: false,
    trends: 'peu', rulesOff: [], looksTaste: null, trendsOverSeen: false,
  };
}
export const emptyData = (today: string): Data => ({ settings: defaultSettings(today), garments: [], worn: [], votes: [], layouts: [], looks: [] });
