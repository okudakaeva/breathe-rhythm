import { BRParserConfig, BRTemplate, BRToken, BRTokenType } from './types.ts';
import { BRTags } from './br_tags.ts';
import { brDict } from './br_dictionary.ts';
import { BRCaesura } from './br_caesura.ts';

export interface BRParserRules {
  hellip: string[];
  broken: string[],
  dash: string[];
  ending: string[];
  separators: string[];
  colon: string[];
  effect: BRTemplate;
  tag: BRTemplate;
}

export const BR_PARSER_CONFIG: BRParserConfig = {
  char: 70,
  hellip: 1500,
  dash: 700,
  ending: 500,
  separators: 400,
  colon: 700,
  broken: 140,
  introBroken: 350,
};

export const BR_PARSER_RULES: BRParserRules = {
  hellip: ['…', '...',],
  broken: ['!..', '?..', '?!..', '!?..', '!!!', '???'],
  dash: ['-', '—'],
  ending: ['.', '!', '?'],
  separators: [',', ';'],
  colon: [':'],
  effect: {
    open: '{',
    close: '}',
  },
  tag: {
    open: '<',
    close: '>',
    end: '/',
  }
};

export class BRParser {
  private static getSymbols (): string[] {
    return [
      ...BR_PARSER_RULES.hellip.filter(s => s.length === 1),
      ...BR_PARSER_RULES.ending,
      ...BR_PARSER_RULES.separators,
    ];
  }

  private static escapeRegExp (str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private static getTempoScale (tagName: string, param?: string): number {
    const parsed = param ? parseFloat(param) : NaN;
    const rawScale = Number.isFinite(parsed) && parsed > 0 ? parsed : brDict['DEFAULT_TEMPO_FACTOR'];

    if (tagName === 'fast') {
      return Math.min(brDict['MAX_FAST_SCALE'], Math.max(brDict['MIN_TEMPO_FACTOR'], rawScale));
    }

    return Math.min(brDict['MAX_TEMPO_FACTOR'], Math.max(brDict['MIN_TEMPO_FACTOR'], rawScale));
  }

  private static applyTempo (delay: number, tagName: string, scale: number): number {
    const delta = delay * scale;
    const result = tagName === 'fast' ? delay - delta : delay + delta;
    return Math.max(1, Math.round(result));
  }

  private static scaleConfig (cfg: BRParserConfig, tagName: string, scale: number): BRParserConfig {
    return {
      char: BRParser.applyTempo(cfg.char, tagName, scale),
      hellip: BRParser.applyTempo(cfg.hellip, tagName, scale),
      dash: BRParser.applyTempo(cfg.dash, tagName, scale),
      ending: BRParser.applyTempo(cfg.ending, tagName, scale),
      separators: BRParser.applyTempo(cfg.separators, tagName, scale),
      colon: BRParser.applyTempo(cfg.colon, tagName, scale),
      broken: BRParser.applyTempo(cfg.broken, tagName, scale),
      introBroken: BRParser.applyTempo(cfg.introBroken, tagName, scale),
    };
  }

  private static parseTag (
      tagName: string,
      innerText: string,
      param: string | undefined,
      cfg: BRParserConfig,
      rules: BRParserRules
  ): BRToken[] {
    const pauseRegex = this.getPauseRegex(rules);

    const cleanText = innerText.replace(pauseRegex, '');
    const totalDuration = BRTags.calcDuration(tagName, cleanText, cfg, param);
    const totalChars = Math.max(1, cleanText.length);

    const result: BRToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pauseRegex.exec(innerText)) !== null) {
      const chunk = innerText.slice(lastIndex, match.index);

      if (chunk.length > 0) {
        result.push({
          type: BRTokenType.tag,
          tag: tagName,
          param,
          value: chunk,
          delay: Math.max(brDict['MIN_TAG_CHUNK_DELAY'], Math.round(totalDuration * (chunk.length / totalChars))),
        });
      }

      const parsed = parseInt(match[1], 10);
      const ms = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      result.push({ type: BRTokenType.pause, value: '', delay: ms });

      lastIndex = match.index + match[0].length;
    }

    const tailChunk = innerText.slice(lastIndex);

    if (tailChunk.length > 0) {
      result.push({
        type: BRTokenType.tag,
        tag: tagName,
        param,
        value: tailChunk,
        delay: lastIndex === 0
            ? totalDuration
            : Math.max(brDict['MIN_TAG_CHUNK_DELAY'], Math.round(totalDuration * (tailChunk.length / totalChars))),
      });
    }

    return result;
  }

  private static getTagRegex (tagRule: BRTemplate): RegExp {
    const open = this.escapeRegExp(tagRule.open);
    const close = this.escapeRegExp(tagRule.close);
    const end = this.escapeRegExp(tagRule.end ?? '/');

    return new RegExp(`^${ open }([a-zA-Z0-9_-]+)(?::([^${ close }]+))?${ close }([\\s\\S]*?)${ open }${ end }\\1${ close }`);
  }

  private static parseFocalTag (
      tagName: string,
      innerText: string,
      param: string | undefined,
      cfg: BRParserConfig,
      rules: BRParserRules,
  ): BRToken[] {
    const serviceRegex = this.getPauseRegex(rules, false);
    const cleanText = innerText.replace(serviceRegex, '');

    const spec = BRCaesura.parseFocalSpec(tagName, param);
    const placements = BRCaesura.resolvePlacements(cleanText, spec);
    const innerTokens = this.parse(innerText, cfg, rules);

    const placementByIndex = new Map(placements.map(p => [p.charIndex, p]));
    const placedKeys = new Set<string>();
    const allowMultiplePerWord = spec.symbol === 'vine';
    const result: BRToken[] = [];

    let charPos = 0;
    let currentWordId = 0;
    let inWord = false;
    let lastWordId: number | null = null;
    let lastWordResultIdx: number | null = null;

    for (const token of innerTokens) {

      if (token.type === BRTokenType.pause && token.delay >= 300 && lastWordId !== null && lastWordResultIdx !== null) {
        const key = `${ lastWordId }`;

        if (!placedKeys.has(key)) {
          placedKeys.add(key);
          result.splice(lastWordResultIdx + 1, 0, {
            type: BRTokenType.focal,
            value: '',
            delay: 0,
            focalSymbol: spec.symbol,
            focalSize: spec.size,
            focalAlignRight: true,
          });
        }
        lastWordId = null;
        lastWordResultIdx = null;
      }

      result.push(token);

      if (token.value && token.value.length > 0) {
        const chars = Array.from(token.value);
        for (let offset = 0; offset < chars.length; offset++) {
          const curIdx = charPos + offset;
          const isLetter = /[а-яёa-z0-9]/i.test(chars[offset]);

          if (isLetter) {
            if (!inWord) {
              inWord = true;
              currentWordId++;
            }
            lastWordId = currentWordId;
            lastWordResultIdx = result.length - 1;
          } else {
            inWord = false;
          }

          const pl = placementByIndex.get(curIdx);
          const targetWordId: number | null = isLetter ? currentWordId : lastWordId;
          const placeKey = targetWordId !== null
              ? (allowMultiplePerWord ? `${ targetWordId }:${ curIdx }` : `${ targetWordId }`)
              : null;

          if (pl && placeKey !== null && !placedKeys.has(placeKey)) {
            placedKeys.add(placeKey);
            result.push({
              type: BRTokenType.focal,
              value: '',
              delay: 0,
              focalSymbol: spec.symbol,
              focalSize: pl.size,
              focalAlignRight: pl.alignRightEdge,
            });
            if (lastWordId === targetWordId) {
              lastWordResultIdx = result.length - 1;
            }
          }
        }
        charPos += chars.length;
      }
    }

    return result;
  }

  private static parseDestroyTag (
      tagName: string,
      innerText: string,
      param: string | undefined,
      cfg: BRParserConfig,
      rules: BRParserRules
  ): BRToken[] {
    const pauseRegex = this.getPauseRegex(rules);
    const cleanText = innerText.replace(pauseRegex, '');
    const innerTokens = this.parse(innerText, cfg, rules);
    const totalDuration = BRTags.calcDuration(tagName, cleanText, cfg, param);

    let trailingPause = 0;
    const lastToken = innerTokens[innerTokens.length - 1];

    if (lastToken && lastToken.type !== BRTokenType.char && lastToken.delay > cfg.broken) {
      trailingPause = lastToken.delay - cfg.char;
      lastToken.delay = cfg.char;
    }

    const result: BRToken[] = [
      ...innerTokens,
      {
        type: BRTokenType.destroy,
        tag: tagName,
        param,
        value: cleanText,
        delay: totalDuration,
      },
    ];

    if (trailingPause > 0) {
      result.push({ type: BRTokenType.pause, value: '', delay: trailingPause });
    }

    return result;
  }

  private static getPauseRegex (rules: BRParserRules, digitsOnly: boolean = true): RegExp {
    const openEsc = this.escapeRegExp(rules.effect.open);
    const closeEsc = this.escapeRegExp(rules.effect.close);
    const pattern = digitsOnly ? '(\\d+)' : `[^${ closeEsc }]+`;

    return new RegExp(`${ openEsc }${ pattern }${ closeEsc }`, 'g');
  }

  private static isTrailingEnding (
      afterChar: string,
      endChar: string,
      rules: BRParserRules = BR_PARSER_RULES,
  ): boolean {
    const isClosingTagNext = afterChar === rules.tag.open && endChar === (rules.tag.end ?? '/');

    return afterChar === undefined || afterChar === ' ' || afterChar === '\n' || afterChar === '\r' || isClosingTagNext;
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static parse (
      lineStr: string,
      cfg: BRParserConfig = BR_PARSER_CONFIG,
      rules: BRParserRules = BR_PARSER_RULES,
  ): BRToken[] {
    const tokens: BRToken[] = [];
    const tagRegex = BRParser.getTagRegex(rules.tag);
    let i = 0;

    while (i < lineStr.length) {
      const current = lineStr[i];
      const next = lineStr[i + 1];
      const third = lineStr[i + 2];
      const isHellip = rules.hellip.includes(current);
      const isDash = rules.dash.includes(next);
      const slice4 = lineStr.slice(i, i + 4);
      const isFourBroken = slice4.length === 4 && rules.broken.includes(slice4);

      if (current === rules.tag.open) {
        const tagMatch = lineStr.slice(i).match(tagRegex);

        if (tagMatch) {
          const [fullMatch, tagName, rawParam, innerText] = tagMatch;
          const param = rawParam?.trim();
          const isSlow = tagName === 'slow';
          const isTempo = tagName === 'fast' || isSlow;
          const isFocal = tagName === 'focal' || BRTags.isFocalTag(tagName);
          const isDestroy = BRTags.isDestroyTag(tagName);

          if (isTempo) {
            if (isSlow) {
              tokens.push({ type: BRTokenType.pause, value: '', delay: brDict['SLOW_PRE_PAUSE'] });
            }
            const scale = this.getTempoScale(tagName, param);
            tokens.push(...this.parse(innerText, this.scaleConfig(cfg, tagName, scale), rules));
          } else if (isFocal) {
            tokens.push(...this.parseFocalTag(tagName, innerText, param, cfg, rules));
          } else if (isDestroy) {
            tokens.push(...this.parseDestroyTag(tagName, innerText, param, cfg, rules));
          } else {
            tokens.push(...this.parseTag(tagName, innerText, param, cfg, rules));
          }

          i += fullMatch.length;
          continue;
        }
      }

      if (current === rules.effect.open) {
        const end = lineStr.indexOf(rules.effect.close, i + 1);

        if (end !== -1) {
          const inner = lineStr.substring(i + 1, end).trim();
          const isPause = /^\d+$/.test(inner);

          if (isPause) {
            tokens.push({ type: BRTokenType.pause, value: '', delay: parseInt(inner, 10) });
          } else if (inner.length > 0) {
            tokens.push({ type: BRTokenType.effect, value: inner, delay: 0 });
          }

          i = end + 1;
          continue;
        }
      }

      if (isHellip || rules.hellip.includes(`${ current }${ next }${ third }`)) {
        const normalized = ['.', '.', '.'];
        const step = isHellip ? 1 : 3;
        const isTrailingHellip = BRParser.isTrailingEnding(lineStr[i + step], lineStr[i + step + 1], rules);

        if (isTrailingHellip) {
          tokens.push({ type: BRTokenType.hellip, value: normalized.join(''), delay: cfg.hellip });
        } else {
          normalized.forEach(ch => {
            tokens.push({ type: BRTokenType.char, value: ch, delay: cfg.char });
          });
        }

        i += step;
      } else if (
          isFourBroken || rules.broken.includes(lineStr.slice(i, i + 3))
      ) {
        const step = isFourBroken ? 4 : 3;
        const head = isFourBroken ? `${ current }${ next }` : current;
        const isTrailing = BRParser.isTrailingEnding(lineStr[i + step], lineStr[i + step + 1], rules);

        tokens.push({ type: BRTokenType.char, value: head, delay: cfg.broken });
        tokens.push({ type: BRTokenType.char, value: third, delay: cfg.char });
        tokens.push({
          type: isTrailing ? BRTokenType.hellip : BRTokenType.char,
          value: third,
          delay: isTrailing ? cfg.hellip : cfg.introBroken,
        });

        i += step;
      } else if (current === ' ' && isDash && third === ' ') {
        tokens.push({ type: BRTokenType.char, value: ' ', delay: cfg.dash });
        tokens.push({ type: BRTokenType.dash, value: '—', delay: cfg.char });
        tokens.push({ type: BRTokenType.char, value: ' ', delay: cfg.char });
        i += 3;
      } else if (rules.ending.includes(current)) {
        tokens.push({ type: BRTokenType.ending, value: current, delay: cfg.ending });
        i++;
      } else if (rules.separators.includes(current)) {
        tokens.push({ type: BRTokenType.separators, value: current, delay: cfg.separators });
        i++;
      } else if (rules.colon.includes(current)) {
        tokens.push({ type: BRTokenType.colon, value: current, delay: cfg.colon });
        i++;
      } else {
        tokens.push({
          type: BRTokenType.char,
          value: current,
          delay: current === ' ' ? Math.round(cfg.char * brDict['SPACE_DELAY_RATIO']) : cfg.char
        });
        i++;
      }
    }

    return tokens;
  }

  public static getWordFinishedTest (): RegExp {
    const stickySymbols = BRParser.getSymbols();
    const escapedSymbols = stickySymbols.map(s => (s === '.' ? `\\${ s }` : s)).join('');

    return new RegExp(`[${ escapedSymbols }]$`);
  }
}
