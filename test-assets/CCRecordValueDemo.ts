import { _decorator, Component, CCString, CCInteger, CCFloat, CCBoolean, Node } from 'cc';
import { CCRecord } from 'db://ccrecord/CCRecord';

const { ccclass, property } = _decorator;

// A normal serializable class. It does not extend Component.
@ccclass('CVHItemStatsV1')
export class ItemStats {
    @property(CCString) public description = '';
    @property(CCInteger) public damage = 10;
    @property(CCFloat) public cooldown = 0.5;
    @property(CCBoolean) public enabled = true;
    @property(Node) public owner: Node | null = null;
}


const itemsSchema = CCRecord<string, ItemStats>(CCString, ItemStats);

@ccclass('CCRecordValueDemo')
export class CCRecordValueDemo extends Component {
    @property(CCString) public title = 'Weapon configuration';
    @property(CCInteger) public version = 7;

    // The schema is shared, but create() initializes an independent Store.
    @property(itemsSchema)
    public items: Record<string, ItemStats> = itemsSchema.create();


    @property(CCBoolean) public debugEnabled = true;

    start(): void {
        // ItemStats is a custom @ccclass VALUE, not a Component.
        const sword = this.items['sword'];
        if (sword) console.log('[CCRecordValueDemo]', sword.damage, sword.cooldown, sword.owner);
    }
}
