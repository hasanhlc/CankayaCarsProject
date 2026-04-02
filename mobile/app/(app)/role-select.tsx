import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { translations } from '../../constants/i18n';
import { userAPI } from '../../services/api';
import { Colors, FontSize, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/Button';

export default function RoleSelectScreen() {
  const [selectedRole, setSelectedRole] = useState<'user' | 'driver' | null>(null);
  const [loading, setLoading] = useState(false);
  const { language, refreshUser } = useAuth();
  const router = useRouter();
  const t = translations[language];

  const handleContinue = async () => {
    if (!selectedRole) return;
    setLoading(true);
    try {
      await userAPI.updateProfile({ role: selectedRole });
      await refreshUser();
      router.replace('/(app)/home');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Başlık */}
        <View style={styles.header}>
          <Text style={styles.appName}>{t.appName}</Text>
          <Text style={styles.title}>{t.selectRole}</Text>
          <Text style={styles.subtitle}>{t.selectRoleSubtitle}</Text>
        </View>

        {/* Rol Kartları */}
        <View style={styles.cards}>
          {/* Yolcu Kartı */}
          <TouchableOpacity
            style={[
              styles.card,
              selectedRole === 'user' && styles.cardSelected,
            ]}
            onPress={() => setSelectedRole('user')}
            activeOpacity={0.8}
          >
            <View style={styles.cardIcon}>
              <Text style={styles.iconText}>🧑‍💼</Text>
            </View>
            <Text style={styles.cardTitle}>{t.rider}</Text>
            <Text style={styles.cardDesc}>{t.riderDesc}</Text>
            {selectedRole === 'user' && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Sürücü Kartı */}
          <TouchableOpacity
            style={[
              styles.card,
              selectedRole === 'driver' && styles.cardSelected,
            ]}
            onPress={() => setSelectedRole('driver')}
            activeOpacity={0.8}
          >
            <View style={styles.cardIcon}>
              <Text style={styles.iconText}>🚗</Text>
            </View>
            <Text style={styles.cardTitle}>{t.driver}</Text>
            <Text style={styles.cardDesc}>{t.driverDesc}</Text>
            {selectedRole === 'driver' && (
              <View style={styles.checkmark}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Devam Butonu */}
        <Button
          title={t.continueBtn}
          onPress={handleContinue}
          loading={loading}
          disabled={!selectedRole}
          size="lg"
          style={styles.continueButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  appName: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.gray,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.gray,
    textAlign: 'center',
  },
  cards: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  card: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  cardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
    ...Shadows.md,
  },
  cardIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  iconText: {
    fontSize: 32,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
    marginBottom: Spacing.xs,
  },
  cardDesc: {
    fontSize: FontSize.sm,
    color: Colors.gray,
    textAlign: 'center',
  },
  checkmark: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: Colors.black,
    fontWeight: '800',
    fontSize: 14,
  },
  continueButton: {
    marginTop: Spacing.md,
  },
});
