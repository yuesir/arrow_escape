import DataManager from "./DataManager";
import GameMapData from "./GameMapData";

const { ccclass, property } = cc._decorator;

@ccclass
export default class GameView extends cc.Component {

    // LIFE-CYCLE CALLBACKS:
    default_size_arr = [[9, 15], [15, 25], [21, 35], [30, 50], [42, 70]];
    default_color_arr = ["#1ba784", "#ed5126", "#2A52BE", "#96c24e", "#f9595c", "#fc8c23", "#4A7856", "#C77DFF", "#577590", "#F9C74F", "#43AA8B", "#E63946", "#4CC9F0", "#194B96", "#FFD166", "#7209B7", "#F72585"]
    map_data: GameMapData = null;
    dataString: string = null;

    runoutArray: Array<any> = [];
    private color_mode: number = 1;
    private gird_display_mode: number = 1;

    animate_gird_len: number = 4;
    animate_duration: number = 0.01;

    @property(cc.Graphics)
    grapGrid: cc.Graphics = null;

    @property(cc.Node)
    bgError: cc.Node = null;

    @property(cc.Node)
    succeedNode: cc.Node = null;

    @property(cc.Node)
    failedNode: cc.Node = null;

    onLoad() { }

    start() {
        this.node.on(cc.Node.EventType.TOUCH_START, function (event: cc.Event.EventTouch) {
            this.onTouchStart(event);
        }, this);
    }

    public initGameView() {
        this.dataString = DataManager.getInstance().getCurrentLevelDataString();
        this.initMapData();
        this.updateDisplay();
    }

    public setGameViewDisplay(dataString: string) {
        this.dataString = dataString;
        this.initMapData();
        this.node.active = true;
        this.updateDisplay();
    }

    total_dt: number = 0;
    update(dt) {
        this.total_dt += dt;
        if (this.total_dt > this.animate_duration) {
            this.total_dt = 0;
            this.updateRunoutDisplay();
        }
    }

    onBackBtnClick(event, customData) {
        console.log(`onBackBtnClick: ${customData}`);
        cc.director.loadScene("LevelScene");
    }


    onColorBtnClick(event, customData) {
        console.log(`onColorBtnClick: ${customData}`);
        var index = parseInt(customData);
        this.color_mode = index;
        this.updateDisplay();
    }

    onGirdDisplayBtnClick(event, customData) {
        console.log(`onGirdDisplayBtnClick: ${customData}`);
        var index = parseInt(customData);
        this.gird_display_mode = index;
        this.updateDisplay();
    }

    onResetBtnClick(event, customData) {
        console.log(`onResetBtnClick: ${customData}`);
        this.initMapData();
        this.updateDisplay();
        this.succeedNode.active = false;
        this.failedNode.active = false;
    }

    onNextAction(event, customData) {
        console.log(`onAutoNextAction: ${customData}`);
        DataManager.getInstance().nextLevelAction();
        this.initGameView();
        this.succeedNode.active = false;
        this.failedNode.active = false;
    }

    initMapData() {
        this.map_data = GameMapData.CreateMapByStr(this.dataString);
        this.runoutArray = new Array();
    }

    updateDisplay() {
        this.updateMapDisplay();
        this.updateTopNodeDisplay();
    }

    updateTopNodeDisplay() {
        var title_label = this.node.getChildByName("TopNode").getChildByName("titleLabel").getComponent(cc.Label);
        var lift_label = this.node.getChildByName("TopNode").getChildByName("lifeLabel").getComponent(cc.Label);

        var level_index = DataManager.getInstance().getCurrentLevelIndex();
        title_label.string = "第" + (level_index + 1) + "关";

        var life_num = this.map_data.getCurrentLife();
        var max_life = this.map_data.getMaxLife();
        lift_label.string = "生命值：" + life_num + "/" + max_life;
    }

    updateRunoutDisplay() {
        if (this.runoutArray.length > 0) {
            this.updateMapDisplay();
            this.drawRunoutPathArrow(this.map_data.getArrowDataArray());
        }
    }

    updateMapDisplay() {
        this.grapGrid.node.active = true;
        this.grapGrid.clear();

        if (this.gird_display_mode == 1) {
            this.drawGirdPoint();
        }

        this.drawPathArrow(this.map_data.getArrowDataArray());
    }

    private userAction(index: number) {
        if (this.map_data.isViablePositionIndex(index)) {
            var arrow_index = this.map_data.userAction(index);
            if (arrow_index >= 0) {
                var arrow_data = this.map_data.arrowRunOut(arrow_index);
                if (arrow_data != null) {
                    this.runoutArray.push(arrow_data);
                }
                this.updateDisplay();
            }
            else if (arrow_index == -1) {

            }
            else if (arrow_index == -99) {
                this.bgError.active = true;
                this.scheduleOnce(function () {
                    this.bgError.active = false;
                }, 0.3);
                cc.log("箭头有冲突，无法挪开箭头！！！");
                this.updateDisplay();
            }
        }

        if (this.map_data.hasFinished()) {
            this.succeedNode.active = true;
            cc.log("游戏成功通关！！！");
        }
        else if (this.map_data.hasFailed()) {
            this.failedNode.active = true;
            cc.log("游戏失败！！！");
        }
    }


    private onTouchStart(event: cc.Event.EventTouch): void {

        console.log('Mouse onTouchStart:');
        var end_pos = this.grapGrid.node.convertToNodeSpaceAR(event.getLocation()) as cc.Vec2;
        var index = this.locationGirdIndex(end_pos);

        if (index != -1) {
            this.userAction(index);
        }
    }

    private locationGirdIndex(node_pos: cc.Vec2): number {
        var num_w = this.map_data.width;
        var num_h = this.map_data.height;

        var num = num_w;
        var w = this.grapGrid.node.width;
        var h = this.grapGrid.node.height;

        var e_w = Math.min(w * 0.98 / num, w * 0.33);
        var e_h = e_w;
        var g_w = e_w;
        var g_h = e_h;
        var offset_x = (w - e_w * num_w) * 0.5;
        var offset_y = (h - e_h * num_h) * 0.5;
        var startPos = new cc.Vec2(-this.grapGrid.node.width / 2, this.grapGrid.node.height / 2);

        var px = node_pos.x - startPos.x;
        var py = startPos.y - node_pos.y;
        var x = Math.floor((px - offset_x) / e_w);
        var y = Math.floor((py - offset_y) / e_h);

        if (x >= 0 && x < num_w && y >= 0 && y < num_h) {
            return y * num_w + x;
        }
        return -1;
    }


    private drawGirdPoint() {
        if (this.grapGrid == null) {
            cc.log("grapGrid is null drawGrid");
            return;
        }

        var darkBlue = new cc.Color().fromHEX("#2EA5FF");
        var num_w = this.map_data.width;
        var num_h = this.map_data.height;

        var num = num_w;
        var w = this.grapGrid.node.width;
        var h = this.grapGrid.node.height;

        var e_w = Math.min(w * 0.98 / num, w * 0.33);
        var e_h = e_w;
        var g_w = e_w;
        var g_h = e_h;
        var offset_x = (w - e_w * num_w) * 0.5;
        var offset_y = (h - e_h * num_h) * 0.5;
        var startPos = new cc.Vec2(-this.grapGrid.node.width / 2, this.grapGrid.node.height / 2);
        var line_width = 3;
        if (Math.max(num_w, num_h) >= 30)
            line_width = 2;



        this.grapGrid.strokeColor = cc.Color.GRAY.clone();
        this.grapGrid.fillColor = cc.Color.GRAY.clone();
        this.grapGrid.lineWidth = line_width;
        for (var i = 0; i < num_h; i++) {
            for (var j = 0; j < num_w; j++) {
                var px = e_w * (j + 0.5) + offset_x;
                var py = e_h * (i + 0.5) + offset_y;
                var s_x = px + startPos.x;
                var s_y = startPos.y - (py);
                var s_r = line_width;

                this.grapGrid.circle(s_x, s_y, s_r);
                this.grapGrid.fill();

            }
        }
        this.grapGrid.stroke();
    }

    private drawPathArrow(data_arr) {
        if (this.grapGrid == null) {
            cc.log("grapGrid is null drawGrid");
            return;
        }

        var darkBlue = new cc.Color().fromHEX("#2EA5FF");
        var num_w = this.map_data.width;
        var num_h = this.map_data.height;

        var num = num_w;
        var w = this.grapGrid.node.width;
        var h = this.grapGrid.node.height;

        var e_w = Math.min(w * 0.98 / num, w * 0.33);
        var e_h = e_w;
        var g_w = e_w;
        var g_h = e_h;
        var offset_x = (w - e_w * num_w) * 0.5;
        var offset_y = (h - e_h * num_h) * 0.5;
        var startPos = new cc.Vec2(-this.grapGrid.node.width / 2, this.grapGrid.node.height / 2);
        var line_width = Math.min(Math.max(e_w * 0.35, 8), 25);
        var arrow_side = Math.min(Math.max(e_w * 0.45, 10), 30);


        this.grapGrid.strokeColor = cc.Color.BLACK.clone();
        this.grapGrid.fillColor = cc.Color.BLACK.clone();

        this.grapGrid.lineWidth = line_width;

        for (var i = 0; i < data_arr.length; i++) {
            var arrow_data = data_arr[i];
            var path_arr = arrow_data["path"];
            var direction = arrow_data["direction"];
            var has_runout = arrow_data["has_runout"];
            if (has_runout) {
                continue;
            }

            if (this.color_mode == 1) {
                var color_str = this.default_color_arr[i % this.default_color_arr.length];
                var color = new cc.Color().fromHEX(color_str);
                this.grapGrid.strokeColor = color;
                this.grapGrid.fillColor = color;
            }

            for (var j = 0; j < path_arr.length; j++) {
                var point = path_arr[j];
                var x = point[0];
                var y = point[1];
                var px = e_w * (x + 0.5) + offset_x;
                var py = e_h * (y + 0.5) + offset_y;
                var s_x = px + startPos.x;
                var s_y = startPos.y - (py);

                if (j == 0) {
                    this.grapGrid.moveTo(s_x, s_y);
                }
                else {
                    this.grapGrid.lineTo(s_x, s_y);
                }
                this.grapGrid.stroke();

                if (j == path_arr.length - 1) {
                    var arrowPoints = this.calcArrowPoints(direction, new cc.Vec2(s_x, s_y), arrow_side);
                    this.grapGrid.moveTo(s_x, s_y);
                    this.grapGrid.lineTo(arrowPoints[0].x, arrowPoints[0].y);
                    this.grapGrid.lineTo(arrowPoints[1].x, arrowPoints[1].y);
                    this.grapGrid.close();
                    this.grapGrid.fill();
                }

                this.grapGrid.stroke();
            }
        }

        //var str = this.mapdata.getTargetDataFormatString();
        //var obj = DCPMapData.CreateMapDataByStr(str);
        //cc.log(obj);

    }

    private calcArrowPoints(dir, arrowTipPos, arrowSize): Array<cc.Vec2> {
        const p1 = cc.v2(arrowTipPos.x, arrowTipPos.y);
        const p2 = cc.v2(arrowTipPos.x, arrowTipPos.y);
        const halfSize = arrowSize / 2;

        switch (dir) {
            case 0:
                p1.x -= halfSize; p1.y -= arrowSize;
                p2.x += halfSize; p2.y -= arrowSize;
                break;
            case 1:
                p1.x -= arrowSize; p1.y -= halfSize;
                p2.x -= arrowSize; p2.y += halfSize;
                break;
            case 2:
                p1.x -= halfSize; p1.y += arrowSize;
                p2.x += halfSize; p2.y += arrowSize;
                break;
            case 3:
                p1.x += arrowSize; p1.y -= halfSize;
                p2.x += arrowSize; p2.y += halfSize;
                break;
        }
        return [p1, p2];
    }

    private drawRunoutPathArrow(data_arr) {
        if (this.grapGrid == null) {
            cc.log("grapGrid is null drawGrid");
            return;
        }

        var num_w = this.map_data.width;
        var num_h = this.map_data.height;

        var num = num_w;
        var w = this.grapGrid.node.width;
        var h = this.grapGrid.node.height;

        var e_w = Math.min(w * 0.98 / num, w * 0.33);
        var e_h = e_w;
        var offset_x = (w - e_w * num_w) * 0.5;
        var offset_y = (h - e_h * num_h) * 0.5;
        var startPos = new cc.Vec2(-this.grapGrid.node.width / 2, this.grapGrid.node.height / 2);
        var line_width = Math.min(Math.max(e_w * 0.35, 8), 25);
        var arrow_side = Math.min(Math.max(e_w * 0.45, 10), 30);

        var sub_e_w = e_w / this.animate_gird_len;

        this.grapGrid.strokeColor = cc.Color.BLACK.clone();
        this.grapGrid.fillColor = cc.Color.BLACK.clone();

        this.grapGrid.lineWidth = line_width;

        for (var i = 0; i < data_arr.length; i++) {
            var arrow_data = data_arr[i];
            if (this.runoutArray.indexOf(arrow_data) == -1) {
                //箭头已经跑出屏幕，不要再跟进处理了
                continue;
            }
            var path_arr = arrow_data["path"];
            var direction = arrow_data["direction"];
            var animation_index = arrow_data["animation_index"];
            arrow_data["animation_index"] = animation_index + 1;

            var gp_index = Math.floor(animation_index / this.animate_gird_len);
            var gp_offset = (animation_index % this.animate_gird_len) / this.animate_gird_len;

            if (this.color_mode == 1) {
                var color_str = this.default_color_arr[i % this.default_color_arr.length];
                var color = new cc.Color().fromHEX(color_str);
                this.grapGrid.strokeColor = color;
                this.grapGrid.fillColor = color;
            }

            if (gp_index < path_arr.length - 1) {
                for (var j = gp_index; j < path_arr.length; j++) {
                    var point = path_arr[j];
                    var next_point = path_arr[j + 1];

                    var x = point[0];
                    var y = point[1];
                    if (j == gp_index) {
                        var p_direction = this.map_data.getDirection(point, next_point);
                        var offset_p = this.getSubGirdPoint(point, gp_offset, p_direction);
                        x = offset_p[0];
                        y = offset_p[1];
                    }
                    else if (j == path_arr.length - 1) {
                        var extra_offset = animation_index / this.animate_gird_len;
                        var offset_p = this.getSubGirdPoint(point, extra_offset, direction);
                        x = offset_p[0];
                        y = offset_p[1];
                    }

                    var px = e_w * (x + 0.5) + offset_x;
                    var py = e_h * (y + 0.5) + offset_y;
                    var s_x = px + startPos.x;
                    var s_y = startPos.y - (py);

                    if (j == gp_index) {
                        this.grapGrid.moveTo(s_x, s_y);
                    }
                    else {
                        this.grapGrid.lineTo(s_x, s_y);
                    }
                    this.grapGrid.stroke();

                    if (j == path_arr.length - 1) {
                        var arrowPoints = this.calcArrowPoints(direction, new cc.Vec2(s_x, s_y), arrow_side);
                        this.grapGrid.moveTo(s_x, s_y);
                        this.grapGrid.lineTo(arrowPoints[0].x, arrowPoints[0].y);
                        this.grapGrid.lineTo(arrowPoints[1].x, arrowPoints[1].y);
                        this.grapGrid.close();
                        this.grapGrid.fill();
                    }

                    this.grapGrid.stroke();
                }
            }
            else if (gp_index >= path_arr.length - 1) {
                var point = path_arr[path_arr.length - 1];
                var x = point[0];
                var y = point[1];

                var extra_offset01 = animation_index / this.animate_gird_len - path_arr.length + 1;
                var extra_offset02 = animation_index / this.animate_gird_len;
                var offset_p1 = this.getSubGirdPoint(point, extra_offset01, direction);
                var offset_p2 = this.getSubGirdPoint(point, extra_offset02, direction);
                var x1 = offset_p1[0];
                var y1 = offset_p1[1];
                var x2 = offset_p2[0];
                var y2 = offset_p2[1];


                var px1 = e_w * (x1 + 0.5) + offset_x;
                var py1 = e_h * (y1 + 0.5) + offset_y;
                var s_x1 = px1 + startPos.x;
                var s_y1 = startPos.y - (py1);
                var px2 = e_w * (x2 + 0.5) + offset_x;
                var py2 = e_h * (y2 + 0.5) + offset_y;
                var s_x2 = px2 + startPos.x;
                var s_y2 = startPos.y - (py2);

                this.grapGrid.moveTo(s_x1, s_y1);
                this.grapGrid.lineTo(s_x2, s_y2);
                this.grapGrid.stroke();

                var arrowPoints = this.calcArrowPoints(direction, new cc.Vec2(s_x2, s_y2), arrow_side);
                this.grapGrid.moveTo(s_x2, s_y2);
                this.grapGrid.lineTo(arrowPoints[0].x, arrowPoints[0].y);
                this.grapGrid.lineTo(arrowPoints[1].x, arrowPoints[1].y);
                this.grapGrid.close();
                this.grapGrid.fill();
                this.grapGrid.stroke();

                var last_point = new cc.Vec2(s_x1, s_y1);
                if (!this.grapGrid.node.getBoundingBox().contains(last_point)) {
                    this.runoutArray.splice(this.runoutArray.indexOf(arrow_data), 1);
                    this.updateMapDisplay();
                }
            }
        }

    }

    private getSubGirdPoint(point, gp_offset, direction): Array<number> {
        if (direction == 0) {
            return [point[0], point[1] - gp_offset];
        }
        else if (direction == 1) {
            return [point[0] + gp_offset, point[1]];
        }
        else if (direction == 2) {
            return [point[0], point[1] + gp_offset];
        }
        else if (direction == 3) {
            return [point[0] - gp_offset, point[1]];
        }
    }


}