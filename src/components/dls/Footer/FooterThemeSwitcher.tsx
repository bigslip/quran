import useTranslation from 'next-translate/useTranslation';
import { useSelector, shallowEqual, useDispatch } from 'react-redux';

import Button, { ButtonVariant } from '../Button/Button';
import PopoverMenu from '../PopoverMenu/PopoverMenu';

import styles from './FooterThemeSwitcher.module.scss';

import { themeIcons } from '@/components/Navbar/SettingsDrawer/ThemeSection';
import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import ChevronSelectIcon from '@/icons/chevron-select.svg';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { selectTheme, setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import PreferenceGroup from '@/types/auth/PreferenceGroup';
import { logEvent, logValueChange } from '@/utils/eventLogger';

const FooterThemeSwitcher = () => {
  const { t } = useTranslation('common');
  const {
    actions: { onSettingsChange },
    isLoading,
  } = usePersistPreferenceGroup();
  const dispatch = useDispatch();

  const theme = useSelector(selectTheme, shallowEqual);

  const themes = Object.values(ThemeType).map((themeValue) => ({
    label: t(`themes.${themeValue}`),
    value: themeValue,
  }));

  const onOpenChange = (open: boolean) => {
    if (open) {
      logEvent(`footer_theme_selector_open`);
      return;
    }
    logEvent(`footer_theme_selector_close`);
  };

  const onThemeSelected = (value: ThemeType) => {
    if (value === theme.type) {
      return;
    }
    logValueChange('theme', theme.type, value);
    onSettingsChange('type', value, setTheme(value), setTheme(theme.type), PreferenceGroup.THEME);
    // reset the loaded Fonts when we switch to a different theme
    dispatch(resetLoadedFontFaces());
  };

  return (
    <PopoverMenu
      onOpenChange={onOpenChange}
      trigger={
        <Button
          className={styles.triggerContainer}
          isLoading={isLoading}
          prefix={<span className={styles.iconContainer}>{themeIcons[theme.type]}</span>}
          tooltip={t('theme')}
          variant={ButtonVariant.Ghost}
          suffix={
            <span className={styles.suffixIconContainer}>
              <ChevronSelectIcon />
            </span>
          }
        >
          {t(`themes.${theme.type}`)}
        </Button>
      }
    >
      {themes.map((option) => (
        <PopoverMenu.Item
          isSelected={option.value === theme.type}
          shouldCloseMenuAfterClick
          key={option.value}
          onClick={() => onThemeSelected(option.value)}
        >
          {option.label}
        </PopoverMenu.Item>
      ))}
    </PopoverMenu>
  );
};

export default FooterThemeSwitcher;
