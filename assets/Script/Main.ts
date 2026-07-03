import DataManager from "./DataManager";

const {ccclass, property} = cc._decorator;

@ccclass
export default class Main extends cc.Component {

    // LIFE-CYCLE CALLBACKS:

    onLoad () {}

    start () {
        DataManager.getInstance();
    }

    // update (dt) {}

    onBtnClick01(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        cc.director.loadScene("MapEdit");
    }

    onBtnClick02(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        cc.director.loadScene("MapEditCustom");
    }

    onStartBtnClick(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        cc.director.loadScene("LevelScene");
    }

    onBuyBtnClick(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        location.href = "https://weidian.com/item.html?itemID=7626704921";
    }

    onEditLevelBtnClick(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        location.href = "https://zuiyou.dw4.cn/h5/testing/arrow-map-edit/arrow_map_edit_pro/";
    }

    onCleanBtnClick(event, customData) {
        console.log(`onBtnClick: ${customData}`);
        DataManager.getInstance().cleanLevelIndex();
    }


}