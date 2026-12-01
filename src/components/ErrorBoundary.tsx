import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { translate } from '../i18n';
import { deviceLang } from '../i18n';

interface State {
  error: Error | null;
}

/** Last-resort crash screen so a render error never leaves users on a blank screen. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const lang = deviceLang();
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>{translate(lang, 'error.crashTitle')}</Text>
        <Text style={styles.body}>{translate(lang, 'error.crashBody')}</Text>
        <TouchableOpacity style={styles.btn} onPress={() => this.setState({ error: null })}>
          <Text style={styles.btnText}>{translate(lang, 'common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xxxl,
    backgroundColor: colors.bg,
    gap: space.md,
  },
  title: { ...type.title2, color: colors.ink, textAlign: 'center' },
  body: { ...type.body, color: colors.muted, textAlign: 'center' },
  btn: {
    marginTop: space.lg,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: space.xxl,
    paddingVertical: space.md,
  },
  btnText: { ...type.labelLg, color: '#FFFFFF' },
});
