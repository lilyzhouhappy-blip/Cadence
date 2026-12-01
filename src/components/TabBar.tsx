import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon, IconName } from './Icon';
import { useT, type TKey } from '../i18n';

export type TabKey = 'home' | 'library' | 'profile';

interface TabItem {
  key: TabKey;
  label: TKey;
  icon: IconName;
}

const TABS: TabItem[] = [
  { key: 'home', label: 'tab.home', icon: 'home' },
  { key: 'library', label: 'tab.library', icon: 'layers' },
  { key: 'profile', label: 'tab.profile', icon: 'user' },
];

interface Props {
  active: TabKey;
  onChange: (tab: TabKey) => void;
}

export function TabBar({ active, onChange }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom > 0 ? insets.bottom : 12 }]}>
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => onChange(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={t(tab.label)}
            >
              <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                <Icon name={tab.icon} size={22} color={isActive ? colors.surface : colors.muted} />
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]}>{t(tab.label)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: space.sm,
    paddingHorizontal: space.edge,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.xs,
    gap: 4,
  },
  tabActive: {},
  iconWrap: {
    width: 44,
    height: 32,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primary,
    ...shadow.glow,
  },
  label: {
    ...type.micro,
    color: colors.muted,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});
