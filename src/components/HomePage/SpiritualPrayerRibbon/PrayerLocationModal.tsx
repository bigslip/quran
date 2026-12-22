import React, { useCallback, useState } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch, useSelector } from 'react-redux';

import PrayerCalculationSettings from './PrayerCalculationSettings';
import PrayerCityList from './PrayerCityList';
import styles from './PrayerLocationModal.module.scss';

import Modal from '@/dls/Modal/Modal';
import { PrayerLocationError } from '@/hooks/usePrayerLocationDetection';
import {
  PrayerCalculationMethodPreference,
  PrayerTimeFormat,
  resetPrayerLocationToAuto,
  selectCalculationMethod,
  setAsrSchool,
  setCalculationMethod,
  setPrayerCity,
  setTimeFormat,
} from '@/redux/slices/prayerTimes';
import { AsrJuristicSchool, CalculationMethodId } from '@/utils/prayer/types';

enum ModalTab {
  CITY = 'city',
  CALCULATION = 'calculation',
}

interface PrayerLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCityId: string | null;
  isAutoDetected: boolean;
  resolvedMethod: CalculationMethodId;
  asrSchool: AsrJuristicSchool;
  timeFormat: PrayerTimeFormat;
  isDetectingLocation: boolean;
  locationError: PrayerLocationError | null;
  onDetectLocation: () => Promise<void>;
  onClearLocationError: () => void;
}

const PrayerLocationModal: React.FC<PrayerLocationModalProps> = ({
  isOpen,
  onClose,
  selectedCityId,
  isAutoDetected,
  resolvedMethod,
  asrSchool,
  timeFormat,
  isDetectingLocation,
  locationError,
  onDetectLocation,
  onClearLocationError,
}) => {
  const { t } = useTranslation('home');
  const dispatch = useDispatch();
  const methodPreference = useSelector(selectCalculationMethod);
  const [activeTab, setActiveTab] = useState<ModalTab>(ModalTab.CITY);

  const handleClose = useCallback(() => {
    onClearLocationError();
    onClose();
  }, [onClearLocationError, onClose]);

  const handleSelectCity = useCallback(
    (cityId: string) => {
      dispatch(setPrayerCity(cityId));
      handleClose();
    },
    [dispatch, handleClose],
  );

  const handleResetAuto = useCallback(() => {
    dispatch(resetPrayerLocationToAuto());
    handleClose();
  }, [dispatch, handleClose]);

  const handleSelectMethod = useCallback(
    (method: PrayerCalculationMethodPreference) => dispatch(setCalculationMethod(method)),
    [dispatch],
  );
  const handleSelectAsr = useCallback(
    (school: AsrJuristicSchool) => dispatch(setAsrSchool(school)),
    [dispatch],
  );
  const handleSelectTimeFormat = useCallback(
    (format: PrayerTimeFormat) => dispatch(setTimeFormat(format)),
    [dispatch],
  );

  return (
    <Modal
      isOpen={isOpen}
      hasCloseButton
      isBottomSheetOnMobile
      onClose={handleClose}
      onClickOutside={handleClose}
      onEscapeKeyDown={handleClose}
      contentClassName={styles.modalContent}
      testId="prayer-location-modal"
    >
      <Modal.Body>
        <Modal.Header>
          <Modal.Title>{t('prayer-location-modal-title')}</Modal.Title>
        </Modal.Header>
        <div className={styles.tabBar} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === ModalTab.CITY}
            className={classNames(styles.tabButton, {
              [styles.tabButtonActive]: activeTab === ModalTab.CITY,
            })}
            onClick={() => setActiveTab(ModalTab.CITY)}
          >
            {t('prayer-tab-city')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === ModalTab.CALCULATION}
            className={classNames(styles.tabButton, {
              [styles.tabButtonActive]: activeTab === ModalTab.CALCULATION,
            })}
            onClick={() => setActiveTab(ModalTab.CALCULATION)}
          >
            {t('prayer-tab-calculation')}
          </button>
        </div>
        {activeTab === ModalTab.CITY ? (
          <PrayerCityList
            selectedCityId={selectedCityId}
            isAutoDetected={isAutoDetected}
            isDetectingLocation={isDetectingLocation}
            locationError={locationError}
            onSelectCity={handleSelectCity}
            onDetectLocation={onDetectLocation}
            onResetAuto={handleResetAuto}
          />
        ) : (
          <PrayerCalculationSettings
            selectedMethod={methodPreference}
            resolvedMethod={resolvedMethod}
            asrSchool={asrSchool}
            timeFormat={timeFormat}
            onSelectMethod={handleSelectMethod}
            onSelectAsrSchool={handleSelectAsr}
            onSelectTimeFormat={handleSelectTimeFormat}
          />
        )}
      </Modal.Body>
    </Modal>
  );
};

export default React.memo(PrayerLocationModal);
