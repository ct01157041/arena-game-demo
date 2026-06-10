# Arena Game Demo — Cocos Creator

依據競技場規則文件（`競技場規則.pdf`），在 Cocos Creator 中以 TypeScript 實作的遊戲 demo。

## 內容

- `assets/scripts/ArenaDemo.ts` — 遊戲核心邏輯
- `assets/scripts/ArenaUIController.ts` — UI 控制
- `assets/scripts/HoverScaleButton.ts` — 可重用互動元件
- `assets/scene.scene` / `prefabs/` — 場景與預製件

> `library/`、`temp/` 等引擎快取未上傳，用 Cocos Creator 開啟專案會自動重建。

## AI 協作方式

提供規則 PDF 讓 AI 規劃遊戲邏輯與元件拆分；在不熟悉的引擎上靠 AI 加速學習曲線，快速做出可動的 demo。
