import { _decorator, Component, CCString, CCInteger } from 'cc';
import { CCRecord } from 'db://ccrecord/CCRecord';

const { ccclass, property } = _decorator;

// Every property gets an independent Record despite sharing a CCClass schema.

const firstSchema = CCRecord<string, number>(CCString, CCInteger);

@ccclass('CCRecordSameTypeDemo')
export class CCRecordSameTypeDemo extends Component {
    @property(CCString)
    public keepText = 'DO_NOT_RESET';

    @property(CCInteger)
    public keepNumber = 98765;

    @property(firstSchema)
    public first: Record<string, number> = firstSchema.create();

    @property(firstSchema)
    public second: Record<string, number> = firstSchema.create();

    @property(firstSchema)
    public third: Record<string, number> = firstSchema.create();

    @property(firstSchema)
    public auto: Record<string, number> = firstSchema.create();

    onLoad(): void {
        console.log('[SameType] independent stores:',
            this.first !== this.second,
            this.second !== this.third,
            'sentinels:', this.keepText, this.keepNumber);
    }
}
