import DataManager from "./DataManager";

const { ccclass, property } = cc._decorator;

@ccclass
export default class LevelScene extends cc.Component {
    width = 2;

    @property(cc.Node)
    levelItem: cc.Node = null;

    @property(cc.ScrollView)
    scrollView: cc.ScrollView = null;

    // LIFE-CYCLE CALLBACKS:

    onLoad() { }

    start() {
        var data_arr = DataManager.getInstance().getAllLevelDataString();
        this.updateScrollViewDisplay(data_arr);
    }

    // update (dt) {}

    updateScrollViewDisplay(data_arr: Array<string>) {
        var total_count = data_arr.length;
        var total_page = Math.ceil(total_count / this.width);
        this.scrollView.content.height = total_page * (this.levelItem.height+30) + 50;
        this.scrollView.content.removeAllChildren();
        for (let index = 0; index < data_arr.length; index++) {
            let item = cc.instantiate(this.levelItem);
            item.getComponent("LevelItem").initMapDataDisplay(index, data_arr[index]);
            this.scrollView.content.addChild(item);
            item.active = true;
        }

        this.scrollView.content.getComponent(cc.Layout).updateLayout();

    }

    onBtnClick01(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        cc.director.loadScene("Main");
    }



}