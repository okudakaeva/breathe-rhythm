import { BRFocalPlacement, BRFocalSize, BRFocalSpec, BRFocalSymbol } from './types.ts';

export interface BRWordSpan {
  word: string;
  startIdx: number;
  endIdx: number;
  isClitic: boolean;
  hasPunctuationAfter: boolean;
}

const CLITICS = new Set([
  'в', 'во', 'на', 'с', 'со', 'к', 'ко', 'у', 'о', 'об', 'обо', 'от', 'ото',
  'до', 'за', 'из', 'изо', 'по', 'под', 'подо', 'при', 'про', 'без', 'безо',
  'для', 'над', 'надо', 'перед', 'передо', 'через', 'сквозь', 'между',
  'и', 'а', 'но', 'да', 'или', 'либо', 'что', 'чтоб', 'чтобы', 'как', 'ли', 'ль',
  'не', 'ни', 'бы', 'б', 'же', 'ж', 'вот', 'вон', 'уж', 'то',
]);

export class BRCaesura {
  private static readonly _symbols = ['tear', 'star', 'rose', 'bloom'] as const satisfies readonly BRFocalSymbol[];
  private static stepDownSize (base: BRFocalSize, rank: number): BRFocalSize {
    if (rank === 0) {
      return base;
    }
    if (base === 'big') {
      const pattern: BRFocalSize[] = ['big', 'middle', 'small', 'middle', 'small'];
      return pattern[rank % pattern.length];
    }
    if (base === 'middle') {
      return rank % 2 === 1 ? 'small' : 'middle';
    }
    return 'small';
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static isFocalSymbol (symbol: string): symbol is BRFocalSymbol {
    return (BRCaesura._symbols as readonly string[]).includes(symbol);
  }

  public static parseFocalSpec (tagName: string, param?: string): BRFocalSpec {
    let symbol: BRFocalSymbol = 'bloom';
    let rest = param?.trim() ?? '';

    if (tagName === 'focal') {
      const semiIdx = rest.indexOf(';');
      const rawSym = (semiIdx !== -1 ? rest.slice(0, semiIdx) : rest).trim().toLowerCase();
      if (BRCaesura.isFocalSymbol(rawSym)) {
        symbol = rawSym;
      }
      rest = semiIdx !== -1 ? rest.slice(semiIdx + 1).trim() : '';
    } else if (BRCaesura.isFocalSymbol(tagName)) {
      symbol = tagName;
    }

    let size: BRFocalSize = 'middle';
    let countOrIndex: number | undefined;

    if (rest.length > 0) {
      const parts = rest.split(',').map(p => p.trim()).filter(Boolean);
      for (const part of parts) {
        const lower = part.toLowerCase();
        if (lower === 'big' || lower === 'middle' || lower === 'small') {
          size = lower;
        } else {
          const num = parseInt(part, 10);
          if (Number.isFinite(num) && num > 0) {
            countOrIndex = num;
          }
        }
      }
    }

    return { symbol, size, countOrIndex };
  }

  public static extractWords (text: string): BRWordSpan[] {
    const chars = Array.from(text);
    const words: BRWordSpan[] = [];
    let start = -1;

    for (let i = 0; i <= chars.length; i++) {
      const ch = chars[i] ?? '';
      const isLetter = /[а-яёa-z0-9-]/i.test(ch);

      if (isLetter && start === -1) {
        start = i;
      } else if (!isLetter && start !== -1) {
        const wordEnd = i - 1;
        const word = chars.slice(start, wordEnd + 1).join('');
        const lower = word.toLowerCase();
        const isShortOrClitic = word.length <= 3 || CLITICS.has(lower);

        let attachEnd = wordEnd;
        while (attachEnd + 1 < chars.length && /[:;!?]/.test(chars[attachEnd + 1])) {
          attachEnd++;
        }

        const hasPunctuationAfter = attachEnd > wordEnd || /[—–-]/.test(chars[i] ?? '');

        words.push({
          word,
          startIdx: start,
          endIdx: attachEnd,
          isClitic: isShortOrClitic,
          hasPunctuationAfter,
        });
        start = -1;
      }
    }

    return words;
  }

  public static resolvePlacements (text: string, spec: BRFocalSpec): BRFocalPlacement[] {
    const words = this.extractWords(text);
    const chars = Array.from(text);

    if (words.length === 0) {
      const fallbackIdx = Math.max(0, chars.length - 1);
      return [{ charIndex: fallbackIdx, alignRightEdge: true, size: spec.size }];
    }

    // Случай 1: в теге ровно одно слово (даже короткое — автор сам так завернул)
    if (words.length === 1) {
      const w = words[0];
      if (spec.countOrIndex !== undefined) {
        const targetOffset = Math.min(w.word.length - 1, Math.max(0, spec.countOrIndex - 1));
        return [{
          charIndex: w.startIdx + targetOffset,
          alignRightEdge: targetOffset === w.word.length - 1,
          size: spec.size,
        }];
      }

      return [{
        charIndex: w.endIdx,
        alignRightEdge: true,
        size: spec.size,
      }];
    }

    // Случай 2: фраза из нескольких слов — фильтруем предлоги/короткие слова <= 3 символов
    const significant = words.filter(w => !w.isClitic);
    const pool = significant.length > 0 ? significant : [words[words.length - 1]];

    // Ранжируем слова по силе цезуры: конец фразы -> слова перед знаком препинания -> остальные знаменательные
    const ranked = [...pool].sort((a, b) => {
      const scoreA = (a === pool[pool.length - 1] ? 4 : 0) + (a.hasPunctuationAfter ? 2 : 0);
      const scoreB = (b === pool[pool.length - 1] ? 4 : 0) + (b.hasPunctuationAfter ? 2 : 0);
      return scoreB - scoreA || a.startIdx - b.startIdx;
    });

    const autoCount = ranked.length <= 2 ? ranked.length : Math.max(3, Math.ceil(ranked.length * 0.65));
    const desiredCount = spec.countOrIndex ?? autoCount;

    const placements: BRFocalPlacement[] = [];
    const usedIndices = new Set<number>();

    // Приоритет 1: ставим символы в конце знаменательных слов у цезур
    for (const w of ranked) {
      if (placements.length >= desiredCount) {
        break;
      }
      if (!usedIndices.has(w.endIdx)) {
        usedIndices.add(w.endIdx);
        placements.push({
          charIndex: w.endIdx,
          alignRightEdge: true,
          size: placements.length === 0 ? spec.size : this.stepDownSize(spec.size, placements.length),
        });
      }
    }

    // Приоритет 2: если автор попросил больше символов, чем знаменательных слов — ставим над серединами длинных слов
    if (placements.length < desiredCount) {
      const sortedByLength = [...pool].sort((a, b) => b.word.length - a.word.length);
      for (const w of sortedByLength) {
        if (placements.length >= desiredCount) {
          break;
        }
        const midIdx = w.startIdx + Math.floor(w.word.length / 2);
        if (!usedIndices.has(midIdx)) {
          usedIndices.add(midIdx);
          placements.push({
            charIndex: midIdx,
            alignRightEdge: false,
            size: this.stepDownSize(spec.size, placements.length),
          });
        }
      }
    }

    return placements.sort((a, b) => a.charIndex - b.charIndex);
  }

}
