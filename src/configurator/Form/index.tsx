import { ConfigurationTools } from '@/configurator/ConfigurationTools/ConfigurationTools';
import { useThreekit } from '@/context/ThreekitContext';
import { useAttributes } from '@/context/ThreekitContext/hooks/useAttributes';
import { AttributeField } from './AttributeField';
import s from './styles.module.css';

export const Form = () => {
    const { isLoaded, error } = useThreekit();
    const attributes = useAttributes();

    if (!isLoaded) {
        return (
            <div className={s.form}>
                <div className={s.loader}>{error ? <p role="alert">{error}</p> : 'Loading...'}</div>
            </div>
        );
    }

    return (
        <div className={s.form}>
            <ConfigurationTools />

            <ul className={s.attributeList}>
                {attributes.map((attribute, idx) => {
                    return (
                        <li key={idx} className={s.attributeItem}>
                            <AttributeField attribute={attribute} />
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};
