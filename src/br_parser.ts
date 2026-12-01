import { BRParserConfig, BRTemplate, BRToken, BRTokenType } from './types.ts';
import { BRTags } from './br_tags.ts';
import { brDict } from './br_dictionary.ts';
import { BRCaesura } from './br_caesura.ts';

export interface BRParserRules {
  hellip: string[];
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
};

export const BR_PARSER_RULES: BRParserRules = {
  hellip: ['…', '...'],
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
      char: this.applyTempo(cfg.char, tagName, scale),
      hellip: this.applyTempo(cfg.hellip, tagName, scale),
      dash: this.applyTempo(cfg.dash, tagName, scale),
      ending: this.applyTempo(cfg.ending, tagName, scale),
      separators: this.applyTempo(cfg.separators, tagName, scale),
      colon: this.applyTempo(cfg.colon, tagName, scale),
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
    const placedWordIds = new Set<number>();
    const result: BRToken[] = [];

    let charPos = 0;
    let currentWordId = 0;
    let inWord = false;
    let lastWordId: number | null = null;
    let lastWordResultIdx: number | null = null;

    for (const token of innerTokens) {
      if (token.type === BRTokenType.pause && token.delay >= 300 && lastWordId !== null && lastWordResultIdx !== null) {
        if (!placedWordIds.has(lastWordId)) {
          placedWordIds.add(lastWordId);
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

          if (pl && targetWordId !== null && !placedWordIds.has(targetWordId)) {
            placedWordIds.add(targetWordId);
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

    if (lastToken && lastToken.type !== BRTokenType.char && lastToken.delay > cfg.char) {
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

      if (current === rules.tag.open) {
        const tagMatch = lineStr.slice(i).match(tagRegex);

        if (tagMatch) {
          const [fullMatch, tagName, rawParam, innerText] = tagMatch;
          const param = rawParam?.trim();
          const isSlow = tagName === 'slow';
          const isTempo = tagName === 'fast' || isSlow;
          const isFocal = tagName === 'focal' || BRCaesura.isFocalSymbol(tagName);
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
        const step = isHellip ? 1 : 3;
        const afterChar = lineStr[i + step];
        const isClosingTagNext =
            afterChar === rules.tag.open && lineStr[i + step + 1] === (rules.tag.end ?? '/');
        const isTrailingHellip =
            afterChar === undefined ||
            afterChar === ' ' ||
            afterChar === '\n' ||
            afterChar === '\r' ||
            isClosingTagNext;

        if (isTrailingHellip) {
          tokens.push({ type: BRTokenType.hellip, value: '...', delay: cfg.hellip });
        } else {
          ['.', '.', '.'].forEach(ch => {
            tokens.push({ type: BRTokenType.char, value: ch, delay: cfg.char });
          });
        }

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
