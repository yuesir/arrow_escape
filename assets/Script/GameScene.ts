
const { ccclass, property } = cc._decorator;

@ccclass
export default class MapEdit extends cc.Component {

    // LIFE-CYCLE CALLBACKS:
    default_size_arr = [[9, 15], [15, 25], [21, 35], [30, 50], [42, 70]];

    @property(cc.Graphics)
    grapGrid: cc.Graphics = null;

    @property(cc.Node)
    gameView: cc.Node = null;

    onLoad() { }

    start() {
        this.gameView.getComponent("GameView").initGameView();
    }

    // update (dt) {}


}