// Imported, so each picture's address changes when the picture does and browsers never show an old one.
import cloudDark from '@/public/art/cloud-dark.webp';
import cloudLight from '@/public/art/cloud-light.webp';
import endDark from '@/public/art/end-dark.webp';
import endLight from '@/public/art/end-light.webp';
import heroDark from '@/public/art/hero-dark.webp';
import heroDarkCut from '@/public/art/hero-dark-cut.webp';
import heroLight from '@/public/art/hero-light.webp';
import heroLightCut from '@/public/art/hero-light-cut.webp';
import heromDark from '@/public/art/herom-dark.webp';
import heromDarkCut from '@/public/art/herom-dark-cut.webp';
import heromLight from '@/public/art/herom-light.webp';
import heromLightCut from '@/public/art/herom-light-cut.webp';
import herosDark from '@/public/art/heros-dark.webp';
import herosDarkCut from '@/public/art/heros-dark-cut.webp';
import herosLight from '@/public/art/heros-light.webp';
import herosLightCut from '@/public/art/heros-light-cut.webp';
import lockDark from '@/public/art/lock-dark.webp';
import lockLight from '@/public/art/lock-light.webp';
import mouseDark from '@/public/art/mouse-dark.webp';
import mouseLight from '@/public/art/mouse-light.webp';
import tagDark from '@/public/art/tag-dark.webp';
import tagLight from '@/public/art/tag-light.webp';

export const PICTURES = {
  'cloud-dark': cloudDark,
  'cloud-light': cloudLight,
  'end-dark': endDark,
  'end-light': endLight,
  'hero-dark': heroDark,
  'hero-dark-cut': heroDarkCut,
  'hero-light': heroLight,
  'hero-light-cut': heroLightCut,
  'herom-dark': heromDark,
  'herom-dark-cut': heromDarkCut,
  'herom-light': heromLight,
  'herom-light-cut': heromLightCut,
  'heros-dark': herosDark,
  'heros-dark-cut': herosDarkCut,
  'heros-light': herosLight,
  'heros-light-cut': herosLightCut,
  'lock-dark': lockDark,
  'lock-light': lockLight,
  'mouse-dark': mouseDark,
  'mouse-light': mouseLight,
  'tag-dark': tagDark,
  'tag-light': tagLight,
};
export type Picture = keyof typeof PICTURES;
