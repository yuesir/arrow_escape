
const { ccclass, property } = cc._decorator;

@ccclass
export default class GameMapData {
    //[x: string]: any;

    public width: number = 0;
    public height: number = 0;

    currentDataString: string = "";

    user_data: Array<any> = [];
    default_data: Array<any> = new Array();
    arrowDataArray: Array<any> = [];


    max_life: number = 3;
    current_life: number = 3;

    //把关卡字符串数据转换为地图对象数据
    public static CreateObjectByStr(data_str: string): Object {
        if (data_str.length < 1)
            return null;

        var arr = data_str.split(";");
        if (arr.length == 3) {
            var width = parseInt(arr[0]);
            var height = parseInt(arr[1]);
            var arrow_arr = new Array();
            var v_arr = arr[2].split("|");
            for (var i = 0; i < v_arr.length; i++) {
                var t_arr = v_arr[i].split(",");
                if (t_arr.length > 0) {
                    var path_arr = new Array();
                    for (var j = 0; j < t_arr.length; j++) {
                        var index = parseInt(t_arr[j]);
                        var x = Math.floor(index % width);
                        var y = Math.floor(index / width);
                        path_arr.push([x, y]);
                    }
                    arrow_arr.push(path_arr);
                }
            }

            return {
                width: width,
                height: height,
                arrow_arr: arrow_arr,
            }
        }
        return null;
    }

    //把关卡字符串数据转换为地图类对象
    public static CreateMapByStr(data_str: string): GameMapData {
        //console.log("CreateMapBySize: " + w + ', ' + h);
        if (data_str == null || data_str.length < 1)
            return null;
        var arr = data_str.split(";");
        if (arr.length == 3) {
            var width = parseInt(arr[0]);
            var height = parseInt(arr[1]);

            var mm = new GameMapData();
            mm.currentDataString = data_str;
            mm.width = width;
            mm.height = height;
            mm.loadData();
            return mm;
        }
        else {
            console.error("CreateMapByArgs: data_str format error!");
            return null;
        }
        
    }

    private loadData(is_auto_create_arrow: boolean = true): void {
        this.user_data = new Array();
        this.arrowDataArray = new Array();//最终生成的箭头数据

        for (var y = 0; y < this.height; y++) {
            this.user_data.push([]);
            for (var x = 0; x < this.width; x++) {
                this.user_data[y].push(0);
            }
        }


        var data_str = this.currentDataString;
        var arr = data_str.split(";");
        if (arr.length == 3) {
            var width = parseInt(arr[0]);
            var height = parseInt(arr[1]);
            var arrow_arr = new Array();
            var v_arr = arr[2].split("|");
            for (var i = 0; i < v_arr.length; i++) {
                var t_arr = v_arr[i].split(",");
                if (t_arr.length > 0) {
                    var path_arr = new Array();
                    for (var j = 0; j < t_arr.length; j++) {
                        var index = parseInt(t_arr[j]);
                        var x = Math.floor(index % width);
                        var y = Math.floor(index / width);
                        path_arr.push([x, y]);
                    }
                    if (path_arr.length >=2) {
                        var direction = this.getDirection(path_arr[path_arr.length - 2], path_arr[path_arr.length - 1]);
                        var item =  {
                            path: path_arr,
                            direction: direction,
                            has_runout: false,
                            animation_index: 0
                        }
                        arrow_arr.push(item);
                    }
                }
            }
            this.arrowDataArray = arrow_arr;
        }
        
        this.updateUserDataFromArrowData();
        this.default_data = this.copyData(this.user_data);

        this.current_life = this.max_life;

        //cc.log("loadData: " + puzzle_width + ", " + puzzle_height);

    }


    private isViablePosition(x: number, y: number): boolean {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            return true;
        }
        return false;
    }

    public isViablePositionIndex(index: number): boolean {
        if (index >= 0 && index < this.width * this.height) {
            return true;
        }
        return false;
    }


    private printData(): void {
        cc.log("user_data: " + this.user_data);
    }

    private printArray(arr: Array<Array<number>>): void {
        cc.log("=====printArray====");
        for (var y = 0; y < arr.length; y++) {
            cc.log(arr[y]);
        }
    }


    private isConnect(x1: number, y1: number, x2: number, y2: number): boolean {
        if (x1 == x2 && y1 == y2) {
            return false;
        }
        if (x1 == x2 || y1 == y2) {
            return true;
        }
        return false;
    }

    //如果用户能成功移除箭头，返回箭头 索引，否则返回 -1
    public userAction(index: number): number {
        var x = Math.floor(index % this.width);
        var y = Math.floor(index / this.width);
        if (this.isViablePosition(x, y)) {
            var arrow_index = this.user_data[y][x] - 10000;
            if (arrow_index >= 0 && arrow_index < this.arrowDataArray.length) {
                var arrow_data = this.arrowDataArray[arrow_index];
                var path_arr = arrow_data["path"];
                var direction = arrow_data["direction"];
                var has_runout = arrow_data["has_runout"];
                if (has_runout) {
                    return -1;
                }
                var point = path_arr[path_arr.length - 1];
                if (this.canRunOut(point, direction, this.user_data)) {
                    return arrow_index;
                }
                else {
                    this.current_life--;
                    return -99;
                }
            }
        }


        return -1;
    }


    public getUserData(x: number, y: number): number{
        if (this.isViablePosition(x, y)) {
            return this.user_data[y][x];
        }
        return 0;
    }

    public getMaxLife(): number {
        return this.max_life;
    }

    public getCurrentLife(): number {
        return this.current_life;
    }
    

    public getTargetDataFormatString(): string {
        var user_arr = new Array();
        var data_arr = new Array();
        for (var i = 0; i < this.arrowDataArray.length; i++) {
            var arrow_data = this.arrowDataArray[i];
            var path_arr = arrow_data["path"];
            var direction = arrow_data["direction"];
            var tmp_arr = new Array();
            for (var j = 0; j < path_arr.length; j++) {
                var point = path_arr[j];
                var x = point[0];
                var y = point[1];
                var index = y * this.width + x;
                tmp_arr.push(index.toString());
            }
            data_arr.push(tmp_arr.join(","));
        }

        var output_str = "" + this.width + ";" + this.height + ";" + data_arr.join("|");
        cc.log("========== getTargetDataFormatString: " + output_str);
        return output_str;
    }


    public getArrowDataArray(): Array<Array<number>> {
        return this.arrowDataArray;
    }

    private updateUserDataFromArrowData () {
        for (var y = 0; y < this.height; y++) {
            for (var x = 0; x < this.width; x++) {
                this.user_data[y][x] = 0;
            }
        }
        for (var i = 0; i < this.arrowDataArray.length; i++) {
            var arrow_data = this.arrowDataArray[i];
            var path_arr = arrow_data["path"];
            var has_runout = arrow_data["has_runout"];
            if (has_runout) {
                continue;
            }
            for (var j = 0; j < path_arr.length; j++) {
                var point = path_arr[j];
                var px = point[0];
                var py = point[1];
                this.user_data[py][px] = 10000+i;
            }
        }
    }

    public getRandomNextArrowOnePointIndex(): number {
        for (let i = 0; i < this.arrowDataArray.length; i++) {
            var arrow_data = this.arrowDataArray[i];
            var path = arrow_data["path"];
            var direction = arrow_data["direction"];
            var has_runout = arrow_data["has_runout"];
            if (has_runout) {
                continue;
            }
            var point = path[path.length - 1];
            if (this.canRunOut(point, direction, this.user_data)) {
                return point[0] + point[1] * this.width;
            }
        }
        return -1;
    } 

    public hasFailed(): boolean {
        if (this.current_life <= 0) {
            return true;
        }
        return false;
    }

    public hasFinished(): boolean {
        for (let i = 0; i < this.arrowDataArray.length; i++) {
            var arrow_data = this.arrowDataArray[i];
            var path = arrow_data["path"];
            var direction = arrow_data["direction"];
            var has_runout = arrow_data["has_runout"];
            if (!has_runout) {
                return false;
            }
        }
        return true;
    }

    //测试当前数据是否可以继续生成箭头
    private testCurrentData(data: Array<Array<number>>, arrow_data: any, all_arrow_data: Array<Array<number>>): number {
        var new_data = this.copyData(data);
        var new_arrow_data = new Array();
        new_arrow_data.push(arrow_data);
        for (let i = 0; i < all_arrow_data.length; i++) {
            new_arrow_data.push(all_arrow_data[i]);
        }

        while (true) {
            if (new_arrow_data.length == 0) {
                break;
            }
            var has_run_out = false;
            for (let i = 0; i < new_arrow_data.length;) {
                var item = new_arrow_data[i];
                var path = item["path"];
                var direction = item["direction"];
                var point = path[path.length - 1];
                if (this.canRunOut(point, direction, new_data)) {
                    this.arrowRunOut(path);
                    new_arrow_data.splice(i, 1);
                    has_run_out = true;
                }
                else {
                    i++;
                }

            }
            if (!has_run_out) {
                break;
            }
        }
        return new_arrow_data.length;
    }

    //获取两个点之间的方向
    public getDirection(p1: Array<number>, p2: Array<number>): number {
        var px1 = p1[0];
        var py1 = p1[1];
        var px2 = p2[0];
        var py2 = p2[1];

        if (px1 == px2) {
            if (py1 > py2) {
                return 0;
            }
            else {
                return 2;
            }
        }
        else if (py1 == py2) {
            if (px1 > px2) {
                return 3;
            }
            else {
                return 1;
            }
        }
        return -1;
    }

    //判断箭头是否可以出去
    private canRunOut(p: Array<number>, direction: number, data: Array<Array<number>>): boolean {
        //direction 0: up, 1: right, 2: down, 3: left
        if (!p || p.length != 2) {
            return false;
        }
        let px = p[0];
        let py = p[1];

        if (direction == 0) {
            if (py == 0) {
                return true;
            }
            for (var y = py - 1; y >= 0; y--) {
                if (data[y][px] > 0) {
                    return false;
                }
            }
        }
        else if (direction == 1) {
            if (px == this.width - 1) {
                return true;
            }
            for (var x = px + 1; x < this.width; x++) {
                if (data[py][x] > 0) {
                    return false;
                }
            }
        }
        else if (direction == 2) {
            if (py == this.height - 1) {
                return true;
            }
            for (var y = py + 1; y < this.height; y++) {
                if (data[y][px] > 0) {
                    return false;
                }
            }
        }
        else if (direction == 3) {
            if (px == 0) {
                return true;
            }
            for (var x = px - 1; x >= 0; x--) {
                if (data[py][x] > 0) {
                    return false;
                }

            }
        }

        return true;
    }

    //箭头出去
    public arrowRunOut(index:number): Object{
        if (index < 0 || index >= this.arrowDataArray.length) {
            return null;
        }
        var arrow_data = this.arrowDataArray[index];
        arrow_data["has_runout"] = true;
        this.updateUserDataFromArrowData();
        return arrow_data;
    }


    private getCurrentEmptyPointArray(data: Array<Array<number>>): Array<Array<number>> {
        var arr = new Array();
        for (var y = 0; y < this.height; y++) {
            for (var x = 0; x < this.width; x++) {
                if (data[y][x] == 0) {
                    arr.push([x, y]);
                }
            }
        }
        return arr;
    }

    private copyData(data: Array<Array<number>>): Array<Array<number>> {
        var arr = new Array();
        for (var y = 0; y < this.height; y++) {
            arr.push([]);
            for (var x = 0; x < this.width; x++) {
                arr[y].push(data[y][x]);
            }
        }
        return arr;
    }

}


