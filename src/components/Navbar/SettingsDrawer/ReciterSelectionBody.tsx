import { useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import styles from './ReciterSelectionBody.module.scss';

import DataFetcher from '@/components/DataFetcher';
import Input from '@/dls/Forms/Input';
import RadioGroup, { RadioGroupOrientation } from '@/dls/Forms/RadioGroup/RadioGroup';
import SpinnerContainer from '@/dls/Spinner/SpinnerContainer';
import useReciterChange from '@/hooks/useReciterChange';
import IconSearch from '@/icons/search.svg';
import { makeAvailableRecitersUrl } from '@/utils/apiPaths';
import { logEvent, logItemSelectionChange } from '@/utils/eventLogger';
import { filterReciters } from '@/utils/reciter';
import { RecitersResponse } from 'types/ApiResponses';
import Reciter from 'types/Reciter';

export { filterReciters };

const DEFAULT_RECITATION_STYLE = 'Murattal';

const SettingsReciter = () => {
  const { lang, t } = useTranslation('common');
  const { selectedReciterId, isLoading, changeReciter } = useReciterChange();
  const [searchQuery, setSearchQuery] = useState('');

  // given the reciterId, get the full reciter object.
  const onSelectedReciterChange = (reciterId: string, reciters: Reciter[]) => {
    if (!reciterId) return;
    const reciter = reciters.find((r) => r.id === Number(reciterId));
    if (!reciter) return;
    logEvent(`reciter_selected_${reciter.id}`);
    logItemSelectionChange('selected_reciter', reciter.id);
    changeReciter(reciter.id);
  };

  return (
    <div className={styles.container}>
      <div className={styles.searchInputContainer}>
        <SpinnerContainer isLoading={isLoading}>
          <Input
            prefix={<IconSearch />}
            id="translations-search"
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t('settings.search-reciter')}
            fixedWidth={false}
            containerClassName={styles.input}
          />
        </SpinnerContainer>
      </div>
      <DataFetcher
        queryKey={makeAvailableRecitersUrl(lang)}
        render={(data: RecitersResponse) => {
          const filteredReciters = searchQuery
            ? filterReciters(data.reciters, searchQuery)
            : data.reciters;

          return (
            <RadioGroup.Root
              label="reciter"
              orientation={RadioGroupOrientation.Vertical}
              value={selectedReciterId.toString()}
              onChange={(newId) => onSelectedReciterChange(newId, data.reciters)}
            >
              {filteredReciters
                .sort((a, b) => (a.name + a.id > b.name + b.id ? 1 : -1))
                .map((reciter) => {
                  const reciterId = reciter.id.toString();
                  return (
                    <div className={styles.reciter} key={reciterId}>
                      <RadioGroup.Item value={reciterId} id={reciterId} />

                      <label htmlFor={reciterId} className={styles.reciterLabel}>
                        {reciter.translatedName.name}
                        {reciter.style.name !== DEFAULT_RECITATION_STYLE && (
                          <span className={styles.recitationStyle}>{reciter.style.name}</span>
                        )}
                      </label>
                    </div>
                  );
                })}
            </RadioGroup.Root>
          );
        }}
      />
    </div>
  );
};

export default SettingsReciter;
