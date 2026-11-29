import { brDict } from './br_dictionary';
import { BRRGB } from './types';

export class BRUtils {
  public static extractFontSize (font: string): number {
    return BRUtils.parseFont(font)[1];
  }
  public static parseFont = (font: string): [weight: string, size: number, family: string] => {
    const match = font.match(/^((?:(?:normal|bold|italic|\d{3})\s+)+)?(\d+(?:\.\d+)?)px\s+(.+)$/i);

    if (!match) {
      return [
        brDict['BASE_FONT_WEIGHT'].toString(),
        brDict['BASE_FONT_SIZE'],
        brDict['BASE_FONT'],
      ];
    }

    return [
      (match[1] || '').trim() || brDict['BASE_FONT_WEIGHT'].toString(),
      parseFloat(match[2]),
      (match[3] || '').trim(),
    ];
  };

  public static parseColorRgb (color: string): BRRGB {
    const clean = color.trim();

    if (clean.startsWith('#')) {
      const hex = clean.slice(1);

      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16),
        ];
      }

      if (hex.length >= 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        ];
      }
    }

    const match = clean.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);

    if (match) {
      return [Number(match[1]), Number(match[2]), Number(match[3])];
    }

    return [0, 0, 0];
  }

  public static mixColorRgb (
      from: BRRGB,
      to: BRRGB,
      t: number
  ): BRRGB {
    return [
      Math.round(from[0] + (to[0] - from[0]) * t),
      Math.round(from[1] + (to[1] - from[1]) * t),
      Math.round(from[2] + (to[2] - from[2]) * t),
    ];
  }
}
