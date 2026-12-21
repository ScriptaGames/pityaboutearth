/**
 * Displays an interactive orbital upgrade selection overlay between barrage waves.
 * Pauses the Phaser simulation while the player chooses one of three upgrades.
 */
class UpgradeModal {
    constructor(playState) {
        this.playState = playState;
        this.game = playState.game;
        this.group = null;
        this.cards = [];
        this.isOpen = false;
        this._boundOnDown = null;
        this._boundOnKeyDown = null;
    }

    /**
     * Returns the list of upgrades currently eligible for selection.
     * @returns {Array<Object>}
     */
    getAvailableUpgrades() {
        const state = this.playState;
        const currentScore = state.getScore();
        const upgrades = [];

        if (state.upgrades.barrierWidth < config.UPGRADE_BARRIER_MAX && currentScore >= config.UPGRADE_BARRIER_COST) {
            upgrades.push({
                id: 'barrier',
                title: 'WIDER BARRIER',
                subtitle: '+18% Arc Coverage',
                cost: config.UPGRADE_BARRIER_COST,
                color: 0x38bdf8,
                iconKey: 'barrier',
                iconScale: 0.42,
            });
        }

        if (state.upgrades.boomScale < config.UPGRADE_BOOM_MAX && currentScore >= config.UPGRADE_BOOM_COST) {
            upgrades.push({
                id: 'blast',
                title: 'LARGER BLAST',
                subtitle: '+14% Missile Radius',
                cost: config.UPGRADE_BOOM_COST,
                color: 0xf97316,
                iconKey: 'missile-boom',
                iconScale: 1.1,
            });
        }

        if (state.upgrades.transportRate > config.UPGRADE_TRANSPORT_MIN_RATE && currentScore >= config.UPGRADE_TRANSPORT_COST) {
            upgrades.push({
                id: 'shuttle',
                title: 'FASTER SHUTTLES',
                subtitle: '+10% Launch Speed',
                cost: config.UPGRADE_TRANSPORT_COST,
                color: 0x4ade80,
                iconKey: 'transport-sheet',
                iconScale: 0.85,
            });
        }

        if (state.stats.earthHP < config.EARTH_HP && currentScore >= config.UPGRADE_REPAIR_COST) {
            upgrades.push({
                id: 'repair',
                title: 'ORBITAL REPAIR',
                subtitle: `+${config.UPGRADE_REPAIR_AMOUNT} Earth HP`,
                cost: config.UPGRADE_REPAIR_COST,
                color: 0x60a5fa,
                iconKey: 'earth-small',
                iconScale: 1.6,
            });
        }

        return upgrades;
    }

    /**
     * Opens the upgrade modal if at least one upgrade is available.
     * @returns {boolean} True if the modal was opened.
     */
    open() {
        if (this.isOpen) return false;

        const pool = this.getAvailableUpgrades();
        if (pool.length === 0) return false;

        const choices = Phaser.ArrayUtils.shuffle(pool.slice()).slice(0, 3);

        this.isOpen = true;
        this.playState.upgradeModalActive = true;
        this.game.paused = true;

        this.group = this.game.add.group();
        this.cards = [];

        const cx = this.game.world.centerX;
        const cy = this.game.world.centerY;

        // Dimmed backdrop
        const backdrop = this.game.add.graphics(0, 0, this.group);
        backdrop.beginFill(0x050814, 0.84);
        backdrop.drawRect(0, 0, this.game.world.width, this.game.world.height);
        backdrop.endFill();

        // Header text using the game's retro font
        const fontSet = `! "#$%^'()* +,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\]^_abcdefghijklmnopqrstuvwxyz{|}~`;
        const headerFont = this.game.add.retroFont('gelatin-font', 70, 110, fontSet, 18, 0, 0);
        headerFont.text = 'ORBITAL UPGRADE';
        const header = this.game.add.image(cx, cy - 330, headerFont, null, this.group);
        header.anchor.set(0.5, 0.5);
        header.scale.set(0.75, 0.75);
        header.tint = 0x38bdf8;

        const subPrompt = this.game.add.text(
            cx,
            cy - 245,
            `Score: ${this.playState.getScore()}  |  Click or press 1-${choices.length} (ESC to skip)`,
            {
                font: 'bold 28px monospace',
                fill: '#cbd5e1',
                align: 'center',
            },
            this.group
        );
        subPrompt.anchor.set(0.5, 0.5);

        // Render upgrade cards
        const cardW = 320;
        const cardH = 420;
        const gap = 36;
        const totalW = choices.length * cardW + (choices.length - 1) * gap;
        const startX = cx - totalW / 2 + cardW / 2;

        choices.forEach((upgrade, index) => {
            const cardX = startX + index * (cardW + gap);
            const cardY = cy + 30;
            this.createCard(upgrade, index, cardX, cardY, cardW, cardH);
        });

        this._boundOnDown = (pointer) => this.handlePointerDown(pointer);
        this.game.input.onDown.add(this._boundOnDown, this);

        this._boundOnKeyDown = (event) => this.handleKeyDown(event);
        window.addEventListener('keydown', this._boundOnKeyDown);

        return true;
    }

    createCard(upgrade, index, x, y, width, height) {
        const bg = this.game.add.graphics(x - width / 2, y - height / 2, this.group);
        bg.beginFill(0x0f172a, 0.96);
        bg.lineStyle(4, upgrade.color, 1);
        bg.drawRoundedRect(0, 0, width, height, 16);
        bg.endFill();

        const keyBadge = this.game.add.text(
            x - width / 2 + 22,
            y - height / 2 + 18,
            `[${index + 1}]`,
            {
                font: 'bold 24px monospace',
                fill: '#94a3b8',
            },
            this.group
        );
        keyBadge.anchor.set(0, 0);

        const icon = this.game.add.sprite(x, y - 75, upgrade.iconKey, 0, this.group);
        icon.anchor.set(0.5, 0.5);
        icon.scale.set(upgrade.iconScale, upgrade.iconScale);

        const title = this.game.add.text(
            x,
            y + 55,
            upgrade.title,
            {
                font: 'bold 26px monospace',
                fill: '#f8fafc',
                align: 'center',
                wordWrap: true,
                wordWrapWidth: width - 32,
            },
            this.group
        );
        title.anchor.set(0.5, 0.5);

        const subtitle = this.game.add.text(
            x,
            y + 110,
            upgrade.subtitle,
            {
                font: '24px monospace',
                fill: '#cbd5e1',
                align: 'center',
                wordWrap: true,
                wordWrapWidth: width - 32,
            },
            this.group
        );
        subtitle.anchor.set(0.5, 0.5);

        const costLabel = this.game.add.text(
            x,
            y + 165,
            `-${upgrade.cost} PTS`,
            {
                font: 'bold 24px monospace',
                fill: '#fbbf24',
                align: 'center',
            },
            this.group
        );
        costLabel.anchor.set(0.5, 0.5);

        this.cards.push({
            upgrade,
            bounds: new Phaser.Rectangle(x - width / 2, y - height / 2, width, height),
        });
    }

    handlePointerDown(pointer) {
        if (!this.isOpen) return;

        for (let i = 0; i < this.cards.length; i++) {
            if (this.cards[i].bounds.contains(pointer.x, pointer.y)) {
                this.selectUpgrade(this.cards[i].upgrade);
                return;
            }
        }
    }

    handleKeyDown(event) {
        if (!this.isOpen) return;

        if (event.key === 'Escape') {
            this.close();
            return;
        }

        const idx = parseInt(event.key, 10) - 1;
        if (idx >= 0 && idx < this.cards.length) {
            this.selectUpgrade(this.cards[idx].upgrade);
        }
    }

    selectUpgrade(upgrade) {
        this.playState.applyUpgrade(upgrade.id, upgrade.cost);
        this.close();
    }

    close() {
        if (!this.isOpen) return;

        if (this._boundOnDown) {
            this.game.input.onDown.remove(this._boundOnDown, this);
            this._boundOnDown = null;
        }

        if (this._boundOnKeyDown) {
            window.removeEventListener('keydown', this._boundOnKeyDown);
            this._boundOnKeyDown = null;
        }

        if (this.group) {
            this.group.destroy(true);
            this.group = null;
        }

        this.cards = [];
        this.isOpen = false;
        this.playState.upgradeModalActive = false;
        this.game.paused = false;
    }
}
