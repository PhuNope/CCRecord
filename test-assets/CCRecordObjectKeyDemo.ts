/** CCRecord custom class key PoC: id-based lookup survives scene deserialization. */
import { _decorator, Component, Node, CCString, CCInteger } from 'cc';
import { CCRecord, ICCRecord } from 'db://ccrecord/CCRecord';
const { ccclass, property } = _decorator;

/** Plain serializable key class; does not extend Component. */
@ccclass('CVHItemKeyV1')
export class ItemKey {
    @property(CCString) id = '';
    @property(CCInteger) order = 0;
}

const targetsSchema = CCRecord<ItemKey, Node | null>(ItemKey, Node, { keyField: 'id' });
const nodeStringRecordSchema = CCRecord<Node, string>(Node, CCString);

@ccclass('CCRecordObjectKeyDemo')
export class CCRecordObjectKeyDemo extends Component {
    @property(targetsSchema)
    public targets: ICCRecord<ItemKey, Node | null> = targetsSchema.create();

    // Node is a reference key: identical Node references are equal.
    // TypeScript's built-in Record<Node, string> is invalid; use ICCRecord.
    @property(nodeStringRecordSchema)
    public nodeStringRecord: ICCRecord<Node, string> = nodeStringRecordSchema.create();

    public findById(id: string): Node | null {
        // This separate instance still matches the serialized key by id.
        const key = new ItemKey();
        key.id = id;
        return this.targets.get(key) ?? null;
    }

    start() {
        console.log('[CCRecord Object Key] targets:', this.targets.entries.length);
        console.log('[CCRecord Object Key] lookup "hand":', this.findById('hand'));
    }
}
