import { _decorator, Component, Enum, Node, CCString } from 'cc';
import { CCRecord } from 'db://ccrecord/CCRecord';
const { ccclass, property } = _decorator;

// Add D=3, E=4 later. DO NOT renumber existing members.
export enum TwoArgSlot { A = 0, B = 1, C = 2 }
Enum(TwoArgSlot);



const firstSchema = CCRecord<TwoArgSlot, Node | null>(TwoArgSlot, Node, { enumId: 'TwoArgSlot' });

@ccclass('CCRecordEnumTwoArgsDemo')
export class CCRecordEnumTwoArgsDemo extends Component {
    @property(firstSchema)
    public first: Record<TwoArgSlot, Node | null> = firstSchema.create();

    @property(firstSchema)
    public second: Record<TwoArgSlot, Node | null> = firstSchema.create();

    // All fields share the same generated serialized type, not the same instance.
    @property(firstSchema)
    public third: Record<TwoArgSlot, Node | null> = firstSchema.create();

    @property(CCString)
    public shouldStay = 'KEEP_THIS';

    /** Example: enumerate logical Enum -> Node pairs (rather than internal entries). */
    public printRecord(): void {
        for (const key of Object.keys(this.first)) {
            const slot = Number(key) as TwoArgSlot;
            console.log('Key:', slot, 'Node:', this.first[slot]);
        }
        console.log('All pairs:', Object.entries(this.first));
    }
}
