# Timoney - Technical Specification

## 概要

Timoney は Amazon 上の商品価格を時給に換算し、投資シミュレーション結果を表示する Chrome 拡張機能です。

## 計算ロジック

### 1. 時給換算（労働時間計算）

```
労働時間 = 商品価格（円） / 時給（円）
```

**例）**
- 商品価格：3,000円
- 時給：1,500円
- 労働時間 = 3,000 / 1,500 = 2時間

### 2. 複利投資シミュレーション（10年・年利5%）

```
最終資産 = 元本 × (1 + 利率)^年数
```

**パラメータ**
- 元本：商品価格（円）
- 利率：5%（年）
- 年数：10年

**計算式**
```
最終資産 = 商品価格 × (1.05)^10
```

**例）**
- 商品価格：3,000円
- 最終資産 = 3,000 × (1.05)^10 ≈ 4,886円

## 機能仕様

### Amazon 商品検出

対象ドメイン：
- amazon.jp
- amazon.com
- amazon.co.uk
- amazon.de
- amazon.fr
- amazon.es
- amazon.it

### 価格取得セレクタ

以下のセレクタで価格要素を検出：

```javascript
const priceSelectors = [
  '#tp-price-8-display-old-price',
  'span[data-a-color="price"]',
  '#tp-price-8-display'
];
```

### 購入ボタンセレクタ

以下のボタンで購入フローを検出：

```javascript
const buyButtonSelectors = [
  '#add-to-cart-button',
  '#buy-now-button',
  'input[value="カートに追加"]',
  'input[value="今すぐ買う"]'
];
```

## ユーザーインタラクション

### ホバー判定（1000ms遅延）

1. ユーザーが価格要素上にマウスを乗せる
2. 1000ms（1秒）の遅延を設定
3. 遅延中にマウスが外れた場合は表示しない
4. 遅延後も乗ったままの場合、ツールチップを表示

```javascript
let hoverTimer = null;

element.addEventListener('mouseenter', () => {
  hoverTimer = setTimeout(() => {
    showTooltip();
  }, 1000);
});

element.addEventListener('mouseleave', () => {
  clearTimeout(hoverTimer);
  hideTooltip();
});
```

### ツールチップ追従ロジック

- ツールチップは `position: fixed` で実装
- マウスポジション（offsetX, offsetY）に基づいて位置を調整
- 画面端での端切れを防ぐ処理を実装

```javascript
tooltip.style.position = 'fixed';
tooltip.style.left = (mouseX + 10) + 'px';
tooltip.style.top = (mouseY + 10) + 'px';
```

### ツールチップ表示内容

```
⏱️ 労働時間: X 時間 Y 分
💰 10年後: ¥Z,ZZZ （年利5%複利）
```

## ストレージ仕様

### Chrome Storage API（sync）

```javascript
{
  "hourlyRate": 1500,  // デフォルト：1500円
  "currency": "JPY"    // 通貨（現在は JPY のみ）
}
```

## マニフェスト（Manifest V3）

- 権限：`storage`、`scripting`、`activeTab`
- ホスト権限：Amazon ドメイン（*.amazon.jp など）
- コンテントスクリプト対象：Amazon 商品ページ

## デザイン仕様

### カラーパレット「Cold Reality」

- 背景色：#1a1a1a（深いグレー/黒）
- 文字色：#eee（明るいグレー）
- 警告色（負債）：#d32f2f（赤）
- 投資色（資産）：#4caf50（緑）
- アクセント色：#2196F3（青）

### デザイン原則

- 角丸（border-radius）は使用禁止、直線的なデザイン
- シンプルで視認性重視
- コントラスト重視（暗背景＋明文字）
