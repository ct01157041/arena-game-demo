import { _decorator, Component, Label, Button } from 'cc';
const { ccclass, property } = _decorator;

type RoleStats = {
    id: string;
    name: string;
    hp: number;
    atk: number;
    def: number;
    weeklyScore: number;
    winStreak: number;
    matchedToday: string[];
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
};

@ccclass('ArenaDemo')
export class ArenaDemo extends Component {
    @property(Label)
    playerInfoLabel: Label | null = null;

    @property(Label)
    opponentInfoLabel: Label | null = null;

    @property(Label)
    battleLogLabel: Label | null = null;

    @property(Label)
    rankLabel: Label | null = null;

    @property(Label)
    settleLabel: Label | null = null;

    @property(Button)
    matchButton: Button | null = null;

    @property(Button)
    resetDayButton: Button | null = null;

    @property(Button)
    settleWeekButton: Button | null = null;

    private player: RoleStats = {
        id: 'P001',
        name: '你',
        hp: 100,
        atk: 25,
        def: 40,
        weeklyScore: 0,
        winStreak: 0,
        matchedToday: [],
    };

    private opponentPool: RoleStats[] = [
        { id: 'P101', name: '玩家A', hp: 120, atk: 18, def: 50, weeklyScore: 5, winStreak: 0, matchedToday: [] },
        { id: 'P102', name: '玩家B', hp: 90, atk: 30, def: 20, weeklyScore: 3, winStreak: 0, matchedToday: [] },
        { id: 'P103', name: '玩家C', hp: 110, atk: 22, def: 35, weeklyScore: 8, winStreak: 0, matchedToday: [] },
        { id: 'P104', name: '玩家D', hp: 80, atk: 35, def: 15, weeklyScore: 10, winStreak: 0, matchedToday: [] },
        { id: 'P105', name: '玩家E', hp: 130, atk: 15, def: 60, weeklyScore: 6, winStreak: 0, matchedToday: [] },
    ];

    private currentOpponent: RoleStats | null = null;
    private rankList: RoleStats[] = [];

    start() {
        this.bindButtons();
        this.refreshAllUI();
    }

    private bindButtons() {
        this.matchButton?.node.on(Button.EventType.CLICK, this.onClickMatch, this);
        this.resetDayButton?.node.on(Button.EventType.CLICK, this.onClickResetDay, this);
        this.settleWeekButton?.node.on(Button.EventType.CLICK, this.onClickSettleWeek, this);
    }

    private onClickMatch() {
        this.settleLabel && (this.settleLabel.string = '');

        const opponent = this.pickRandomOpponent();
        if (!opponent) {
            this.battleLogLabel && (this.battleLogLabel.string = '今天可配對的對手都打過了。');
            this.currentOpponent = null;
            this.refreshAllUI();
            return;
        }

        this.currentOpponent = this.cloneRole(opponent);

        const battleResult = this.simulateBattle(
            this.cloneRole(this.player),
            this.cloneRole(this.currentOpponent)
        );

        const isPlayerWin = battleResult.winnerId === this.player.id;

        this.player.matchedToday.push(this.currentOpponent.id);

        if (isPlayerWin) {
            this.player.winStreak += 1;
            const gain = this.calculateScoreByStreak(this.player.winStreak);
            this.player.weeklyScore += gain;
        } else {
            this.player.winStreak = 0;
        }

        this.updateRankBoard();
        this.renderBattleLog(battleResult);
        this.refreshAllUI();
    }

    private onClickResetDay() {
        this.player.matchedToday = [];
        this.battleLogLabel && (this.battleLogLabel.string = '已重置每日配對紀錄。');
        this.refreshAllUI();
    }

    private onClickSettleWeek() {
        this.updateRankBoard();

        const rewardTable = [
            { rank: 1, reward: '鑽石 x1000' },
            { rank: 2, reward: '鑽石 x500' },
            { rank: 3, reward: '鑽石 x300' },
            { rank: 4, reward: '金幣 x10000' },
            { rank: 5, reward: '金幣 x5000' },
        ];

        let resultText = '【本週結算】\n';
        for (let i = 0; i < this.rankList.length; i++) {
            const role = this.rankList[i];
            const rank = i + 1;
            const reward = rewardTable.find(r => r.rank === rank)?.reward ?? '無獎勵';
            resultText += `${rank}. ${role.name} - ${role.weeklyScore} 分 - ${reward}\n`;
        }

        if (this.settleLabel) {
            this.settleLabel.string = resultText;
        }
    }

    private pickRandomOpponent(): RoleStats | null {
        const available = this.opponentPool.filter(
            p => !this.player.matchedToday.includes(p.id)
        );

        if (available.length === 0) return null;

        const randomIndex = Math.floor(Math.random() * available.length);
        return available[randomIndex];
    }

    private simulateBattle(a: RoleStats, b: RoleStats): BattleResult {
        let attacker = Math.random() < 0.5 ? a : b;
        let defender = attacker.id === a.id ? b : a;
        const firstAttackerId = attacker.id;

        const turns: BattleTurnLog[] = [];

        while (a.hp > 0 && b.hp > 0) {
            const rawDamage = attacker.atk;
            let damageToDef = 0;
            let damageToHp = 0;

            if (defender.def > 0) {
                damageToDef = Math.min(defender.def, rawDamage);
                defender.def -= damageToDef;

                const remainDamage = rawDamage - damageToDef;
                if (remainDamage > 0) {
                    damageToHp = remainDamage;
                    defender.hp = Math.max(0, defender.hp - damageToHp);
                }
            } else {
                damageToHp = rawDamage;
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

            if (defender.hp <= 0) {
                break;
            }

            const temp = attacker;
            attacker = defender;
            defender = temp;
        }

        const winner = a.hp > 0 ? a : b;
        const loser = a.hp > 0 ? b : a;

        return {
            winnerId: winner.id,
            loserId: loser.id,
            firstAttackerId,
            turns,
        };
    }

    private calculateScoreByStreak(streak: number): number {
        if (streak >= 4) return 3;
        if (streak >= 2) return 2;
        return 1;
    }

    private updateRankBoard() {
        const tempList: RoleStats[] = [
            this.cloneRole(this.player),
            ...this.opponentPool.map(p => this.cloneRole(p)),
        ];

        tempList.sort((a, b) => b.weeklyScore - a.weeklyScore);
        this.rankList = tempList;
    }

    private renderBattleLog(result: BattleResult) {
        const isPlayerWin = result.winnerId === this.player.id;
        let text = `【戰鬥結果】\n`;
        text += `先攻：${result.firstAttackerId === this.player.id ? this.player.name : this.currentOpponent?.name}\n\n`;

        result.turns.forEach((turn, index) => {
            text += `回合 ${index + 1}\n`;
            text += `${turn.attacker} 攻擊 ${turn.defender}\n`;
            text += `扣防禦：${turn.damageToDef}，扣生命：${turn.damageToHp}\n`;
            text += `${turn.defender} 剩 DEF=${turn.defenderRemainDef} / HP=${turn.defenderRemainHp}\n\n`;
        });

        text += isPlayerWin ? `你贏了！\n` : `你輸了。\n`;
        text += `目前連勝：${this.player.winStreak}\n`;
        text += `本週積分：${this.player.weeklyScore}`;

        if (this.battleLogLabel) {
            this.battleLogLabel.string = text;
        }
    }

    private refreshAllUI() {
        if (this.playerInfoLabel) {
            this.playerInfoLabel.string =
                `【玩家資訊】\n` +
                `名稱：${this.player.name}\n` +
                `HP：${this.player.hp}\n` +
                `ATK：${this.player.atk}\n` +
                `DEF：${this.player.def}\n` +
                `本週積分：${this.player.weeklyScore}\n` +
                `連勝：${this.player.winStreak}\n` +
                `今日已配對：${this.player.matchedToday.join(', ') || '無'}`;
        }

        if (this.opponentInfoLabel) {
            if (this.currentOpponent) {
                this.opponentInfoLabel.string =
                    `【本次對手】\n` +
                    `名稱：${this.currentOpponent.name}\n` +
                    `HP：${this.currentOpponent.hp}\n` +
                    `ATK：${this.currentOpponent.atk}\n` +
                    `DEF：${this.currentOpponent.def}`;
            } else {
                this.opponentInfoLabel.string = '【本次對手】\n尚未配對';
            }
        }

        this.updateRankBoard();

        if (this.rankLabel) {
            let rankText = '【排行榜】\n';
            this.rankList.forEach((role, index) => {
                rankText += `${index + 1}. ${role.name} - ${role.weeklyScore} 分\n`;
            });
            this.rankLabel.string = rankText;
        }
    }

    private cloneRole(role: RoleStats): RoleStats {
        return {
            id: role.id,
            name: role.name,
            hp: role.hp,
            atk: role.atk,
            def: role.def,
            weeklyScore: role.weeklyScore,
            winStreak: role.winStreak,
            matchedToday: [...role.matchedToday],
        };
    }
}