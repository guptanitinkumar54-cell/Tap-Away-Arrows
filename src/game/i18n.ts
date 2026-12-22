import { DifficultyTier, LanguageCode } from '../types/game';

export interface Translations {
  appName: string;
  tagline: string;
  developerBy: string;
  play: string;
  continueGame: string;
  levelSelection: string;
  dailyChallenge: string;
  statistics: string;
  settings: string;
  aboutDeveloper: string;
  level: string;
  trainYourBrain: string;
  levelCompleted: string;
  nextGame: string;
  newGame: string;
  mainMenu: string;
  levelFailed: string;
  retry: string;
  tryRemovingHint: string;
  eraserActive: string;
  noHintsLeft: string;
  noErasersLeft: string;
  wellDone: string;
  completedPct: (pct: number) => string;
  difficulty: Record<DifficultyTier, string>;
}

const EN: Translations = {
  appName: 'Tap Away Arrows',
  tagline: 'Puzzle & Brain Challenge',
  developerBy: 'Developed By Nitin Gupta',
  play: 'Play',
  continueGame: 'Continue Game',
  levelSelection: 'Levels',
  dailyChallenge: 'Daily Challenge',
  statistics: 'Statistics',
  settings: 'Settings',
  aboutDeveloper: 'About Developer',
  level: 'Level',
  trainYourBrain: 'Train Your Brain',
  levelCompleted: 'Level Completed!',
  nextGame: 'Next Game',
  newGame: 'New Game',
  mainMenu: 'Main Menu',
  levelFailed: 'Level Failed',
  retry: 'Retry',
  tryRemovingHint: 'Try removing this arrow first!',
  eraserActive: 'Tap any arrow to clear it safely',
  noHintsLeft: 'No hints left — complete a level to earn more!',
  noErasersLeft: 'No clear charges left — earn more by clearing levels!',
  wellDone: 'Well Done!',
  completedPct: (pct) => `${pct}% Completed`,
  difficulty: {
    Beginner: 'Beginner',
    Easy: 'Easy',
    Normal: 'Normal',
    Advanced: 'Advanced',
    Hard: 'Hard',
    Expert: 'Expert',
    Master: 'Master',
  },
};

const HI: Translations = {
  ...EN,
  tagline: 'पहेली और दिमाग चुनौती',
  play: 'खेलें',
  continueGame: 'जारी रखें',
  levelSelection: 'स्तर चुनें',
  dailyChallenge: 'दैनिक चुनौती',
  statistics: 'आंकड़े',
  settings: 'सेटिंग्स',
  aboutDeveloper: 'डेवलपर के बारे में',
  level: 'स्तर',
  trainYourBrain: 'अपना दिमाग तेज़ करें',
  levelCompleted: 'स्तर पूरा हुआ!',
  nextGame: 'अगला स्तर',
  newGame: 'नया खेल',
  mainMenu: 'मुख्य मेनू',
  levelFailed: 'स्तर असफल',
  retry: 'पुनः प्रयास',
  tryRemovingHint: 'पहले इस तीर को हटाएँ!',
  wellDone: 'शाबाश!',
  completedPct: (pct) => `${pct}% पूरा`,
};

const ES: Translations = {
  ...EN,
  tagline: 'Rompecabezas y Desafío Mental',
  play: 'Jugar',
  continueGame: 'Continuar',
  levelSelection: 'Niveles',
  dailyChallenge: 'Desafío Diario',
  statistics: 'Estadísticas',
  settings: 'Ajustes',
  aboutDeveloper: 'Acerca del Desarrollador',
  level: 'Nivel',
  trainYourBrain: 'Entrena tu Mente',
  levelCompleted: '¡Nivel Completado!',
  nextGame: 'Siguiente Juego',
  newGame: 'Nuevo Juego',
  mainMenu: 'Menú Principal',
  levelFailed: 'Nivel Fallido',
  retry: 'Reintentar',
  tryRemovingHint: '¡Intenta quitar esta flecha primero!',
  wellDone: '¡Bien Hecho!',
  completedPct: (pct) => `${pct}% Completado`,
};

const FR: Translations = {
  ...EN,
  tagline: 'Casse-tête et Défi Cérébral',
  play: 'Jouer',
  continueGame: 'Continuer',
  levelSelection: 'Niveaux',
  dailyChallenge: 'Défi du Jour',
  statistics: 'Statistiques',
  settings: 'Paramètres',
  aboutDeveloper: 'À propos du Développeur',
  level: 'Niveau',
  trainYourBrain: 'Entraînez Votre Cerveau',
  levelCompleted: 'Niveau Terminé !',
  nextGame: 'Jeu Suivant',
  newGame: 'Nouveau Jeu',
  mainMenu: 'Menu Principal',
  levelFailed: 'Niveau Échoué',
  retry: 'Réessayer',
  tryRemovingHint: 'Essayez de retirer cette flèche en premier !',
  wellDone: 'Bravo !',
  completedPct: (pct) => `${pct}% Terminé`,
};

const AR: Translations = {
  ...EN,
  tagline: 'لغز وتحدي العقل',
  play: 'العب',
  continueGame: 'متابعة',
  levelSelection: 'المستويات',
  dailyChallenge: 'التحدي اليومي',
  statistics: 'الإحصائيات',
  settings: 'الإعدادات',
  aboutDeveloper: 'عن المطور',
  level: 'المستوى',
  trainYourBrain: 'درّب عقلك',
  levelCompleted: 'تم إكمال المستوى!',
  nextGame: 'اللعبة التالية',
  newGame: 'لعبة جديدة',
  mainMenu: 'القائمة الرئيسية',
  levelFailed: 'فشل المستوى',
  retry: 'إعادة المحاولة',
  tryRemovingHint: 'جرّب إزالة هذا السهم أولاً!',
  wellDone: 'أحسنت!',
  completedPct: (pct) => `اكتمل ${pct}%`,
};

const DICTIONARIES: Record<LanguageCode, Translations> = {
  en: EN,
  hi: HI,
  es: ES,
  fr: FR,
  ar: AR,
};

export const LANGUAGE_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];

export function getTranslations(code: LanguageCode): Translations {
  return DICTIONARIES[code] ?? EN;
}
