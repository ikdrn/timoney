// Timoney Popup Script
// 時給設定の保存機能

class PopupManager {
  constructor() {
    this.hourlyRateInput = document.getElementById('hourlyRate');
    this.saveBtn = document.getElementById('saveBtn');
    this.statusMessage = document.getElementById('statusMessage');
    this.init();
  }

  async init() {
    // ストレージから現在の時給を読み込み
    await this.loadCurrentHourlyRate();
    // イベントリスナーを設定
    this.attachEventListeners();
  }

  async loadCurrentHourlyRate() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['hourlyRate'], (result) => {
        if (result.hourlyRate) {
          this.hourlyRateInput.value = result.hourlyRate;
        }
        resolve();
      });
    });
  }

  attachEventListeners() {
    this.saveBtn.addEventListener('click', () => {
      this.save();
    });

    // Enter キーで保存
    this.hourlyRateInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.save();
      }
    });
  }

  async save() {
    const value = parseInt(this.hourlyRateInput.value, 10);

    if (isNaN(value) || value <= 0) {
      this.showMessage('有効な時給を入力してください', 'error');
      return;
    }

    // ストレージに保存
    return new Promise((resolve) => {
      chrome.storage.sync.set({ hourlyRate: value }, () => {
        this.showMessage('保存しました', 'success');
        // 1.5秒後にメッセージを消す
        setTimeout(() => {
          this.clearMessage();
        }, 1500);
        resolve();
      });
    });
  }

  showMessage(text, type) {
    this.statusMessage.textContent = text;
    this.statusMessage.className = `status-message status-${type}`;
    this.statusMessage.style.display = 'block';
  }

  clearMessage() {
    this.statusMessage.textContent = '';
    this.statusMessage.className = 'status-message';
    this.statusMessage.style.display = 'none';
  }
}

// ポップアップ読み込み時に初期化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
  });
} else {
  new PopupManager();
}
