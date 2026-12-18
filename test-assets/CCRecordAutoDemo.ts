/** Reuse a schema for the decorator and initialize each field with create(). */
import { _decorator, Component, CCString, CCInteger, Enum, Node } from 'cc';
import { CCRecord, ICCRecord } from 'db://ccrecord/CCRecord';
import { ItemStats } from './CCRecordValueDemo';
import { ItemKey } from './CCRecordObjectKeyDemo';
const { ccclass, property } = _decorator;

export enum AttachmentSlot { Primary = 0, Secondary = 1 }
Enum(AttachmentSlot);

// Custom class NOT extending Component.
const attachmentsSchema = CCRecord<AttachmentSlot, Node | null>(AttachmentSlot, Node, { enumId: 'AttachmentSlot' });

@ccclass('CVHRecordAutoConfigV1')
export class RecordAutoConfig {
    @property(attachmentsSchema)
    public attachments: Record<AttachmentSlot, Node | null> = attachmentsSchema.create();
}


const itemsSchema = CCRecord<string, ItemStats>(CCString, ItemStats);
const labelsSchema = CCRecord<number, string>(CCInteger, CCString);
const itemNodesSchema = CCRecord<ItemKey, Node | null>(ItemKey, Node, { keyField: 'id' });

@ccclass('CCRecordAutoDemo')
export class CCRecordAutoDemo extends Component {
    // 1. The declaration initializes the serialized store explicitly.
    @property(itemsSchema)
    public items: Record<string, ItemStats> = itemsSchema.create();

    // 2. Same schema, independent per-component storage, with no constructor to manage.
    @property(itemsSchema)
    public itemsExplicit: Record<string, ItemStats> = itemsSchema.create();

    // 3. Another primitive schema.
    @property(labelsSchema)
    public labels: Record<number, string> = labelsSchema.create();

    // 4. Custom object key is not a TypeScript Record. Use ICCRecord methods
    // and an explicitly serialized stable field, not object identity.
    @property(itemNodesSchema)
    public itemNodes: ICCRecord<ItemKey, Node | null> = itemNodesSchema.create();

    // 5. Plain nested @ccclass (no Component inheritance necessary).
    @property({ type: RecordAutoConfig })
    public config = new RecordAutoConfig();

    onLoad(): void {
        const a = this.items['sword'];
        if (a) console.log('Item damage:', a.damage);
        this.items['bow'] = new ItemStats();
        this.labels[7] = 'lucky';
        const key = new ItemKey(); key.id = 'main';
        this.itemNodes.set(key, null);
        console.log('Attachment:', this.config.attachments[AttachmentSlot.Primary]);
    }
}
