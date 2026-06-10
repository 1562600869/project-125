import { useState, useEffect, useCallback } from 'react';
import type { ColorInfo } from '../utils/colorUtils';
import { buildColorInfo, randomHex } from '../utils/colorUtils';
import './ColorPicker.css';

const COLOR_API = 'https://www.thecolorapi.com/random';
const PALETTE_SIZE = 6;

interface FetchState {
  loading: boolean;
  error: string | null;
  colors: ColorInfo[];
}

/**
 * Fetch a single random color from thecolorapi.com
 */
async function fetchRandomColor(): Promise<ColorInfo> {
  const res = await fetch(COLOR_API);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  const hex: string = data?.hex?.value;
  if (!hex) throw new Error('Invalid API response');
  return buildColorInfo(hex);
}

/**
 * Fetch a palette of random colors from the API
 */
async function fetchPalette(): Promise<ColorInfo[]> {
  const results = await Promise.all(
    Array.from({ length: PALETTE_SIZE }, () => fetchRandomColor())
  );
  return results;
}

/**
 * Generate a local fallback palette (used when API fails)
 */
function generateLocalPalette(): ColorInfo[] {
  return Array.from({ length: PALETTE_SIZE }, () => buildColorInfo(randomHex()));
}

const ColorPicker: React.FC = () => {
  const [state, setState] = useState<FetchState>({
    loading: true,
    error: null,
    colors: [],
  });
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedFormat, setCopiedFormat] = useState<string>('');

  const loadColors = useCallback(async (useFallback: boolean = false) => {
    setState({ loading: true, error: null, colors: [] });
    try {
      const colors = await fetchPalette();
      if (colors.length === 0) {
        setState({ loading: false, error: null, colors: [] });
      } else {
        setState({ loading: false, error: null, colors });
      }
    } catch (err) {
      if (useFallback) {
        // Use locally generated colors as fallback
        setState({
          loading: false,
          error: '无法连接颜色API，已生成本地随机颜色',
          colors: generateLocalPalette(),
        });
      } else {
        setState({
          loading: false,
          error: err instanceof Error ? err.message : '未知错误',
          colors: [],
        });
      }
    }
  }, []);

  useEffect(() => {
    loadColors();
  }, [loadColors]);

  const handleCopy = async (color: ColorInfo, format: 'hex' | 'rgb' | 'hsl', index: number) => {
    const value = format === 'hex' ? color.hex : format === 'rgb' ? color.rgb.text : color.hsl.text;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIndex(index);
      setCopiedFormat(format);
      setTimeout(() => {
        setCopiedIndex(null);
        setCopiedFormat('');
      }, 1500);
    } catch {
      // fallback copy method
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedIndex(index);
      setCopiedFormat(format);
      setTimeout(() => {
        setCopiedIndex(null);
        setCopiedFormat('');
      }, 1500);
    }
  };

  const handleRetry = () => loadColors(true);
  const handleRefresh = () => loadColors(true);

  return (
    <div className="color-picker">
      <header className="color-picker-header">
        <h1>🎨 随机色板</h1>
        <p>点击色块复制颜色代码到剪贴板</p>
        <div className="color-picker-actions">
          <button className="btn-refresh" onClick={handleRefresh} disabled={state.loading}>
            {state.loading ? '加载中...' : '🔄 换一组'}
          </button>
        </div>
      </header>

      {/* Loading state */}
      {state.loading && (
        <div className="color-picker-loading">
          <div className="spinner" />
          <p>正在获取随机颜色...</p>
        </div>
      )}

      {/* Error state (no fallback colors) */}
      {!state.loading && state.error && state.colors.length === 0 && (
        <div className="color-picker-error">
          <div className="error-icon">⚠️</div>
          <p className="error-message">请求失败：{state.error}</p>
          <button className="btn-retry" onClick={handleRetry}>
            重试
          </button>
        </div>
      )}

      {/* Empty data state */}
      {!state.loading && !state.error && state.colors.length === 0 && (
        <div className="color-picker-empty">
          <div className="empty-icon">🕳️</div>
          <p>未获取到颜色数据</p>
          <button className="btn-retry" onClick={handleRetry}>
            重新获取
          </button>
        </div>
      )}

      {/* Color palette grid */}
      {!state.loading && state.colors.length > 0 && (
        <>
          {state.error && (
            <div className="color-picker-warning">
              <span>⚠️ {state.error}</span>
            </div>
          )}
          <div className="color-grid">
            {state.colors.map((color, index) => (
              <div
                key={index}
                className="color-card"
                style={{ backgroundColor: color.hex }}
              >
                <div
                  className="color-swatch"
                  style={{ backgroundColor: color.hex }}
                  onClick={() => handleCopy(color, 'hex', index)}
                  title="点击复制 HEX"
                >
                  <span className="color-label" style={{ color: getContrastColor(color.hex) }}>
                    {copiedIndex === index && copiedFormat === 'hex' ? '✅ 已复制!' : color.hex}
                  </span>
                </div>
                <div className="color-info">
                  <div
                    className={`color-value ${copiedIndex === index && copiedFormat === 'hex' ? 'copied' : ''}`}
                    onClick={() => handleCopy(color, 'hex', index)}
                    title="点击复制"
                  >
                    <span className="format-label">HEX</span>
                    <span className="format-value">{color.hex}</span>
                  </div>
                  <div
                    className={`color-value ${copiedIndex === index && copiedFormat === 'rgb' ? 'copied' : ''}`}
                    onClick={() => handleCopy(color, 'rgb', index)}
                    title="点击复制"
                  >
                    <span className="format-label">RGB</span>
                    <span className="format-value">{color.rgb.text}</span>
                  </div>
                  <div
                    className={`color-value ${copiedIndex === index && copiedFormat === 'hsl' ? 'copied' : ''}`}
                    onClick={() => handleCopy(color, 'hsl', index)}
                    title="点击复制"
                  >
                    <span className="format-label">HSL</span>
                    <span className="format-value">{color.hsl.text}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/**
 * Helper to determine contrast color for text on a given background
 */
function getContrastColor(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#1a1a2e' : '#ffffff';
}

export default ColorPicker;
