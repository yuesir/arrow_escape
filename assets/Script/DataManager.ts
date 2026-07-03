
export default class DataManager {

    private static _instance: DataManager = null;

    private puzzleDataFile = "Data/mapdata";
    private _allPuzzledatas;

    constructor() {

    }

    public static getInstance(): DataManager {
        if (DataManager._instance == null) {
            DataManager._instance = new DataManager();
            DataManager._instance.loadData();
        }
        return DataManager._instance;
    }

    public initArgs(): void {

    }

    public loadData(): void {
        if (this.puzzleDataFile.length > 0) {
            cc.resources.load(this.puzzleDataFile, cc.Asset, (err, asset) => {
                this.onMapDataFinish(err, asset);
            });
        }


    }
    private onMapDataFinish(err, file): void {
        if (err) {
            cc.error(err)
        } else {
            var dStr = file.text as string;
            this._allPuzzledatas = JSON.parse(dStr);
        }
    }

    public getAllLevelDataString() {
        return this._allPuzzledatas;
    }

    public getCurrentLevelDataString() {
        let level_index = this.getCurrentLevelIndex();
        if (level_index >= 0 && level_index < this._allPuzzledatas.length) {
            return this._allPuzzledatas[level_index];
        }

        return this._allPuzzledatas[0];
    }

    public getCurrentLevelIndex() {
        let level_index = cc.sys.localStorage.getItem("level_index");
        if (level_index && level_index.length>0) {
            return parseInt(level_index);
            
        }
        else {
            cc.sys.localStorage.setItem("level_index", "0");
            return 0;
        }
    }

    public setCurrentLevelIndex(index: number) {
        cc.sys.localStorage.setItem("level_index", index.toString());
    }

    public nextLevelAction() {
        let level_index = cc.sys.localStorage.getItem("level_index");
        if (level_index && level_index.length>0) {
            var next_index = parseInt(level_index) + 1;
            if (next_index >= this._allPuzzledatas.length) {
                next_index = this._allPuzzledatas.length - 1;
            }
            cc.sys.localStorage.setItem("level_index", next_index.toString());
            return next_index;
        }
        else {
            cc.sys.localStorage.setItem("level_index", "0");
            return 0;
        }
    }

    public cleanLevelIndex() {
        cc.sys.localStorage.setItem("level_index", "0");
    }

}