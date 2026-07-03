import DataManager from "./DataManager";
import GameMapData from "./GameMapData";

const { ccclass, property } = cc._decorator;

@ccclass
export default class LevelItem extends cc.Component {

    // LIFE-CYCLE CALLBACKS:
    default_size_arr = [[9, 15], [15, 25], [21, 35], [30, 50], [42, 70]];
    default_color_arr = ["#1ba784", "#ed5126", "#2A52BE", "#96c24e", "#f9595c", "#fc8c23", "#4A7856", "#C77DFF", "#577590", "#F9C74F", "#43AA8B", "#E63946", "#4CC9F0", "#194B96", "#FFD166", "#7209B7", "#F72585"]
    map_data: GameMapData = null;
    dataString: string = null;
    dataIndex: number = 0;

    @property(cc.Graphics)
    grapGrid: cc.Graphics = null;


    onLoad() { }

    start() {
        // this.node.on(cc.Node.EventType., function (event: cc.Event.EventTouch) {
        //     this.onTouchStart(event);
        // }, this);

        this.node.on("click", this.onTouchStart, this);
    }

    total_dt: number = 0;
    update(dt) {

    }

    private onTouchStart(event: cc.Event.EventTouch): void {
        DataManager.getInstance().setCurrentLevelIndex(this.dataIndex);
        cc.director.loadScene("GameScene");

    }


    initMapDataDisplay(index: number, str: string) {
        this.dataIndex = index;
        this.dataString = str;
        this.map_data = GameMapData.CreateMapByStr(this.dataString);
        this.updateMapDisplay();
    }


    updateMapDisplay() {
        this.grapGrid.node.active = true;
        this.grapGrid.clear();

        this.drawPathArrow(this.map_data.getArrowDataArray());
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
        var line_width = Math.min(Math.max(e_w * 0.2, 3), 8);
        var arrow_side = Math.min(Math.max(e_w * 0.25, 4), 10);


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


            var color_str = this.default_color_arr[i % this.default_color_arr.length];
            var color = new cc.Color().fromHEX(color_str);
            this.grapGrid.strokeColor = color;
            this.grapGrid.fillColor = color;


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

}