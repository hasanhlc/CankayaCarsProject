import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { translations, Language } from '../../constants/i18n';
import { Colors, FontSize, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/Button';

export default function ProfileScreen() {
  const { user, language, setLanguage, logout, refreshUser } = useAuth();
  const router = useRouter();
  const t = translations[language];
  const [showLangPicker, setShowLangPicker] = useState(false);

  const handleLogout = () => {
    Alert.alert(t.logout, t.logoutConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.yes,
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const handleChangeRole = () => {
    router.replace('/(app)/role-select');
  };

  const handleLanguageChange = async (lang: Language) => {
    await setLanguage(lang);
    setShowLangPicker(false);
  };

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'driver': return t.driver;
      case 'user': return t.rider;
      default: return '-';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Geri butonu */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>← {t.home}</Text>
        </TouchableOpacity>

        {/* Profil kartı */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.[0]?.toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {user?.role === 'driver' ? '🚗' : '🧑‍💼'} {getRoleLabel()}
            </Text>
          </View>
        </View>

        {/* Ayarlar listesi */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.settings}</Text>

          {/* Dil Seçimi */}
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => setShowLangPicker(!showLangPicker)}
          >
            <View style={styles.settingLeft}>
              <Text style={styles.settingIcon}>🌍</Text>
              <Text style={styles.settingLabel}>{t.language}</Text>
            </View>
            <Text style={styles.settingValue}>
              {language === 'tr' ? t.turkish : t.english} ▾
            </Text>
          </TouchableOpacity>

          {showLangPicker && (
            <View style={styles.langPicker}>
              <TouchableOpacity
                style={[
                  styles.langOption,
                  language === 'tr' && styles.langOptionActive,
                ]}
                onPress={() => handleLanguageChange('tr')}
              >
                <Text style={styles.langFlag}>🇹🇷</Text>
                <Text style={[
                  styles.langText,
                  language === 'tr' && styles.langTextActive,
                ]}>
                  {t.turkish}
                </Text>
                {language === 'tr' && <Text style={styles.langCheck}>✓</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.langOption,
                  language === 'en' && styles.langOptionActive,
                ]}
                onPress={() => handleLanguageChange('en')}
              >
                <Text style={styles.langFlag}>🇬🇧</Text>
                <Text style={[
                  styles.langText,
                  language === 'en' && styles.langTextActive,
                ]}>
                  {t.english}
                </Text>
                {language === 'en' && <Text style={styles.langCheck}>✓</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Rol Değiştir */}
          <TouchableOpacity style={styles.settingItem} onPress={handleChangeRole}>
            <View style={styles.settingLeft}>
              <Text style={styles.settingIcon}>🔄</Text>
              <Text style={styles.settingLabel}>{t.changeRole}</Text>
            </View>
            <Text style={styles.settingValue}>{getRoleLabel()} ›</Text>
          </TouchableOpacity>

          {/* Konum bilgisi */}
          {user?.latitude && user?.longitude && (
            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Text style={styles.settingIcon}>📍</Text>
                <Text style={styles.settingLabel}>{t.yourLocation}</Text>
              </View>
              <Text style={styles.settingValue}>
                {user.latitude.toFixed(4)}, {user.longitude.toFixed(4)}
              </Text>
            </View>
          )}
        </View>

        {/* Çıkış */}
        <View style={styles.logoutSection}>
          <Button
            title={t.logout}
            variant="outline"
            size="lg"
            onPress={handleLogout}
            style={styles.logoutButton}
          />
        </View>

        {/* Versiyon */}
        <Text style={styles.version}>{t.appName} v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingTop: Platform.OS === 'android' ? 40 : Spacing.lg,
  },
  backButton: {
    marginBottom: Spacing.lg,
  },
  backButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.black,
  },

  // Profil kartı
  profileCard: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    ...Shadows.sm,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  avatarText: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.black,
  },
  userName: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  roleBadge: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  roleBadgeText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.black,
  },

  // Ayarlar
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.lightGray,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  settingIcon: {
    fontSize: 20,
  },
  settingLabel: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.black,
  },
  settingValue: {
    fontSize: FontSize.sm,
    color: Colors.gray,
  },

  // Dil seçici
  langPicker: {
    backgroundColor: Colors.lightGray,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.white,
  },
  langOptionActive: {
    backgroundColor: Colors.primaryLight,
  },
  langFlag: {
    fontSize: 20,
  },
  langText: {
    fontSize: FontSize.md,
    color: Colors.darkGray,
    flex: 1,
  },
  langTextActive: {
    fontWeight: '700',
    color: Colors.black,
  },
  langCheck: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Çıkış
  logoutSection: {
    marginBottom: Spacing.lg,
  },
  logoutButton: {
    width: '100%',
    borderColor: Colors.danger,
  },

  // Versiyon
  version: {
    textAlign: 'center',
    fontSize: FontSize.xs,
    color: Colors.gray,
    marginBottom: Spacing.xl,
  },
});
