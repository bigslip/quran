import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  ChevronDown,
  MapPin,
  Clock,
  Sparkles,
  Check,
  X,
  Search,
  Calendar,
  SlidersHorizontal,
} from 'lucide-react-native';

import {
  PRAYER_SCREEN_CONTRACTS,
  PRAYER_MILESTONES_META,
  PRAYER_MILESTONES_ORDER,
  PRAYER_STORAGE_CITY_KEY,
  PRAYER_STORAGE_METHOD_KEY,
  CALCULATION_METHOD_LABELS_FA,
  CALCULATION_METHOD_ORDER,
  formatSolarFullDateFa,
  formatHijriDateFa,
  getNextPrayerMilestone,
  resolveCityOrDefault,
  resolveCalculationMethod,
} from '@/services/prayer/prayerScreenContracts';
import { searchCities } from '@/services/prayer/cities';
import { getDateIsoInTimezone } from '@/services/prayer/prayerEngine';
import { computeDayPrayerSchedule, PrayerMilestoneKey } from '@/services/prayer/tehranPrayerEngine';
import type { CalculationMethodId, CityLocation } from '@/services/prayer/types';
import { syncWidgetData } from '@/services/widgets/widgetSyncService';
import { readingStorage } from '@/stores/readingStorage';
import { useThemeColors } from '@/theme/useThemeColors';
import { fonts } from '@/theme/typography';
import { spacing, borderRadius } from '@/theme/spacing';
import { formatRTLText } from '@/theme/rtl';

export { PRAYER_STORAGE_CITY_KEY };

type ModalTab = 'cities' | 'method';
type StoredMethodOption = CalculationMethodId | 'AUTO';

const MILESTONE_TEST_IDS: Record<PrayerMilestoneKey, string> = {
  imsak: 'prayer-milestone-imsak',
  fajr: 'prayer-milestone-fajr',
  sunrise: 'prayer-milestone-sunrise',
  dhuhr: 'prayer-milestone-dhuhr',
  asr: 'prayer-milestone-asr',
  sunset: 'prayer-milestone-sunset',
  maghrib: 'prayer-milestone-maghrib',
  isha: 'prayer-milestone-isha',
  midnight: 'prayer-milestone-midnight',
};

const getAnchorNoonDate = (dateIso: string, longitude: number): Date => {
  const [year, month, day] = dateIso.split('-').map(Number);
  const approxNoonUtcMs =
    Date.UTC(year, month - 1, day, 12, 0, 0) - Math.round((longitude / 15) * 3600 * 1000);
  return new Date(approxNoonUtcMs);
};

export default function DailyPrayerSanctuaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => {
    try {
      const persisted = readingStorage.getItem(PRAYER_STORAGE_CITY_KEY);
      if (typeof persisted === 'string' && persisted) {
        return resolveCityOrDefault(persisted);
      }
    } catch {
      // Default fallback
    }
    return resolveCityOrDefault();
  });

  const [storedMethod, setStoredMethod] = useState<StoredMethodOption>(() => {
    try {
      const persisted = readingStorage.getItem(PRAYER_STORAGE_METHOD_KEY);
      if (typeof persisted === 'string' && persisted) {
        return persisted as StoredMethodOption;
      }
    } catch {
      // Default fallback
    }
    return 'AUTO';
  });

  const [isCityModalVisible, setIsCityModalVisible] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab>('cities');
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  // Load persisted city and method asynchronously if needed on mount
  useEffect(() => {
    const loadPersistedPreferences = async () => {
      try {
        const persistedCity = await readingStorage.getItem(PRAYER_STORAGE_CITY_KEY);
        if (typeof persistedCity === 'string' && persistedCity) {
          setSelectedCity(resolveCityOrDefault(persistedCity));
        }
        const persistedMethod = await readingStorage.getItem(PRAYER_STORAGE_METHOD_KEY);
        if (typeof persistedMethod === 'string' && persistedMethod) {
          setStoredMethod(persistedMethod as StoredMethodOption);
        }
      } catch {
        // Ignore
      }
    };
    loadPersistedPreferences();
  }, []);

  // Update current time every 30 seconds for real-time countdown accuracy
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const activeMethod = useMemo(
    () => resolveCalculationMethod(storedMethod, selectedCity),
    [storedMethod, selectedCity],
  );

  // Memoize astronomical schedules on dateKey + city + method (not 30s ticks)
  const dateKey = getDateIsoInTimezone(currentTime, selectedCity.timeZone);

  const { yesterdaySchedule, schedule, tomorrowSchedule } = useMemo(() => {
    const anchorDate = getAnchorNoonDate(dateKey, selectedCity.longitude);
    const yesterdayDate = new Date(anchorDate.getTime() - 24 * 3600 * 1000);
    const tomorrowDate = new Date(anchorDate.getTime() + 24 * 3600 * 1000);
    const scheduleOptions = {
      timeZone: selectedCity.timeZone,
      elevation: selectedCity.elevation,
      method: activeMethod,
    };

    return {
      yesterdaySchedule: computeDayPrayerSchedule(
        yesterdayDate,
        selectedCity.latitude,
        selectedCity.longitude,
        undefined,
        scheduleOptions,
      ),
      schedule: computeDayPrayerSchedule(
        anchorDate,
        selectedCity.latitude,
        selectedCity.longitude,
        undefined,
        scheduleOptions,
      ),
      tomorrowSchedule: computeDayPrayerSchedule(
        tomorrowDate,
        selectedCity.latitude,
        selectedCity.longitude,
        undefined,
        scheduleOptions,
      ),
    };
  }, [
    dateKey,
    selectedCity.latitude,
    selectedCity.longitude,
    selectedCity.elevation,
    selectedCity.timeZone,
    activeMethod,
  ]);

  // Compute upcoming next prayer milestone and remaining countdown across midnight rollovers
  const nextInfo = useMemo(
    () =>
      getNextPrayerMilestone(schedule, currentTime, {
        yesterdaySchedule,
        tomorrowSchedule,
      }),
    [schedule, yesterdaySchedule, tomorrowSchedule, currentTime],
  );

  // Filtered Iranian & global cities for city picker modal (Iranian capitals prioritized)
  const filteredCities = useMemo(() => searchCities(citySearchQuery, 'fa'), [citySearchQuery]);

  const persistPreference = useCallback(async (key: string, value: string) => {
    try {
      readingStorage.setItem(key, value);
    } catch {
      // Ignore
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const AsyncStorageMod = require('@react-native-async-storage/async-storage');
      const asyncStorage = AsyncStorageMod.default || AsyncStorageMod;
      if (asyncStorage && typeof asyncStorage.setItem === 'function') {
        await asyncStorage.setItem(key, value);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Handle city selection & widget sync
  const handleSelectCity = useCallback(
    async (city: CityLocation) => {
      setSelectedCity(city);
      setIsCityModalVisible(false);
      setCitySearchQuery('');

      await persistPreference(PRAYER_STORAGE_CITY_KEY, city.id);

      try {
        await syncWidgetData({
          cityId: city.id,
          calculationMethod: storedMethod,
          force: true,
        });
      } catch {
        // Ignore
      }
    },
    [persistPreference, storedMethod],
  );

  // Handle calculation method selection & widget sync
  const handleSelectMethod = useCallback(
    async (methodOption: StoredMethodOption) => {
      setStoredMethod(methodOption);
      setIsCityModalVisible(false);

      await persistPreference(PRAYER_STORAGE_METHOD_KEY, methodOption);

      try {
        await syncWidgetData({
          cityId: selectedCity.id,
          calculationMethod: methodOption,
          force: true,
        });
      } catch {
        // Ignore
      }
    },
    [persistPreference, selectedCity.id],
  );

  // Handle back navigation safely
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  const openModal = useCallback((initialTab: ModalTab) => {
    setModalTab(initialTab);
    setIsCityModalVisible(true);
  }, []);

  const solarDateFa = useMemo(() => {
    const anchorDate = getAnchorNoonDate(dateKey, selectedCity.longitude);
    return formatSolarFullDateFa(anchorDate, selectedCity.timeZone);
  }, [dateKey, selectedCity.longitude, selectedCity.timeZone]);

  const hijriDateFa = useMemo(() => {
    const anchorDate = getAnchorNoonDate(dateKey, selectedCity.longitude);
    return formatHijriDateFa(anchorDate, selectedCity.timeZone);
  }, [dateKey, selectedCity.longitude, selectedCity.timeZone]);

  const activeMethodLabelFa = CALCULATION_METHOD_LABELS_FA[activeMethod];

  return (
    <View
      testID="prayer-sanctuary-screen"
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: Math.max(insets.top, 12),
        },
      ]}
    >
      {/* Top Navigation Bar */}
      <View style={[styles.topBar, { borderBottomColor: colors.borderSubtle }]}>
        <TouchableOpacity
          testID="prayer-back-button"
          accessibilityRole="button"
          accessibilityLabel="بازگشت"
          onPress={handleBack}
          style={[styles.iconButton, { backgroundColor: colors.surfaceCard }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <ChevronRight size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>
          {formatRTLText(PRAYER_SCREEN_CONTRACTS.headerTitle)}
        </Text>

        <TouchableOpacity
          testID="prayer-city-selector"
          accessibilityRole="button"
          accessibilityLabel="انتخاب شهر"
          onPress={() => openModal('cities')}
          style={[
            styles.citySelectorButton,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.borderSubtle,
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <ChevronDown size={16} color={colors.primary} />
          <Text style={[styles.citySelectorText, { color: colors.textPrimary }]}>
            {formatRTLText(selectedCity.nameFa)}
          </Text>
          <MapPin size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Date & Spiritual Header Card */}
        <View
          style={[
            styles.dateCard,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.dateRow}>
            <Calendar size={18} color={colors.primary} style={styles.dateIcon} />
            <Text style={[styles.solarDateText, { color: colors.textPrimary }]}>
              {formatRTLText(solarDateFa)}
            </Text>
          </View>
          <View style={styles.dateSeparator} />
          <Text style={[styles.hijriDateText, { color: colors.textMuted }]}>
            {formatRTLText(hijriDateFa)}
          </Text>
        </View>

        {/* Next Prayer Hero Card / Ribbon */}
        <View
          testID="prayer-countdown-card"
          style={[
            styles.countdownCard,
            {
              backgroundColor: colors.surfaceCardHover || colors.surfaceCard,
              borderColor: colors.borderActive,
            },
          ]}
        >
          <View style={styles.countdownHeaderRow}>
            <View style={[styles.countdownBadge, { backgroundColor: colors.primarySubtle }]}>
              <Sparkles size={14} color={colors.primary} />
              <Text style={[styles.countdownBadgeText, { color: colors.primary }]}>
                {formatRTLText('هنگام شرعی پیش‌رو')}
              </Text>
            </View>
            <View style={styles.prayerTitleRow}>
              <Text style={[styles.nextPrayerTitle, { color: colors.textPrimary }]}>
                {formatRTLText(nextInfo.milestone.nameFa)}
              </Text>
              <Clock size={20} color={colors.primary} style={styles.clockIcon} />
            </View>
          </View>

          <View style={styles.countdownTimeRow}>
            <Text style={[styles.nextPrayerTimeFa, { color: colors.goldAccent || colors.primary }]}>
              {nextInfo.milestone.timeFa}
            </Text>
            <Text style={[styles.countdownRemainingText, { color: colors.textSecondary }]}>
              {formatRTLText(nextInfo.countdownFa)}
            </Text>
          </View>

          {/* Visual Progress Bar */}
          <View style={[styles.progressBarContainer, { backgroundColor: colors.borderSubtle }]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.round(nextInfo.progressFraction * 100)}%`,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
        </View>

        {/* Milestones List Header */}
        <View style={styles.sectionHeaderRow}>
          <TouchableOpacity
            testID="prayer-method-selector"
            accessibilityRole="button"
            accessibilityLabel="تغییر روش محاسبه اوقات شرعی"
            onPress={() => openModal('method')}
            style={[
              styles.methodPillButton,
              {
                backgroundColor: colors.surfaceCard,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <SlidersHorizontal size={12} color={colors.primary} />
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              {formatRTLText(`مبنا: افق شرعی ${selectedCity.nameFa} (${activeMethodLabelFa})`)}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {formatRTLText('اوقات شرعی شبانه‌روز')}
          </Text>
        </View>

        {/* 9 Milestones Grid / List */}
        <View testID="prayer-milestone-grid" style={styles.milestonesList}>
          {PRAYER_MILESTONES_ORDER.map((key) => {
            const milestone = schedule.milestones.find((m) => m.key === key);
            const meta = PRAYER_MILESTONES_META[key];
            const isNext = nextInfo.milestone.key === key;

            if (!milestone) return null;

            return (
              <View
                key={key}
                testID={MILESTONE_TEST_IDS[key]}
                style={[
                  styles.milestoneCard,
                  {
                    backgroundColor: isNext
                      ? colors.surfaceCardHover || colors.surfaceCard
                      : colors.surfaceCard,
                    borderColor: isNext ? colors.borderActive : colors.borderSubtle,
                    borderWidth: isNext ? 1.5 : 1,
                  },
                ]}
              >
                <View style={styles.milestoneLeftCol}>
                  <Text
                    style={[
                      styles.milestoneTime,
                      {
                        color: isNext ? colors.goldAccent || colors.primary : colors.textPrimary,
                      },
                    ]}
                  >
                    {milestone.timeFa}
                  </Text>
                </View>

                <View style={styles.milestoneRightCol}>
                  <View style={styles.milestoneTitleContainer}>
                    {isNext && (
                      <View
                        style={[styles.activeIndicatorDot, { backgroundColor: colors.primary }]}
                      />
                    )}
                    <Text
                      style={[
                        styles.milestoneTitle,
                        {
                          color: isNext ? colors.primary : colors.textPrimary,
                        },
                      ]}
                    >
                      {formatRTLText(meta.titleFa)}
                    </Text>
                  </View>
                  <Text style={[styles.milestoneSubtitle, { color: colors.textFaded }]}>
                    {formatRTLText(meta.subtitleFa)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* City & Calculation Method Selection Modal */}
      <Modal
        visible={isCityModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCityModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor:
                  colors.surfaceFloating || colors.backgroundElevated || colors.background,
                borderColor: colors.borderSubtle,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            {/* Modal Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.borderSubtle }]}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="بستن"
                onPress={() => setIsCityModalVisible(false)}
                style={[styles.modalCloseButton, { backgroundColor: colors.surfaceCard }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={20} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {formatRTLText(PRAYER_SCREEN_CONTRACTS.cityModalTitle)}
              </Text>
            </View>

            {/* Modal Segmented Tabs */}
            <View
              style={[
                styles.modalTabsRow,
                {
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: modalTab === 'method' }}
                onPress={() => setModalTab('method')}
                style={[
                  styles.modalTabButton,
                  modalTab === 'method' && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    { color: modalTab === 'method' ? colors.textInverse : colors.textSecondary },
                  ]}
                >
                  {formatRTLText('روش محاسبه')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: modalTab === 'cities' }}
                onPress={() => setModalTab('cities')}
                style={[
                  styles.modalTabButton,
                  modalTab === 'cities' && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    { color: modalTab === 'cities' ? colors.textInverse : colors.textSecondary },
                  ]}
                >
                  {formatRTLText('انتخاب شهر')}
                </Text>
              </TouchableOpacity>
            </View>

            {modalTab === 'cities' ? (
              <>
                {/* City Search Bar */}
                <View
                  style={[
                    styles.searchBoxContainer,
                    {
                      backgroundColor: colors.surfaceCard,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Search size={18} color={colors.textFaded} style={styles.searchIcon} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.textPrimary }]}
                    placeholder={PRAYER_SCREEN_CONTRACTS.citySearchPlaceholder}
                    placeholderTextColor={colors.textFaded}
                    value={citySearchQuery}
                    onChangeText={setCitySearchQuery}
                    textAlign="right"
                    autoCorrect={false}
                  />
                  {citySearchQuery.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setCitySearchQuery('')}
                      style={styles.clearSearchButton}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <X size={16} color={colors.textFaded} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Iranian & Global Cities List */}
                <FlatList
                  data={filteredCities}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={styles.cityListContent}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const isSelected = item.id === selectedCity.id;
                    return (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={item.nameFa}
                        onPress={() => handleSelectCity(item)}
                        style={[
                          styles.cityListItem,
                          {
                            backgroundColor: isSelected ? colors.primarySubtle : colors.surfaceCard,
                            borderColor: isSelected ? colors.primary : colors.borderSubtle,
                          },
                        ]}
                      >
                        <View style={styles.cityItemLeft}>
                          {isSelected ? (
                            <Check size={20} color={colors.primary} />
                          ) : (
                            <Text style={[styles.cityNameEn, { color: colors.textFaded }]}>
                              {item.isIranianCapital
                                ? item.nameEn
                                : `${item.nameEn}, ${item.countryNameEn}`}
                            </Text>
                          )}
                        </View>

                        <View style={styles.cityItemRight}>
                          <Text
                            style={[
                              styles.cityNameFa,
                              {
                                color: isSelected ? colors.primary : colors.textPrimary,
                                fontFamily: isSelected ? fonts.uiBold : fonts.uiMedium,
                              },
                            ]}
                          >
                            {formatRTLText(item.nameFa)}
                          </Text>
                          <MapPin
                            size={16}
                            color={isSelected ? colors.primary : colors.textFaded}
                            style={styles.cityItemPin}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            ) : (
              <ScrollView
                contentContainerStyle={styles.cityListContent}
                showsVerticalScrollIndicator={false}
              >
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="روش خودکار بر اساس شهر"
                  onPress={() => handleSelectMethod('AUTO')}
                  style={[
                    styles.cityListItem,
                    {
                      backgroundColor:
                        storedMethod === 'AUTO' ? colors.primarySubtle : colors.surfaceCard,
                      borderColor: storedMethod === 'AUTO' ? colors.primary : colors.borderSubtle,
                    },
                  ]}
                >
                  <View style={styles.cityItemLeft}>
                    {storedMethod === 'AUTO' && <Check size={20} color={colors.primary} />}
                  </View>
                  <View style={styles.methodItemRight}>
                    <Text
                      style={[
                        styles.cityNameFa,
                        {
                          color: storedMethod === 'AUTO' ? colors.primary : colors.textPrimary,
                          fontFamily: storedMethod === 'AUTO' ? fonts.uiBold : fonts.uiMedium,
                        },
                      ]}
                    >
                      {formatRTLText(
                        `خودکار (${CALCULATION_METHOD_LABELS_FA[selectedCity.defaultMethod]})`,
                      )}
                    </Text>
                  </View>
                </TouchableOpacity>

                {CALCULATION_METHOD_ORDER.map((methodId) => {
                  const isSelected = storedMethod === methodId;
                  return (
                    <TouchableOpacity
                      key={methodId}
                      accessibilityRole="button"
                      accessibilityLabel={CALCULATION_METHOD_LABELS_FA[methodId]}
                      onPress={() => handleSelectMethod(methodId)}
                      style={[
                        styles.cityListItem,
                        {
                          backgroundColor: isSelected ? colors.primarySubtle : colors.surfaceCard,
                          borderColor: isSelected ? colors.primary : colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.cityItemLeft}>
                        {isSelected && <Check size={20} color={colors.primary} />}
                      </View>
                      <View style={styles.methodItemRight}>
                        <Text
                          style={[
                            styles.cityNameFa,
                            {
                              color: isSelected ? colors.primary : colors.textPrimary,
                              fontFamily: isSelected ? fonts.uiBold : fonts.uiMedium,
                            },
                          ]}
                        >
                          {formatRTLText(CALCULATION_METHOD_LABELS_FA[methodId])}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    minHeight: 56,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  screenTitle: {
    fontFamily: fonts.uiBold,
    fontSize: 18,
    textAlign: 'center',
  },
  citySelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    minHeight: 44,
    minWidth: 44,
    gap: 6,
  },
  citySelectorText: {
    fontFamily: fonts.uiBold,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  dateCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dateIcon: {
    marginRight: 4,
  },
  solarDateText: {
    fontFamily: fonts.uiBold,
    fontSize: 15,
    textAlign: 'center',
  },
  dateSeparator: {
    height: 1,
    width: '60%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
  },
  hijriDateText: {
    fontFamily: fonts.uiMedium,
    fontSize: 13,
    textAlign: 'center',
  },
  countdownCard: {
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    padding: spacing.lg,
    marginBottom: spacing.xxl,
    ...Platform.select({
      ios: {
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  countdownHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    gap: 4,
  },
  countdownBadgeText: {
    fontFamily: fonts.uiMedium,
    fontSize: 12,
  },
  prayerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextPrayerTitle: {
    fontFamily: fonts.uiBold,
    fontSize: 17,
  },
  clockIcon: {
    marginLeft: 2,
  },
  countdownTimeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  nextPrayerTimeFa: {
    fontFamily: fonts.uiBold,
    fontSize: 32,
    letterSpacing: 1,
  },
  countdownRemainingText: {
    fontFamily: fonts.uiMedium,
    fontSize: 15,
  },
  progressBarContainer: {
    height: 6,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: borderRadius.pill,
  },
  sectionHeaderRow: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: fonts.uiBold,
    fontSize: 16,
    textAlign: 'right',
  },
  methodPillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    minHeight: 44,
    minWidth: 44,
  },
  sectionSubtitle: {
    fontFamily: fonts.uiRegular,
    fontSize: 12,
    textAlign: 'right',
  },
  milestonesList: {
    gap: spacing.sm + 2,
  },
  milestoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    minHeight: 56,
  },
  milestoneLeftCol: {
    alignItems: 'flex-start',
  },
  milestoneTime: {
    fontFamily: fonts.uiBold,
    fontSize: 18,
    letterSpacing: 0.5,
  },
  milestoneRightCol: {
    alignItems: 'flex-end',
  },
  milestoneTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  milestoneTitle: {
    fontFamily: fonts.uiBold,
    fontSize: 15,
    textAlign: 'right',
  },
  milestoneSubtitle: {
    fontFamily: fonts.uiRegular,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: fonts.uiBold,
    fontSize: 17,
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  modalTabsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: 4,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: 4,
  },
  modalTabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    borderRadius: borderRadius.sm,
  },
  modalTabText: {
    fontFamily: fonts.uiBold,
    fontSize: 13,
  },
  searchBoxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    height: 48,
    minHeight: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.uiRegular,
    fontSize: 14,
    height: '100%',
  },
  clearSearchButton: {
    padding: spacing.xs,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityListContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  cityListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    minHeight: 48,
  },
  cityItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  cityItemPin: {
    marginLeft: 4,
  },
  cityNameFa: {
    fontSize: 15,
  },
  cityItemLeft: {
    alignItems: 'flex-start',
  },
  cityNameEn: {
    fontFamily: fonts.uiRegular,
    fontSize: 12,
  },
});
