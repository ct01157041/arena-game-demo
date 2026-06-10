import { _decorator, Component, Node, Label, Sprite, SpriteFrame, Color, tween, Vec3, UIOpacity, Button, EditBox, Prefab, instantiate } from 'cc';
const { ccclass, property } = _decorator;

// ── 型別定義 ────────────────────────────────────────────────────

type FishStats = {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
    maxDef: number;
};

type BattleTurnLog = {
    attacker: string;
    defender: string;
    damageToDef: number;
    damageToHp: number;
    defenderRemainDef: number;
    defenderRemainHp: number;
};

type BattleResult = {
    winnerId: string;
    loserId: string;
    firstAttackerId: string;
    turns: BattleTurnLog[];
    finalPlayer: FishStats;
    finalEnemy: FishStats;
};

type PrivateRoom = {
    password: string;
    hostFish: FishStats;
    guestFish: FishStats | null;
    betAmount: number;
    status: 'waiting' | 'ready' | 'finished';
};

// ── 組件 ─────────────────────────────────────────────────────────

@ccclass('ArenaUIController')
export class ArenaUIController extends Component {

    // ── 競技場頁面 ────────────────────────────────────────────────
    @property(Node)
    arenaLobbyPage: Node | null = null;

    @property(Node)
    battlePage: Node | null = null;

    @property(Label)
    enemyInfoLabel: Label | null = null;

    @property(Label)
    playerInfoLabel: Label | null = null;

    @property(Label)
    resultLabel: Label | null = null;

    @property(Node)
    battleResultOverlay: Node | null = null;

    @property(Node)
    resultPanel: Node | null = null;

    @property(Sprite)
    resultBg: Sprite | null = null;

    @property(SpriteFrame)
    winBg: SpriteFrame | null = null;

    @property(SpriteFrame)
    loseBg: SpriteFrame | null = null;

    @property(Label)
    resultInfoLabel: Label | null = null;

    /** 配對 / 私人 共用的那顆主按鈕（文字會隨模式切換） */
    @property(Node)
    matchButtonNode: Node | null = null;

    // ── 戰鬥動畫用節點 ────────────────────────────────────────────
    @property(Node)
    playerFishNode: Node | null = null;

    @property(Node)
    enemyFishNode: Node | null = null;

    @property(Node)
    fightButtonNode: Node | null = null;

    @property(Node)
    speedButtonNode: Node | null = null;

    @property(Node)
    skipButtonNode: Node | null = null;

    // ── 私人競技頁面 ──────────────────────────────────────────────
    /** 私人競技大廳頁面 Node */
    @property(Node)
    privateMatchPage: Node | null = null;

    /** 龍骨幣顯示 Label（放在私人競技頁面上） */
    @property(Label)
    coinsLabel: Label | null = null;

    /** 房間狀態訊息 Label */
    @property(Label)
    privateStatusLabel: Label | null = null;

    /** 輸入密碼用的 EditBox */
    @property(EditBox)
    passwordEditBox: EditBox | null = null;

    /** 「建立房間」按鈕節點 */
    @property(Node)
    createRoomButtonNode: Node | null = null;

    /** 「加入房間」按鈕節點 */
    @property(Node)
    joinRoomButtonNode: Node | null = null;

    /** 「開始戰鬥」按鈕節點（房主限定，房間 ready 後才顯示） */
    @property(Node)
    startPrivateBattleButtonNode: Node | null = null;

    // ── 選魚頁面 ──────────────────────────────────────────────────
    @property(Node)
    fishSelectPage: Node | null = null;

    /** 頁面標題，例：「選擇出戰的魚」或「設定防守魚」 */
    @property(Label)
    fishSelectTitleLabel: Label | null = null;

    /** ScrollView 裡的 content 節點（動態生成 FishItem 的父節點） */
    @property(Node)
    fishScrollContent: Node | null = null;

    /** FishItem Prefab */
    @property(Prefab)
    fishItemPrefab: Prefab | null = null;

    /** 顯示目前選中魚的數值 */
    @property(Label)
    fishSelectedInfoLabel: Label | null = null;

    /** 設定防守魚按鈕（放在 ArenaLobbyPage） */
    @property(Node)
    setDefenderButtonNode: Node | null = null;

    /** 顯示目前防守魚的 Label（放在 ArenaLobbyPage） */
    @property(Label)
    defenderInfoLabel: Label | null = null;

    // ── 玩家基礎資料 ──────────────────────────────────────────────
    private playerBase: FishStats = {
        id: 'player_001',
        name: '自己的魚',
        hp: 100,
        maxHp: 100,
        atk: 25,
        def: 40,
        maxDef: 40,
    };

    /** 玩家擁有的魚池（之後從 DB 讀取，現在先 hardcode） */
    private playerFishPool: FishStats[] = [
        { id: 'fish_001', name: '閃電魚', hp: 80,  maxHp: 80,  atk: 35, def: 15, maxDef: 15 },
        { id: 'fish_002', name: '鐵甲魚', hp: 120, maxHp: 120, atk: 15, def: 60, maxDef: 60 },
        { id: 'fish_003', name: '均衡魚', hp: 100, maxHp: 100, atk: 25, def: 40, maxDef: 40 },
        { id: 'fish_004', name: '狂暴魚', hp: 60,  maxHp: 60,  atk: 50, def: 10, maxDef: 10 },
    ];

    /** 目前設定的防守魚（賽季期間固定） */
    private defenderFish: FishStats | null = null;

    private enemyPool: FishStats[] = [
        { id: 'enemy_001', name: '對方的魚A', hp: 50,  maxHp: 50,  atk: 10,  def: 100, maxDef: 100 },
        { id: 'enemy_002', name: '對方的魚B', hp: 60,  maxHp: 60,  atk: 10,  def: 15, maxDef: 15 },
        { id: 'enemy_003', name: '對方的魚C', hp: 100,  maxHp: 40,  atk: 50, def: 50,  maxDef: 50  },
        { id: 'enemy_004', name: '對方的魚D', hp: 70,  maxHp: 70,  atk: 20,  def: 20, maxDef: 20 },
    ];

    // ── 一般戰鬥狀態 ──────────────────────────────────────────────
    private currentPlayer: FishStats | null = null;
    private currentEnemy: FishStats | null = null;
    private lastBattleResult: BattleResult | null = null;
    private playerFishOrigin: Vec3 = new Vec3();
    private enemyFishOrigin: Vec3 = new Vec3();

    // ── 速度 / 跳過 狀態 ──────────────────────────────────────────
    private speedMultiplier: number = 1;
    private _isBattling: boolean = false;
    private _skipRequested: boolean = false;
    private _pendingResolvers: Array<() => void> = [];

    // ── 私人競技狀態 ──────────────────────────────────────────────
    private readonly BET_AMOUNT = 100;
    private dragonCoins: number = 1000;
    /** 本地房間清單（以密碼為 key） */
    private rooms: Map<string, PrivateRoom> = new Map();
    private currentRoom: PrivateRoom | null = null;
    private isRoomHost: boolean = false;
    /** 標記目前是私人競技戰鬥（用來在結算時計算龍骨幣） */
    private _isPrivateBattle: boolean = false;
    /** 大廳目前的模式：arena = 一般配對，private = 私人配對 */
    private _lobbyMode: 'arena' | 'private' = 'arena';

    // ── 選魚狀態 ──────────────────────────────────────────────────
    /** 選魚頁面的用途：attack=出戰, defender=設防守, private=私人競技 */
    private _fishSelectMode: 'attack' | 'defender' | 'private' = 'attack';
    /** 目前在選魚頁面選中的魚 */
    private _selectedFish: FishStats | null = null;

    // ── Lifecycle ─────────────────────────────────────────────────
    start() {
        if (this.arenaLobbyPage) this.arenaLobbyPage.active = true;
        if (this.battlePage) this.battlePage.active = false;
        if (this.privateMatchPage) this.privateMatchPage.active = false;

        if (this.fishSelectPage) this.fishSelectPage.active = false;

        this.defenderFish = null; // 預設未選擇
        this.updateDefenderLabel();
        this.currentPlayer = this.cloneFish(this.playerBase);
        this.currentEnemy = null;
        this.clearResult();
        this.updateSpeedLabel();
        this.updateCoinsLabel();
    }

    // ════════════════════════════════════════════════════════════
    //  一般競技場 按鈕事件
    // ════════════════════════════════════════════════════════════

    onClickMatch() {
        if (this._lobbyMode === 'private') {
            this.onClickGoPrivate();
            return;
        }
        // 一般配對：先選魚
        this.openFishSelectPage('attack');
    }

    /** 右箭頭：切換到私人模式，MatchButton 文字改為「私人」 */
    onClickRightArrow() {
        if (this._lobbyMode === 'private') return;
        this._lobbyMode = 'private';
        this.updateMatchButtonLabel();
    }

    /** 左箭頭：切換回一般模式，MatchButton 文字改回「配對」 */
    onClickLeftArrow() {
        if (this._lobbyMode === 'arena') return;
        this._lobbyMode = 'arena';
        this.updateMatchButtonLabel();
    }

    onClickFight() {
        if (!this.currentPlayer || !this.currentEnemy) {
            if (this.resultLabel) this.resultLabel.string = '還沒配對，先按「配對」。';
            return;
        }

        // 私人競技：房主先攻；一般競技：隨機先攻
        const battleResult = this._isPrivateBattle
            ? this.simulateBattle(this.cloneFish(this.currentPlayer), this.cloneFish(this.currentEnemy), this.currentPlayer)
            : this.simulateBattle(this.cloneFish(this.currentPlayer), this.cloneFish(this.currentEnemy));

        this.lastBattleResult = battleResult;
        // 不在這裡更新 currentPlayer/currentEnemy
        // 讓動畫逐回合更新，最後再設成最終狀態
        this.playBattleAnimation(battleResult);
    }

    onClickToggleSpeed() {
        this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
        this.updateSpeedLabel();
        console.log('[Arena] 速度切換為', this.speedMultiplier + 'x');
    }

    onClickSkip() {
        console.log('[Arena] 跳過按下，isBattling =', this._isBattling);
        if (!this._isBattling) return;
        this._skipRequested = true;

        if (this.playerFishNode) {
            tween(this.playerFishNode).stop();
            this.playerFishNode.setPosition(this.playerFishOrigin);
        }
        if (this.enemyFishNode) {
            tween(this.enemyFishNode).stop();
            this.enemyFishNode.setPosition(this.enemyFishOrigin);
        }

        const pSprite = this.playerFishNode?.getComponent(Sprite);
        const eSprite = this.enemyFishNode?.getComponent(Sprite);
        if (pSprite) pSprite.color = new Color(255, 255, 255, 255);
        if (eSprite) eSprite.color = new Color(255, 255, 255, 255);

        const resolvers = [...this._pendingResolvers];
        this._pendingResolvers = [];
        resolvers.forEach(r => r());
    }

    onClickCloseResult() {
        if (this.battleResultOverlay) this.battleResultOverlay.active = false;

        // 私人競技：結算龍骨幣
        if (this._isPrivateBattle && this.lastBattleResult) {
            const isWin = this.lastBattleResult.winnerId === this.currentPlayer?.id;
            if (isWin) {
                this.dragonCoins += this.BET_AMOUNT * 2;   // 贏回雙倍
                console.log('[Private] 你贏了！+', this.BET_AMOUNT * 2, '龍骨幣');
            } else {
                console.log('[Private] 你輸了。-', this.BET_AMOUNT, '龍骨幣');
            }
            this.updateCoinsLabel();

            if (this.currentRoom) {
                this.currentRoom.status = 'finished';
                this.rooms.delete(this.currentRoom.password);
                this.currentRoom = null;
            }
            this._isPrivateBattle = false;
            this.isRoomHost = false;
        }

        if (this.battlePage) this.battlePage.active = false;
        if (this.arenaLobbyPage) this.arenaLobbyPage.active = true;

        this.currentPlayer = this.cloneFish(this.playerBase);
        this.currentEnemy = null;
        this.lastBattleResult = null;
    }

    // ════════════════════════════════════════════════════════════
    //  私人競技 按鈕事件
    // ════════════════════════════════════════════════════════════

    /** 由 onClickMatch 內部（私人模式）或直接呼叫，進入私人競技大廳 */
    private onClickGoPrivate() {
        if (!this.privateMatchPage) {
            console.warn('[Private] privateMatchPage 未綁定，請在 Inspector 設定');
            return;
        }
        if (this.arenaLobbyPage) this.arenaLobbyPage.active = false;
        this.privateMatchPage.active = true;

        this.currentRoom = null;
        this.isRoomHost = false;
        this.updateCoinsLabel();
        this.setPrivateStatus('請選擇「建立房間」或輸入密碼加入。');
        this.refreshPrivateButtons();
        console.log('[Private] 進入私人競技大廳');
    }

    /** 私人競技大廳左箭頭 → 返回競技場大廳（模式保持私人，讓玩家自己按左箭頭切回） */
    onClickBackFromPrivate() {
        if (this.privateMatchPage) this.privateMatchPage.active = false;
        if (this.arenaLobbyPage) this.arenaLobbyPage.active = true;
        this.currentRoom = null;
        this.isRoomHost = false;
        console.log('[Private] 返回競技場大廳');
    }

    /** 建立房間 */
    onClickCreateRoom() {
        if (this.currentRoom) {
            this.setPrivateStatus('你已在房間內，請先離開。');
            return;
        }
        if (this.dragonCoins < this.BET_AMOUNT) {
            this.setPrivateStatus(`龍骨幣不足（需要 ${this.BET_AMOUNT}），無法建立房間。`);
            return;
        }

        // 產生隨機 4 位數密碼（避免重複）
        let password: string;
        do {
            password = Math.floor(1000 + Math.random() * 9000).toString();
        } while (this.rooms.has(password));

        const room: PrivateRoom = {
            password,
            hostFish: this.cloneFish(this.playerBase),
            guestFish: null,
            betAmount: this.BET_AMOUNT,
            status: 'waiting',
        };

        this.rooms.set(password, room);
        this.currentRoom = room;
        this.isRoomHost = true;

        this.dragonCoins -= this.BET_AMOUNT;
        this.updateCoinsLabel();

        this.setPrivateStatus(
            `房間已建立！\n` +
            `房間密碼：【${password}】\n` +
            `已扣除 ${this.BET_AMOUNT} 龍骨幣\n` +
            `等待對手輸入密碼加入…`
        );
        this.refreshPrivateButtons();
        console.log('[Private] 房間建立，密碼：', password);
    }

    /** 加入房間 */
    onClickJoinRoom() {
        // guest 模式：已在房間就擋掉
        if (this.currentRoom && !this.isRoomHost) {
            this.setPrivateStatus('你已在房間內。');
            return;
        }

        const password = this.passwordEditBox?.string.trim() ?? '';
        if (!password) {
            this.setPrivateStatus('請先輸入密碼。');
            return;
        }

        const room = this.rooms.get(password);
        if (!room) {
            this.setPrivateStatus(`找不到密碼「${password}」的房間。`);
            return;
        }
        if (room.status !== 'waiting') {
            this.setPrivateStatus('此房間已開始或已結束。');
            return;
        }

        // 指派 AI 對手作為 guest
        room.guestFish = this.cloneFish(this.pickRandomEnemy());
        room.status = 'ready';

        // 單機測試：host 模擬對手加入，不重複扣幣
        const isSimulatingAsHost = this.isRoomHost && this.currentRoom?.password === password;
        if (!isSimulatingAsHost) {
            if (this.dragonCoins < this.BET_AMOUNT) {
                this.setPrivateStatus(`龍骨幣不足（需要 ${this.BET_AMOUNT}），無法加入。`);
                return;
            }
            this.dragonCoins -= this.BET_AMOUNT;
            this.updateCoinsLabel();
            this.currentRoom = room;
            this.isRoomHost = false;
        }

        this.setPrivateStatus(
            `對手已加入！\n對戰雙方就緒。\n` +
            (isSimulatingAsHost ? '' : `已扣除 ${this.BET_AMOUNT} 龍骨幣\n`) +
            `房主可以按「開始戰鬥」。`
        );
        this.refreshPrivateButtons();
        console.log('[Private] 加入房間：', password);
    }

    /** 開始戰鬥（房主限定）：先選魚 */
    onClickStartPrivateBattle() {
        if (!this.currentRoom || this.currentRoom.status !== 'ready') return;
        if (!this.isRoomHost || !this.currentRoom.guestFish) return;
        this.openFishSelectPage('private');
    }

    /** 選魚確認後真正進入戰鬥（私人競技） */
    private startPrivateBattleWithFish(selectedFish: FishStats) {
        const hostFish  = this.cloneFish(selectedFish);
        const guestFish = this.cloneFish(this.currentRoom!.guestFish!);

        // 更新房間的 hostFish 為選定的魚
        this.currentRoom!.hostFish = hostFish;

        this.currentPlayer = hostFish;
        this.currentEnemy  = guestFish;
        this._isPrivateBattle = true;
        this.updateBattleInfo();

        if (this.playerFishNode) this.playerFishOrigin = this.playerFishNode.position.clone();
        if (this.enemyFishNode)  this.enemyFishOrigin  = this.enemyFishNode.position.clone();

        if (this.privateMatchPage) this.privateMatchPage.active = false;
        if (this.battlePage) this.battlePage.active = true;
        if (this.resultLabel) this.resultLabel.string = '已就緒，按「戰鬥」開始（房主先攻）。';

        console.log('[Private] 進入戰鬥頁面，等待按下戰鬥');
    }

    // ════════════════════════════════════════════════════════════
    //  選魚頁面
    // ════════════════════════════════════════════════════════════

    /**
     * 開啟選魚頁面
     * mode: 'attack' = 一般配對出戰, 'defender' = 設定防守魚, 'private' = 私人競技出戰
     */
    private openFishSelectPage(mode: 'attack' | 'defender' | 'private') {
        if (!this.fishItemPrefab || !this.fishScrollContent) {
            console.warn('[FishSelect] fishItemPrefab 或 fishScrollContent 未綁定');
            return;
        }

        this._fishSelectMode = mode;
        this._selectedFish = null;

        if (this.fishSelectTitleLabel) {
            this.fishSelectTitleLabel.string =
                mode === 'defender' ? '設定防守魚' : '選擇出戰的魚';
        }

        if (this.fishSelectedInfoLabel) this.fishSelectedInfoLabel.string = '請選擇一隻魚';

        // 清除舊的 item
        this.fishScrollContent.removeAllChildren();

        // 動態生成每隻魚的 item
        this.playerFishPool.forEach((fish, index) => {
            const item = instantiate(this.fishItemPrefab!);
            this.fishScrollContent!.addChild(item);

            // 設定 Label 文字
            const label = item.getComponentInChildren(Label);
            if (label) label.string = `${fish.name}\nHP：${fish.hp}\nATK：${fish.atk}\nDEF：${fish.def}`;

            // 綁定點擊（Button 可能在根節點或子節點）
            const btnNode = item.getComponent(Button) ? item
                          : item.getComponentInChildren(Button)?.node ?? item;
            btnNode.on(Button.EventType.CLICK, () => this.selectFishByIndex(index), this);
        });

        // 頁面切換
        if (this.arenaLobbyPage) this.arenaLobbyPage.active = false;
        if (this.privateMatchPage) this.privateMatchPage.active = false;
        if (this.fishSelectPage) this.fishSelectPage.active = true;
    }

    /** 點選某隻魚 */
    private selectFishByIndex(index: number) {
        if (index >= this.playerFishPool.length) return;
        this._selectedFish = this.playerFishPool[index];

        if (this.fishSelectedInfoLabel) {
            const f = this._selectedFish;
            this.fishSelectedInfoLabel.string =
                `${f.name}\n生命：${f.hp}　攻擊：${f.atk}　防禦：${f.def}`;
        }

        // 視覺反饋：選中縮放，其他恢復
        if (this.fishScrollContent) {
            this.fishScrollContent.children.forEach((node, i) => {
                tween(node).stop();
                const scale = i === index ? 1.08 : 1.0;
                tween(node).to(0.08, { scale: new Vec3(scale, scale, 1) }).start();
            });
        }
    }

    /** 確認選魚 */
    onClickConfirmFishSelect() {
        if (!this._selectedFish) {
            if (this.fishSelectedInfoLabel) this.fishSelectedInfoLabel.string = '請先選一隻魚！';
            return;
        }

        const fish = this._selectedFish;
        if (this.fishSelectPage) this.fishSelectPage.active = false;

        if (this._fishSelectMode === 'attack') {
            // 一般配對：用選的魚進戰鬥頁
            this.currentPlayer = this.cloneFish(fish);
            this.currentEnemy  = this.cloneFish(this.pickRandomEnemy());
            this.lastBattleResult = null;
            this.updateBattleInfo();

            if (this.battlePage) this.battlePage.active = true;
            if (this.playerFishNode) this.playerFishOrigin = this.playerFishNode.position.clone();
            if (this.enemyFishNode)  this.enemyFishOrigin  = this.enemyFishNode.position.clone();
            if (this.resultLabel) this.resultLabel.string = '已配對成功，按「戰鬥」開始。';
            console.log('[Arena] 配對成功，出戰：', fish.name);

        } else if (this._fishSelectMode === 'defender') {
            // 設定防守魚
            this.defenderFish = this.cloneFish(fish);
            this.updateDefenderLabel();
            if (this.arenaLobbyPage) this.arenaLobbyPage.active = true;
            console.log('[Arena] 防守魚設定為：', fish.name);

        } else if (this._fishSelectMode === 'private') {
            // 私人競技：用選的魚開打
            this.startPrivateBattleWithFish(fish);
        }
    }

    /** 取消選魚，回到來源頁面 */
    onClickCancelFishSelect() {
        if (this.fishSelectPage) this.fishSelectPage.active = false;

        if (this._fishSelectMode === 'private') {
            if (this.privateMatchPage) this.privateMatchPage.active = true;
        } else {
            if (this.arenaLobbyPage) this.arenaLobbyPage.active = true;
        }
    }

    /** 設定防守魚（大廳按鈕） */
    onClickSetDefender() {
        this.openFishSelectPage('defender');
    }

    // ════════════════════════════════════════════════════════════
    //  逐回合戰鬥動畫
    // ════════════════════════════════════════════════════════════

    private async playBattleAnimation(result: BattleResult) {
        this._isBattling = true;
        this._skipRequested = false;
        this._pendingResolvers = [];

        this.setFightButtonEnabled(false);
        if (this.resultLabel) this.resultLabel.string = '戰鬥中…';

        const playerName = this.currentPlayer?.name ?? '';

        for (let i = 0; i < result.turns.length; i++) {
            if (this._skipRequested) break;

            const turn = result.turns[i];
            const isPlayerAttacking = turn.attacker === playerName;

            const attackerNode = isPlayerAttacking ? this.playerFishNode : this.enemyFishNode;
            const attackDir    = isPlayerAttacking ? 1 : -1;
            if (attackerNode) await this.playAttackAnim(attackerNode, attackDir);

            if (this._skipRequested) break;

            const defenderNode = isPlayerAttacking ? this.enemyFishNode : this.playerFishNode;
            if (defenderNode) {
                await Promise.all([
                    this.playShakeAnim(defenderNode),
                    this.playFlashAnim(defenderNode),
                ]);
            }

            this.updateBattleInfoFromTurn(turn, isPlayerAttacking);
            await this.delay(0.35);
        }

        this._isBattling = false;
        this._skipRequested = false;
        this._pendingResolvers = [];

        // 動畫結束，套用最終狀態
        this.currentPlayer = result.finalPlayer;
        this.currentEnemy  = result.finalEnemy;
        this.updateBattleInfo();
        this.showBattleResultOverlay(result);
        this.setFightButtonEnabled(true);
        console.log('[Arena] 戰鬥完成', result);
    }

    // ════════════════════════════════════════════════════════════
    //  動畫方法
    // ════════════════════════════════════════════════════════════

    private registerResolver(resolve: () => void): () => void {
        this._pendingResolvers.push(resolve);
        return () => {
            const idx = this._pendingResolvers.indexOf(resolve);
            if (idx !== -1) this._pendingResolvers.splice(idx, 1);
            resolve();
        };
    }

    private playAttackAnim(node: Node, direction: number): Promise<void> {
        if (this._skipRequested) return Promise.resolve();
        return new Promise(resolve => {
            const done   = this.registerResolver(resolve);
            const origin = node.position.clone();
            const rushX  = origin.x + 55 * direction;
            const dur    = 0.10 / this.speedMultiplier;
            tween(node)
                .to(dur, { position: new Vec3(rushX, origin.y, origin.z) })
                .to(dur, { position: origin })
                .call(done)
                .start();
        });
    }

    private playShakeAnim(node: Node): Promise<void> {
        if (this._skipRequested) return Promise.resolve();
        return new Promise(resolve => {
            const done = this.registerResolver(resolve);
            const o    = node.position.clone();
            const dur  = 0.04 / this.speedMultiplier;
            tween(node)
                .to(dur, { position: new Vec3(o.x - 9, o.y, o.z) })
                .to(dur, { position: new Vec3(o.x + 9, o.y, o.z) })
                .to(dur, { position: new Vec3(o.x - 6, o.y, o.z) })
                .to(dur, { position: new Vec3(o.x + 6, o.y, o.z) })
                .to(dur, { position: o })
                .call(done)
                .start();
        });
    }

    private playFlashAnim(node: Node): Promise<void> {
        const sprite = node.getComponent(Sprite);
        if (!sprite || this._skipRequested) return Promise.resolve();
        return new Promise(resolve => {
            const done      = this.registerResolver(resolve);
            const origColor = sprite.color.clone();
            sprite.color    = new Color(255, 80, 80, 255);
            tween(sprite)
                .delay(0.12 / this.speedMultiplier)
                .call(() => { sprite.color = origColor; done(); })
                .start();
        });
    }

    private delay(seconds: number): Promise<void> {
        if (this._skipRequested) return Promise.resolve();
        return new Promise(resolve => {
            const done = this.registerResolver(resolve);
            this.scheduleOnce(done, seconds / this.speedMultiplier);
        });
    }

    // ════════════════════════════════════════════════════════════
    //  結果 Overlay
    // ════════════════════════════════════════════════════════════

    private showBattleResultOverlay(result: BattleResult) {
        const playerId = this.currentPlayer?.id ?? '';
        const isWin = result.winnerId === playerId;

        const firstAttackerName =
            result.firstAttackerId === playerId
                ? (this.currentPlayer?.name ?? '我方')
                : this.currentEnemy?.name ?? '對手';

        if (this.resultBg) {
            this.resultBg.spriteFrame = isWin ? this.winBg : this.loseBg;
        }

        const textColor = isWin
            ? new Color(0, 0, 0, 255)
            : new Color(255, 255, 255, 255);

        if (this.resultInfoLabel) {
            let info =
                `先攻：${firstAttackerName}\n` +
                `總回合數：${result.turns.length}\n` +
                `我方剩餘生命：${result.finalPlayer.hp}/${result.finalPlayer.maxHp}\n` +
                `我方剩餘防禦：${result.finalPlayer.def}/${result.finalPlayer.maxDef}\n` +
                `對方剩餘生命：${result.finalEnemy.hp}/${result.finalEnemy.maxHp}\n` +
                `對方剩餘防禦：${result.finalEnemy.def}/${result.finalEnemy.maxDef}`;

            // 私人競技加上龍骨幣結算預覽
            if (this._isPrivateBattle) {
                const coinsChange = isWin
                    ? `+${this.BET_AMOUNT * 2} 龍骨幣`
                    : `-${this.BET_AMOUNT} 龍骨幣`;
                info += `\n${isWin ? '🏆 勝利！' : '💀 落敗'}  ${coinsChange}`;
            }

            this.resultInfoLabel.string = info;
            this.resultInfoLabel.color  = textColor;
        }

        if (this.battleResultOverlay) this.battleResultOverlay.active = true;

        if (this.resultPanel) {
            tween(this.resultPanel).stop();
            if (isWin) {
                this.resultPanel.setScale(0.8, 0.8, 1);
                tween(this.resultPanel)
                    .to(0.18, { scale: new Vec3(1.08, 1.08, 1) })
                    .to(0.10, { scale: new Vec3(1.0,  1.0,  1) })
                    .start();
            } else {
                const opacity =
                    this.resultPanel.getComponent(UIOpacity) ||
                    this.resultPanel.addComponent(UIOpacity);
                opacity.opacity = 0;
                tween(opacity).to(0.25, { opacity: 255 }).start();
            }
        }
    }

    // ════════════════════════════════════════════════════════════
    //  UI 更新輔助
    // ════════════════════════════════════════════════════════════

    private updateBattleInfoFromTurn(turn: BattleTurnLog, isPlayerAttacking: boolean) {
        if (!this.currentPlayer || !this.currentEnemy) return;
        if (isPlayerAttacking) {
            this.currentEnemy.hp  = turn.defenderRemainHp;
            this.currentEnemy.def = turn.defenderRemainDef;
        } else {
            this.currentPlayer.hp  = turn.defenderRemainHp;
            this.currentPlayer.def = turn.defenderRemainDef;
        }
        this.updateBattleInfo();
    }

    private updateBattleInfo() {
        if (this.playerInfoLabel && this.currentPlayer) {
            this.playerInfoLabel.string =
                `${this.currentPlayer.name}\n` +
                `生命 = ${this.currentPlayer.hp}/${this.currentPlayer.maxHp}\n` +
                `攻擊 = ${this.currentPlayer.atk}\n` +
                `防禦 = ${this.currentPlayer.def}/${this.currentPlayer.maxDef}`;
        }
        if (this.enemyInfoLabel) {
            if (this.currentEnemy) {
                this.enemyInfoLabel.string =
                    `${this.currentEnemy.name}\n` +
                    `生命 = ${this.currentEnemy.hp}/${this.currentEnemy.maxHp}\n` +
                    `攻擊 = ${this.currentEnemy.atk}\n` +
                    `防禦 = ${this.currentEnemy.def}/${this.currentEnemy.maxDef}`;
            } else {
                this.enemyInfoLabel.string =
                    `對方的魚\n生命 = ???/???\n攻擊 = ???/???\n防禦 = ???/???`;
            }
        }
    }

    private updateMatchButtonLabel() {
        if (!this.matchButtonNode) return;
        const label = this.matchButtonNode.getComponentInChildren(Label);
        if (label) label.string = this._lobbyMode === 'private' ? '私人' : '配對';
    }

    private updateDefenderLabel() {
        if (!this.defenderInfoLabel) return;
        if (this.defenderFish) {
            const f = this.defenderFish;
            this.defenderInfoLabel.string = `防守魚：${f.name}\nHP ${f.hp}　ATK ${f.atk}　DEF ${f.def}`;
        } else {
            this.defenderInfoLabel.string = '防守魚：[未選擇]';
        }
    }

    private updateCoinsLabel() {
        if (this.coinsLabel) {
            this.coinsLabel.string = `龍骨幣：${this.dragonCoins}`;
        }
    }

    private setPrivateStatus(msg: string) {
        if (this.privateStatusLabel) {
            this.privateStatusLabel.string = msg;
        }
    }

    /**
     * 根據目前房間狀態更新私人競技的按鈕 interactable / active：
     * - 不在房間中：建立 / 加入 可用；開始戰鬥隱藏
     * - 在房間等待中（host）：建立 / 加入 停用；開始戰鬥隱藏（等對手加入）
     * - 房間 ready（host）：建立 / 加入 停用；開始戰鬥顯示
     * - 在房間中（guest）：建立 / 加入 停用；開始戰鬥隱藏
     */
    private refreshPrivateButtons() {
        const inRoom   = this.currentRoom !== null;
        const isReady  = this.currentRoom?.status === 'ready';
        const canStart = inRoom && isReady && this.isRoomHost;

        const setBtnInteractable = (node: Node | null, val: boolean) => {
            if (!node) return;
            const btn = node.getComponent(Button);
            if (btn) btn.interactable = val;
        };

        const isHostWaiting = this.isRoomHost && this.currentRoom?.status === 'waiting';
        setBtnInteractable(this.createRoomButtonNode, !inRoom);
        // host 等待中時 join 保持可用（讓 host 可以在單機上模擬對手加入）
        setBtnInteractable(this.joinRoomButtonNode, !inRoom || isHostWaiting);

        if (this.startPrivateBattleButtonNode) {
            this.startPrivateBattleButtonNode.active = canStart;
        }
    }

    // ════════════════════════════════════════════════════════════
    //  戰鬥模擬
    // ════════════════════════════════════════════════════════════

    /**
     * @param forceFirst 指定先攻方（私人競技房主先攻用），不傳則隨機
     */
    private simulateBattle(player: FishStats, enemy: FishStats, forceFirst?: FishStats): BattleResult {
        let attacker: FishStats;
        if (forceFirst) {
            attacker = forceFirst.id === player.id ? player : enemy;
        } else {
            attacker = Math.random() < 0.5 ? player : enemy;
        }

        let defender = attacker.id === player.id ? enemy : player;
        const firstAttackerId = attacker.id;
        const turns: BattleTurnLog[] = [];

        while (player.hp > 0 && enemy.hp > 0) {
            const rawDamage = attacker.atk;
            let damageToDef = 0;
            let damageToHp  = 0;

            if (defender.def > 0) {
                damageToDef  = Math.min(defender.def, rawDamage);
                defender.def -= damageToDef;
                const rem = rawDamage - damageToDef;
                if (rem > 0) {
                    damageToHp  = rem;
                    defender.hp = Math.max(0, defender.hp - damageToHp);
                }
            } else {
                damageToHp  = rawDamage;
                defender.hp = Math.max(0, defender.hp - damageToHp);
            }

            turns.push({
                attacker: attacker.name,
                defender: defender.name,
                damageToDef,
                damageToHp,
                defenderRemainDef: defender.def,
                defenderRemainHp: defender.hp,
            });

            if (defender.hp <= 0) break;

            const temp = attacker;
            attacker = defender;
            defender = temp;
        }

        const winner = player.hp > 0 ? player : enemy;
        const loser  = player.hp > 0 ? enemy  : player;

        return {
            winnerId: winner.id,
            loserId: loser.id,
            firstAttackerId,
            turns,
            finalPlayer: player,
            finalEnemy: enemy,
        };
    }

    // ════════════════════════════════════════════════════════════
    //  其他輔助
    // ════════════════════════════════════════════════════════════

    private pickRandomEnemy(): FishStats {
        return this.enemyPool[Math.floor(Math.random() * this.enemyPool.length)];
    }

    private setFightButtonEnabled(enabled: boolean) {
        if (!this.fightButtonNode) return;
        const btn = this.fightButtonNode.getComponent(Button);
        if (btn) btn.interactable = enabled;
    }

    private updateSpeedLabel() {
        if (!this.speedButtonNode) return;
        const label = this.speedButtonNode.getComponentInChildren(Label);
        if (label) label.string = this.speedMultiplier === 1 ? '1x' : '2x';
    }

    private clearResult() {
        if (this.resultLabel) this.resultLabel.string = '';
    }

    private cloneFish(fish: FishStats): FishStats {
        return {
            id: fish.id, name: fish.name,
            hp: fish.hp, maxHp: fish.maxHp,
            atk: fish.atk,
            def: fish.def, maxDef: fish.maxDef,
        };
    }
}
