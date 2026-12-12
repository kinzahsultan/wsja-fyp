import { useFocusEffect, useRouter } from 'expo-router';
import { signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase';

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [fullName, setFullName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [verificationStatus, setVerificationStatus] = useState<string>('Pending');
  const [loading, setLoading] = useState<boolean>(true);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const loadProfileData = useCallback(async () => {
    const currentUser = auth.currentUser;
    setUser(currentUser);

    if (!currentUser) {
      setLoading(false);
      return;
    }

    setFullName(currentUser.displayName || 'User');
    setLoading(true);

    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      if (snap.exists()) {
        const data = snap.data();
        if (data?.fullName) setFullName(data.fullName);
        if (data?.phoneNumber) setPhoneNumber(data.phoneNumber);
        if (data?.verificationStatus) setVerificationStatus(data.verificationStatus);
      }
    } catch {
      // Agar Firestore read mein error aaye to fallback values rahengi
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut(auth);
      router.replace('/');
    } catch {
      Alert.alert('Error', 'Could not log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6a1b9a" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Full Name</Text>
        <Text style={styles.value}>{fullName || 'Not set'}</Text>

        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{user?.email || 'No email found'}</Text>

        <Text style={styles.label}>Phone Number</Text>
        <Text style={styles.value}>{phoneNumber || 'Not added yet'}</Text>

        <Text style={styles.label}>Verification Status</Text>
        <Text style={styles.statusValue}>{verificationStatus}</Text>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => router.push('/edit-profile')}
      >
        <Text style={styles.primaryButtonText}>Edit Profile</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => router.push('/home')}
      >
        <Text style={styles.secondaryButtonText}>Back to Home</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        {loggingOut ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.logoutButtonText}>Logout</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#f5f7fb',
    borderRadius: 12,
    padding: 18,
    marginBottom: 22,
  },
  label: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 10,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 2,
  },
  statusValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6a1b9a',
    marginTop: 2,
  },
  primaryButton: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    borderWidth: 2,
    borderColor: '#6a1b9a',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#6a1b9a',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#4a148c',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});