import LoaderSpinnerIcon from '@/icons/loader-spinner.svg?react';
import s from './styles.module.css';

interface LoaderFullProps {
    isLoading: boolean;
}

export const LoaderFull = ({ isLoading }: LoaderFullProps) => {
    return (
        <div
            className={s.wrap}
            role="status"
            aria-hidden={!isLoading}
            style={{ opacity: isLoading ? 1 : 0, pointerEvents: isLoading ? 'all' : 'none' }}
        >
            <span className="sr-only">Loading configurator</span>
            <LoaderSpinnerIcon aria-hidden="true" className={s.spinner} />
        </div>
    );
};
