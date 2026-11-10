import type { IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import { useThreekit } from '@/context/ThreekitContext';
import { formatAttributeValue } from '@/services/pdf/pdfModel';

export const AttributeField = ({ attribute }: { attribute: IThreekitDisplayAttribute }) => {
    const { isProcessing, setAttribute } = useThreekit();
    const update = (value: string | number | boolean | { assetId: string }) => {
        void setAttribute(attribute.name, value).catch(() => {});
    };
    let input;
    if (typeof attribute.value === 'boolean') {
        input = (
            <input
                type="checkbox"
                disabled={isProcessing}
                checked={attribute.value}
                onChange={(event) => {
                    update(event.target.checked);
                }}
            />
        );
    } else if (typeof attribute.value === 'number') {
        input = (
            <input
                type="number"
                disabled={isProcessing}
                value={attribute.value}
                onChange={(event) => {
                    if (Number.isFinite(event.target.valueAsNumber)) update(event.target.valueAsNumber);
                }}
            />
        );
    } else if ('values' in attribute && attribute.type === 'Asset') {
        input = (
            <select
                disabled={isProcessing}
                value={attribute.value.assetId}
                onChange={(event) => {
                    update({ assetId: event.target.value });
                }}
            >
                {!attribute.values.some((option) => {
                    return option.assetId === attribute.value.assetId;
                }) && <option value={attribute.value.assetId}>{formatAttributeValue(attribute)}</option>}
                {attribute.values.map((option) => {
                    return (
                        <option key={option.assetId} value={option.assetId} disabled={!option.enabled}>
                            {option.label || option.name}
                        </option>
                    );
                })}
            </select>
        );
    } else if (typeof attribute.value === 'string') {
        input = (
            <input
                disabled={isProcessing}
                value={attribute.value}
                onChange={(event) => {
                    update(event.target.value);
                }}
            />
        );
    } else {
        input = <span>{formatAttributeValue(attribute)}</span>;
    }
    return (
        <label>
            {attribute.label || attribute.name} {input}
        </label>
    );
};
