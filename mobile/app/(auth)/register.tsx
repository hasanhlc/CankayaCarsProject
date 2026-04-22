import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { translations } from '../../constants/i18n';
import { Colors, FontSize, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/Button';
import Input from '../../components/Input';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, language } = useAuth();
  const router = useRouter();
  const t = translations[language];

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError(t.registerError);
      return;
    }
    const emailPattern = /^c\d{7}@student\.cankaya\.edu\.tr$/;
    if (!emailPattern.test(email.trim().toLowerCase())) {
      setError('Geçersiz e-posta. Sadece c1234567@student.cankaya.edu.tr formatı kabul edilir.');
      return;
    }
    if (password.length < 4) {
      setError('Şifre en az 4 karakter olmalıdır');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register(name.trim(), email.trim().toLowerCase(), password);
    } catch (err: any) {
      setError(err.message || t.registerError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          {/* Başlık */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>✨</Text>
              </View>
            </View>
            <Text style={styles.appName}>{t.appName}</Text>
            <Text style={styles.title}>{t.createAccount}</Text>
            <Text style={styles.subtitle}>{t.registerSubtitle}</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input
              label={t.name}
              placeholder={t.namePlaceholder}
              value={name}
              onChangeText={setName}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Input
              label="Cankaya Email"
              placeholder="c1234567@student.cankaya.edu.tr"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <Input
              label={t.password}
              placeholder={t.passwordPlaceholder}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Button
              title={t.register}
              onPress={handleRegister}
              loading={loading}
              size="lg"
              style={styles.registerButton}
            />
          </View>

          {/* Alt link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>{t.haveAccount} </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.footerLink}>{t.login}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoContainer: {
    marginBottom: Spacing.md,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
  },
  logoText: {
    fontSize: 40,
  },
  appName: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.gray,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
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
  },
  form: {
    marginBottom: Spacing.lg,
  },
  errorContainer: {
    backgroundColor: Colors.danger + '10',
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.danger,
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  registerButton: {
    marginTop: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: FontSize.sm,
    color: Colors.gray,
  },
  footerLink: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.black,
    textDecorationLine: 'underline',
  },
});
