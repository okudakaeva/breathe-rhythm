import { BRDestroyMode, BREffectType, BRFocalSymbol, BRParserConfig } from './types.ts';
import { brDict } from './br_dictionary.ts';
import { BRCaesura } from './br_caesura.ts';

export interface BRTagMeta {
  type: BREffectType;
  calcDuration: (text: string, cfg: BRParserConfig, param?: string) => number;
}

export class BRTags {
  private static readonly destroyTags = [
    'scatter',
    'fracture',
    'wash',
    'erase',
    'dissolve',
    'burn',
  ] as const satisfies readonly BRDestroyMode[];
  private static readonly focalSymbols = [
    'bloom',
    'rose',
    'star',
    'tear',
    'heart',
  ] as const satisfies readonly Exclude<BRFocalSymbol, 'petal'>[];

  public static isFocalTag (tag: string): boolean {
    return tag === 'focal' || (this.focalSymbols as readonly string[]).includes(tag);
  }

  public static isDestroyTag (tag: string): tag is BRDestroyMode {
    return (this.destroyTags as readonly string[]).includes(tag);
  }

  private static readonly registry: Record<string, BRTagMeta> = {
    fireflies: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['FIREFLIES_MIN_DURATION'],
          brDict['FIREFLIES_PAD_DURATION']
      ),
    },
    sand: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['SAND_MIN_DURATION'],
          brDict['SAND_PAD_DURATION']
      ),
    },
    glitter: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => Math.max(
          brDict['GLITTER_MIN_DURATION'],
          text.length * cfg.char + brDict['GLITTER_PAD_DURATION']
      ),
    },
    breeze: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['BREEZE_MIN_DURATION'],
          brDict['BREEZE_PAD_DURATION']
      ),
    },
    frost: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['FROST_MIN_DURATION'],
          brDict['FROST_PAD_DURATION']
      ),
    },
    constellation: {
      type: BREffectType.mask,
      calcDuration: (text, cfg) => Math.max(
          brDict['CONSTELLATION_MIN_DURATION'],
          text.length * cfg.char + brDict['CONSTELLATION_PAD_DURATION']
      ),
    },
    wind: {
      type: BREffectType.particles,
      calcDuration: (text, cfg) => Math.max(
          brDict['WIND_MIN_DURATION'],
          text.length * cfg.char + brDict['WIND_PAD_DURATION']
      ),
    },
    embers: {
      type: BREffectType.particles,
      calcDuration: (text, cfg) => Math.max(
          brDict['EMBERS_MIN_DURATION'],
          text.length * cfg.char + brDict['EMBERS_PAD_DURATION']
      ),
    },
    snow: {
      type: BREffectType.particles,
      calcDuration: (text, cfg) => Math.max(
          brDict['SNOW_MIN_DURATION'],
          text.length * cfg.char + brDict['SNOW_PAD_DURATION']
      ),
    },
    sparks: {
      type: BREffectType.particles,
      calcDuration: (text, cfg) => Math.max(
          brDict['SPARKS_MIN_DURATION'],
          text.length * cfg.char + brDict['SPARKS_PAD_DURATION']
      ),
    },
    dandelion: {
      type: BREffectType.particles,
      calcDuration: (text, cfg) => Math.max(
          brDict['DANDELION_MIN_DURATION'],
          text.length * cfg.char + brDict['DANDELION_PAD_DURATION']
      ),
    },
    water: {
      type: BREffectType.simple,
      calcDuration: (text, cfg) => Math.max(
          brDict['WATER_MIN_DURATION'],
          text.length * cfg.char + brDict['WATER_PAD_DURATION']
      ),
    },
    echo: {
      type: BREffectType.simple,
      calcDuration: (text, cfg) => Math.max(
          brDict['ECHO_MIN_DURATION'],
          text.length * cfg.char + brDict['ECHO_PAD_DURATION']
      ),
    },
    mirror: {
      type: BREffectType.simple,
      calcDuration: (text, cfg) => Math.max(
          brDict['MIRROR_MIN_DURATION'],
          text.length * cfg.char + brDict['MIRROR_PAD_DURATION']
      ),
    },
    grow: {
      type: BREffectType.simple,
      calcDuration: (text, cfg) => Math.max(
          brDict['GROW_MIN_DURATION'],
          text.length * cfg.char + brDict['GROW_PAD_DURATION']
      ),
    },
    fire: {
      type: BREffectType.syllabic,
      calcDuration: (text, cfg) => Math.max(
          brDict['FIRE_MIN_DURATION'],
          BRTags.calcSyllabicDuration(text, cfg, brDict['FIRE_PAD_DURATION'])
      ),
    },
    pulse: {
      type: BREffectType.syllabic,
      calcDuration: (text, cfg) => BRTags.calcSyllabicDuration(
          text,
          cfg,
          brDict['SYLLABIC_PAD_DURATION']
      ),
    },
    ripple: {
      type: BREffectType.syllabic,
      calcDuration: (text, cfg) => Math.max(
          brDict['RIPPLE_MIN_DURATION'],
          BRTags.calcSyllabicDuration(text, cfg, brDict['RIPPLE_PAD_DURATION'])
      ),
    },
    sparkle: {
      type: BREffectType.syllabic,
      calcDuration: (text, cfg) => BRTags.calcSyllabicDuration(
          text,
          cfg,
          brDict['SYLLABIC_PAD_DURATION']
      ),
    },
    orbit: {
      type: BREffectType.syllabic,
      calcDuration: (text, cfg) => BRTags.calcSyllabicDuration(
          text,
          cfg,
          brDict['SYLLABIC_PAD_DURATION']
      ),
    },

    scatter: {
      type: BREffectType.destroy,

      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['SCATTER_MIN_DURATION'],
          brDict['SCATTER_PAD_DURATION']
      ),
    },
    fracture: {
      type: BREffectType.destroy,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['FRACTURE_MIN_DURATION'],
          brDict['FRACTURE_PAD_DURATION']
      ),
    },
    wash: {
      type: BREffectType.destroy,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['WASH_MIN_DURATION'],
          brDict['WASH_PAD_DURATION']
      ),
    },
    erase: {
      type: BREffectType.destroy,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['ERASE_MIN_DURATION'],
          brDict['ERASE_PAD_DURATION']
      ),
    },
    dissolve: {
      type: BREffectType.destroy,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['DISSOLVE_MIN_DURATION'],
          brDict['DISSOLVE_PAD_DURATION']
      ),
    },
    burn: {
      type: BREffectType.destroy,
      calcDuration: (text, cfg) => BRTags.calcTextDuration(
          text,
          cfg,
          brDict['BURN_MIN_DURATION'],
          brDict['BURN_PAD_DURATION']
      ),
    },
  };

  private static calcTextDuration (text: string, cfg: BRParserConfig, minDuration: number, padDuration: number): number {
    return Math.round(Math.max(minDuration, text.length * cfg.char + padDuration));
  }

  private static calcSyllabicDuration (text: string, cfg: BRParserConfig, padDuration: number): number {
    const syllables = BRCaesura.splitIntoSyllables(text).length;
    return Math.round(syllables * cfg.char * brDict['SYLLABIC_RATIO'] + (syllables > 1 ? padDuration : 0));
  }

  private static parseDurationParam (param?: string): number | null {
    if (!param) {
      return null;
    }
    const parsed = parseInt(param, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static hasTag (tag: string): boolean {
    return tag in this.registry;
  }

  public static getType (tag: string): BREffectType {
    return this.registry[tag]?.type ?? BREffectType.simple;
  }

  public static calcDuration (tag: string, text: string, cfg: BRParserConfig, param?: string): number {
    const meta = this.registry[tag];
    const type = meta?.type ?? BREffectType.simple;

    if (type !== 'syllabic') {
      const customDuration = this.parseDurationParam(param);
      if (customDuration !== null) {
        return customDuration;
      }
    }

    return Math.round(
        meta
            ? meta.calcDuration(text, cfg, param)
            : Math.max(brDict['DEFAULT_MIN_DURATION'], text.length * cfg.char + brDict['DEFAULT_PAD_DURATION'])
    );
  }
}
