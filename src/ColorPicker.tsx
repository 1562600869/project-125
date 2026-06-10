import React, { useState, useEffect, useCallback } from 'react';
import './ColorPicker.css';

interface ColorHex {
  value: string;
  clean: string;
}

interface ColorRgb {
  r: number;
  g: number;
  b: number;
  value: string;
}

interface ColorHsl {
  h: number;
  s: number;
  l: number;
  value: string;
}

interface ColorName {
  value: string;
  closest_named_hex: string;
  exact_match_name: boolean;
}

interface ColorInfo {
  hex: ColorHex;
  rgb: ColorRgb;
  hsl: ColorHsl;
  name: ColorName;
}

interface SchemeResponse {
  colors: ColorInfo[];
}

type CopyFormat = 'hex' | 'rgb' | 'hsl';

function randomHex(): string {
  return Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0');
}

const SCHEME_MODES = ['analogic', 'complement', 'triad', 'quad', 'monochrome'] as const;

function randomMode(): string {
  return SCHEME_MODES[Math.floor(Math.random() * SCHEME_MODES.length)];
}

const ColorPicker: React.FC = () => {
  const [colors, setColors] = useState<ColorInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copyFormat, setCopyFormat] = useState<CopyFormat>('hex');

  const fetchColors = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCopiedIndex(null);

    try {
      const hex = randomHex();
      const mode = randomMode();
      const res = await fetch(
        `https://www.thecolorapi.com/scheme?hex=${hex}&mode=${mode}&count=6`
      );

      if (!res.ok) {
        throw new Error(`API request failed (${res.status})`);
      }

      const data: SchemeResponse = await res.json();

      if (!data.colors || data.colors.length === 0) {
        setColors([]);
      } else {
        setColors(data.colors);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch colors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchColors();
  }, [fetchColors]);

  const getColorValue = (color: ColorInfo, format: CopyFormat): string => {
    switch (format) {
      case 'hex':
        return color.hex.value;
      case 'rgb':
        return color.rgb.value;
      case 'hsl':
        return color.hsl.value;
    }
  };

  const handleCopy = async (color: ColorInfo, index: number) => {
    const value = getColorValue(color, copyFormat);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    }
  };

  const textColor = (hex: string): string => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#1a1a2e' : '#ffffff';
  };

  if (loading) {
    return (
      <div className="color-picker">
        <div className="color-picker__header">
          <h2>Color Palette</h2>
        </div>
        <div className="color-picker__status">
          <div className="color-picker__spinner" />
          <p>Loading colors...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="color-picker">
        <div className="color-picker__header">
          <h2>Color Palette</h2>
        </div>
        <div className="color-picker__status color-picker__status--error">
          <span className="color-picker__error-icon">!</span>
          <p>{error}</p>
          <button className="color-picker__btn" onClick={fetchColors}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (colors.length === 0) {
    return (
      <div className="color-picker">
        <div className="color-picker__header">
          <h2>Color Palette</h2>
        </div>
        <div className="color-picker__status">
          <p>No colors found.</p>
          <button className="color-picker__btn" onClick={fetchColors}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="color-picker">
      <div className="color-picker__header">
        <h2>Color Palette</h2>
        <div className="color-picker__controls">
          <div className="color-picker__format-toggle">
            {(['hex', 'rgb', 'hsl'] as CopyFormat[]).map((fmt) => (
              <button
                key={fmt}
                className={`color-picker__format-btn ${
                  copyFormat === fmt ? 'color-picker__format-btn--active' : ''
                }`}
                onClick={() => setCopyFormat(fmt)}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <button className="color-picker__btn" onClick={fetchColors}>
            New Palette
          </button>
        </div>
      </div>

      <div className="color-picker__grid">
        {colors.map((color, index) => (
          <div
            key={index}
            className="color-picker__card"
            onClick={() => handleCopy(color, index)}
            title={`Click to copy ${copyFormat.toUpperCase()} value`}
          >
            <div
              className="color-picker__swatch"
              style={{ backgroundColor: color.hex.value }}
            >
              {copiedIndex === index && (
                <span
                  className="color-picker__copied"
                  style={{ color: textColor(color.hex.value) }}
                >
                  Copied!
                </span>
              )}
            </div>
            <div className="color-picker__info">
              <span className="color-picker__name">{color.name.value}</span>
              <span className="color-picker__value color-picker__value--hex">
                {color.hex.value}
              </span>
              <span className="color-picker__value">
                {color.rgb.value}
              </span>
              <span className="color-picker__value">
                {color.hsl.value}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ColorPicker;
