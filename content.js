// Timoney Content Script
// Amazon ページで商品価格を検出し、ホバー時に労働時間と投資シミュレーション結果を表示

class Timoney {
  constructor() {
    this.hourlyRate = 1500; // デフォルト時給
    this.hoverTimers = new Map();
    this.activeTooltip = null;
    this.init();
  }

  async init() {
    // ストレージから時給を読み込み
    await this.loadHourlyRate();
    // 価格要素を検出して処理
    this.attachPriceListeners();
    // DOM 変更時の再処理
    this.observeDOMChanges();
  }

  async loadHourlyRate() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['hourlyRate'], (result) => {
        if (result.hourlyRate) {
          this.hourlyRate = result.hourlyRate;
        }
        resolve();
      });
    });
  }

  attachPriceListeners() {
    const priceSelectors = [
      '#tp-price-8-display-old-price',
      'span[data-a-color="price"]',
      '#tp-price-8-display',
      '.a-price-whole',
      '[data-a-price-whole]'
    ];

    priceSelectors.forEach((selector) => {
      const elements = document.querySelectorAll(selector);
      elements.forEach((element) => {
        if (!element.dataset.timoneAttached) {
          this.attachListenerToElement(element);
          element.dataset.timoneAttached = 'true';
        }
      });
    });
  }

  attachListenerToElement(element) {
    const elementId = Math.random().toString(36).substr(2, 9);

    element.style.cursor = 'help';

    element.addEventListener('mouseenter', (e) => {
      const price = this.extractPrice(element);
      if (price === null) return;

      const timer = setTimeout(() => {
        this.showTooltip(price, e);
      }, 1000);

      this.hoverTimers.set(elementId, timer);
    });

    element.addEventListener('mouseleave', () => {
      const timer = this.hoverTimers.get(elementId);
      if (timer) {
        clearTimeout(timer);
        this.hoverTimers.delete(elementId);
      }
      this.hideTooltip();
    });

    element.addEventListener('mousemove', (e) => {
      if (this.activeTooltip) {
        this.positionTooltip(e);
      }
    });
  }

  extractPrice(element) {
    let text = element.textContent.trim();

    // 通貨記号を削除
    text = text.replace(/[¥$€£₹]/g, '').trim();

    // カンマを削除
    text = text.replace(/,/g, '');

    // 小数点以下を削除
    text = text.split('.')[0];

    const price = parseFloat(text);
    return isNaN(price) ? null : Math.round(price);
  }

  calculateLaborTime(price) {
    const hours = Math.floor(price / this.hourlyRate);
    const minutes = Math.round(((price / this.hourlyRate) - hours) * 60);
    return { hours, minutes };
  }

  calculateInvestment(price) {
    // 複利計算：最終資産 = 元本 × (1.05)^10
    const finalAmount = price * Math.pow(1.05, 10);
    return Math.round(finalAmount);
  }

  showTooltip(price, event) {
    this.hideTooltip();

    const { hours, minutes } = this.calculateLaborTime(price);
    const futureValue = this.calculateInvestment(price);
    const gain = futureValue - price;

    const tooltip = document.createElement('div');
    tooltip.className = 'timoney-tooltip';
    tooltip.innerHTML = `
      <div class="timoney-content">
        <div class="timoney-row">
          <span class="timoney-icon">⏱️</span>
          <span class="timoney-label">労働時間:</span>
          <span class="timoney-value">${hours}時間${minutes}分</span>
        </div>
        <div class="timoney-row">
          <span class="timoney-icon">💰</span>
          <span class="timoney-label">10年後:</span>
          <span class="timoney-value timoney-investment">¥${futureValue.toLocaleString()}</span>
        </div>
        <div class="timoney-row timoney-gain">
          <span class="timoney-gain-icon">📈</span>
          <span class="timoney-gain-value">+¥${gain.toLocaleString()}</span>
        </div>
      </div>
    `;

    document.body.appendChild(tooltip);
    this.activeTooltip = tooltip;
    this.positionTooltip(event);
  }

  positionTooltip(event) {
    if (!this.activeTooltip) return;

    const x = event.clientX;
    const y = event.clientY;

    this.activeTooltip.style.left = (x + 10) + 'px';
    this.activeTooltip.style.top = (y + 10) + 'px';

    // 画面右端での端切れ対策
    const rect = this.activeTooltip.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      this.activeTooltip.style.left = (window.innerWidth - rect.width - 10) + 'px';
    }

    // 画面下端での端切れ対策
    if (rect.bottom > window.innerHeight) {
      this.activeTooltip.style.top = (window.innerHeight - rect.height - 10) + 'px';
    }
  }

  hideTooltip() {
    if (this.activeTooltip) {
      this.activeTooltip.remove();
      this.activeTooltip = null;
    }
  }

  observeDOMChanges() {
    const observer = new MutationObserver(() => {
      // 200ms ごとに価格要素を再スキャン
      if (!this._observerTimeout) {
        this._observerTimeout = setTimeout(() => {
          this.attachPriceListeners();
          this._observerTimeout = null;
        }, 200);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
}

// スタイルを注入
function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .timoney-tooltip {
      position: fixed;
      background: #1a1a1a;
      color: #eee;
      padding: 12px;
      border: 1px solid #333;
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
      pointer-events: none;
      white-space: nowrap;
    }

    .timoney-content {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .timoney-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .timoney-icon {
      min-width: 20px;
      text-align: center;
    }

    .timoney-label {
      color: #aaa;
      font-size: 12px;
    }

    .timoney-value {
      color: #fff;
      font-weight: 600;
    }

    .timoney-investment {
      color: #4caf50;
    }

    .timoney-gain {
      border-top: 1px solid #333;
      padding-top: 8px;
      margin-top: 4px;
    }

    .timoney-gain-icon {
      font-size: 14px;
    }

    .timoney-gain-value {
      color: #4caf50;
      font-weight: 600;
      font-size: 14px;
    }
  `;
  document.head.appendChild(style);
}

// ページ読み込み時に初期化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    injectStyles();
    new Timoney();
  });
} else {
  injectStyles();
  new Timoney();
}
